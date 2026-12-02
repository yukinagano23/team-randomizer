'use strict';

const STORAGE_KEY = 'team-randomizer:v1';
const CHIP_LIMIT = 300;
const MAX_GROUPS = 20;
const MAX_SIZE = 50;
const MAX_FILE_BYTES = 1024 * 1024;
const NUMBER_PREFIX = /^\s*(?:\d+\s*[.)\-:]\s*|[-•·]\s+)/;

const GROUP_COLORS = [
  ['#E5484D', '#B3262B'], ['#3E63DD', '#2A47B0'], ['#30A46C', '#1B7A4B'], ['#F5A524', '#8A5A00'],
  ['#8E4EC6', '#6A31A0'], ['#12A594', '#0A7366'], ['#E93D82', '#B01E5F'], ['#F76B15', '#A64A00']
];

const THEMES = {
  angka: { label: 'Angka' },
  warna: { label: 'Warna', prefix: 'Tim', list: ['Merah', 'Biru', 'Hijau', 'Kuning', 'Ungu', 'Toska', 'Merah Muda', 'Oranye'] },
  hewan: { label: 'Hewan', prefix: 'Tim', list: ['Elang', 'Harimau', 'Lumba-lumba', 'Singa', 'Beruang', 'Serigala', 'Penguin', 'Gajah'] },
  planet: { label: 'Planet', prefix: 'Tim', list: ['Merkurius', 'Venus', 'Bumi', 'Mars', 'Jupiter', 'Saturnus', 'Uranus', 'Neptunus'] },
  hari: { label: 'Hari', prefix: '', list: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] }
};

const DEFAULT_OPTIONS = { mode: 'grup', by: 'count', count: 4, size: 4, theme: 'angka', leader: true, balance: true, requireLeader: false };

const state = {
  text: '',
  options: { ...DEFAULT_OPTIONS },
  rules: [],
  groupsTouched: false,
  sound: true,
  cleaned: false,
  report: null,
  file: null,
  groups: null,
  initial: null,
  manual: false,
  shuffling: false,
  presenting: false,
  swapSource: null,
  leaderAuto: true,
  resultUnit: 'kelompok',
  customNames: {}
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const clone = (value) => JSON.parse(JSON.stringify(value));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = (list) => list[Math.floor(rand() * list.length)];

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function esc(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (char) => map[char]);
}

const joinNames = (names) => (names.length < 3 ? names.join(' dan ') : `${names.slice(0, -1).join(', ')}, dan ${names[names.length - 1]}`);
const unitWord = () => (state.options.mode === 'piket' ? 'hari' : 'kelompok');
const badge = (gender) => (gender ? `<span class="g-badge ${gender.toLowerCase()}" title="${gender === 'L' ? 'Laki-laki' : 'Perempuan'}">${gender}</span>` : '');
const colorVars = (i) => {
  const [base, ink] = GROUP_COLORS[i % GROUP_COLORS.length];
  return `--gc:${base};--gc-soft:${base}24;--gc-ink:${ink}`;
};

function themeName(theme, index) {
  const config = THEMES[theme];
  if (!config.list) return `Kelompok ${index + 1}`;
  const round = Math.floor(index / config.list.length);
  const base = config.list[index % config.list.length];
  return `${config.prefix ? `${config.prefix} ` : ''}${base}${round ? ` ${round + 1}` : ''}`;
}

const groupName = (index) => state.customNames[index] || themeName(state.options.theme, index);

function computeSizes(total, groupTotal) {
  const base = Math.floor(total / groupTotal);
  const extra = total % groupTotal;
  return Array.from({ length: groupTotal }, (_, i) => base + (i < extra ? 1 : 0));
}

function splitSummary(total, groupTotal, unit, lead) {
  const base = Math.floor(total / groupTotal);
  const extra = total % groupTotal;
  if (!extra) return lead === 'board'
    ? `${total} peserta akan dibagi menjadi ${groupTotal} ${unit}, masing-masing ${base} orang`
    : `${total} peserta menjadi ${groupTotal} ${unit}: ${groupTotal} ${unit} berisi ${base} orang`;
  const detail = `${extra} ${unit} berisi ${base + 1} orang dan ${groupTotal - extra} ${unit} berisi ${base} orang`;
  return lead === 'board'
    ? `${total} peserta akan dibagi menjadi ${groupTotal} ${unit}: ${detail}`
    : `${total} peserta menjadi ${groupTotal} ${unit}: ${detail}`;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      text: state.text,
      options: state.options,
      rules: state.rules,
      sound: state.sound,
      groupsTouched: state.groupsTouched
    }));
  } catch {
    console.warn('Data gagal disimpan ke browser.');
  }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return;

    const o = saved.options || {};
    const opts = state.options;
    if (typeof saved.text === 'string') state.text = saved.text;
    if (['grup', 'piket'].includes(o.mode)) opts.mode = o.mode;
    if (['count', 'size'].includes(o.by)) opts.by = o.by;
    if (Number.isFinite(o.count)) opts.count = clamp(Math.round(o.count), 2, MAX_GROUPS);
    if (Number.isFinite(o.size)) opts.size = clamp(Math.round(o.size), 2, MAX_SIZE);
    if (THEMES[o.theme]) opts.theme = o.theme;
    ['leader', 'balance', 'requireLeader'].forEach((key) => {
      if (typeof o[key] === 'boolean') opts[key] = o[key];
    });
    if (Array.isArray(saved.rules)) {
      state.rules = saved.rules.filter((rule) => rule && ['apart', 'together'].includes(rule.type)
        && Array.isArray(rule.names) && rule.names.length >= 2 && rule.names.every((name) => typeof name === 'string'))
        .map((rule, i) => ({ id: String(rule.id || `r${i}`), type: rule.type, names: rule.names }));
    }
    if (typeof saved.sound === 'boolean') state.sound = saved.sound;
    if (typeof saved.groupsTouched === 'boolean') state.groupsTouched = saved.groupsTouched;
  } catch {
    console.warn('Data tersimpan tidak bisa dibaca, memakai pengaturan awal.');
  }
}

function parseLine(raw) {
  let gender = null;
  let ketua = false;
  const name = raw
    .replace(NUMBER_PREFIX, '')
    .replace(/\[\s*([LP])\s*\]/gi, (_, g) => {
      gender = g.toUpperCase();
      return ' ';
    })
    .replace(/\*\s*ketua\s*\*/gi, () => {
      ketua = true;
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return name ? { name, gender, ketua } : null;
}

let parsedCache = { text: null, value: null };

function getParsed() {
  if (parsedCache.text === state.text) return parsedCache.value;

  const people = [];
  const seen = new Set();
  let duplicates = 0;

  state.text.split(/\r?\n/).forEach((raw, line) => {
    const entry = parseLine(raw);
    if (!entry) return;
    const key = entry.name.toLowerCase();
    if (seen.has(key)) {
      duplicates++;
      return;
    }
    seen.add(key);
    people.push({ id: `p${people.length + 1}`, line, ...entry });
  });

  parsedCache = { text: state.text, value: { people, duplicates } };
  return parsedCache.value;
}

function cleanText(text) {
  const lines = text.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1] === '') lines.pop();

  const counts = { blank: 0, numbered: 0, spaces: 0, duplicates: 0 };
  const seen = new Set();

  const rows = lines.map((raw) => {
    const entry = parseLine(raw);
    if (!entry) {
      counts.blank++;
      return { raw, out: null, kind: 'blank' };
    }

    const key = entry.name.toLowerCase();
    if (seen.has(key)) {
      counts.duplicates++;
      return { raw, out: null, kind: 'duplicate' };
    }
    seen.add(key);

    const stripped = raw.replace(NUMBER_PREFIX, '');
    const out = stripped.trim().replace(/\s+/g, ' ');
    if (stripped !== raw) counts.numbered++;
    if (out !== stripped) counts.spaces++;
    return { raw, out, kind: 'keep' };
  });

  const changedAt = rows.findIndex((row) => row.out === null || row.out !== row.raw);
  const slice = changedAt < 0 ? [] : rows.slice(changedAt, changedAt + 6);

  return {
    text: rows.filter((row) => row.out !== null).map((row) => row.out).join('\n'),
    counts,
    diff: changedAt < 0 ? null : {
      before: slice,
      after: slice.filter((row) => row.out !== null).map((row) => row.out),
      more: rows.length > changedAt + 6
    }
  };
}

function reportText(counts) {
  const parts = [];
  if (counts.blank) parts.push(`<b>${counts.blank}</b> baris kosong dihapus`);
  if (counts.numbered) parts.push(`<b>${counts.numbered}</b> nomor urut dibersihkan`);
  if (counts.spaces) parts.push(`<b>${counts.spaces}</b> baris spasi dirapikan`);
  if (counts.duplicates) parts.push(`<b>${counts.duplicates}</b> nama ganda dihapus`);
  return parts.length
    ? `<b>Daftar dirapikan:</b> ${parts.join(', ')}.`
    : '<b>Daftar sudah rapi.</b> Tidak ada yang perlu diubah.';
}

function diffHTML({ before, after, more }) {
  const left = before.map((row) => {
    if (row.kind === 'blank') return '<span class="dl is-blank">(kosong)</span>';
    return `<span class="dl${row.kind === 'duplicate' ? ' is-removed' : ''}">${esc(row.raw)}</span>`;
  }).join('');
  const right = after.map((line) => `<span class="dl">${esc(line)}</span>`).join('');
  const extra = more ? '<span class="dl is-blank">…</span>' : '';

  return `
    <div class="diff">
      <div class="diff-col"><h4>Sebelum</h4><div class="diff-box">${left}${extra}</div></div>
      <span class="diff-arrow">${icon('arrow-right')}</span>
      <div class="diff-col"><h4>Sesudah</h4><div class="diff-box">${right}${extra}</div></div>
    </div>`;
}

function readText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^\uFEFF/, ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file, 'utf-8');
  });
}

function splitCsv(row, delimiter) {
  const cells = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < row.length; i++) {
    const char = row[i];
    if (char === '"') {
      if (quoted && row[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

function csvRowToLine(cells) {
  const name = (cells[0] || '').trim();
  if (!name) return '';

  let gender = '';
  let ketua = false;
  cells.slice(1).forEach((cell) => {
    const value = cell.trim().toLowerCase();
    if (['l', 'laki-laki', 'laki', 'pria', 'm'].includes(value)) gender = 'L';
    else if (['p', 'perempuan', 'wanita', 'f'].includes(value)) gender = 'P';
    else if (['ketua', 'leader'].includes(value)) ketua = true;
  });
  return [name, gender && `[${gender}]`, ketua && '*Ketua*'].filter(Boolean).join(' ');
}

function csvToLines(raw) {
  const rows = raw.split(/\r?\n/).filter((row) => row.trim());
  if (!rows.length) return [];

  const delimiter = [',', ';', '\t'].map((d) => [d, rows[0].split(d).length - 1]).sort((a, b) => b[1] - a[1])[0][0];
  const table = rows.map((row) => splitCsv(row, delimiter));
  if (/^(nama|name|peserta)$/i.test((table[0][0] || '').trim())) table.shift();
  return table.map(csvRowToLine).filter(Boolean);
}

function setImportError(message) {
  const box = $('#import-error');
  box.hidden = !message;
  box.innerHTML = message ? `${icon('alert-circle')}${esc(message)}` : '';
}

async function importFile(file) {
  setImportError('');
  const extension = file.name.split('.').pop().toLowerCase();

  if (!['txt', 'csv'].includes(extension)) {
    setImportError('Format file harus .txt atau .csv');
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    setImportError('Ukuran file maksimal 1 MB');
    return;
  }

  let lines;
  try {
    const raw = await readText(file);
    lines = extension === 'csv' ? csvToLines(raw) : raw.replace(/\s+$/, '').split(/\r?\n/);
  } catch {
    setImportError('File tidak bisa dibaca. Coba file lain.');
    return;
  }

  const readCount = lines.filter((line) => line.trim()).length;
  if (!readCount) {
    setImportError('File kosong, tidak ada nama yang terbaca');
    return;
  }

  const block = lines.join('\n');
  state.text = state.text.trim() ? `${state.text.replace(/\s+$/, '')}\n${block}` : block;
  state.file = { name: file.name, lines: readCount, block };
  state.cleaned = false;
  state.report = null;
  $('#names-input').value = state.text;
  saveState();
  update();
  showToast(`${readCount} baris dari ${file.name} ditambahkan`);
}

function removeImportedFile() {
  const file = state.file;
  if (!file) return;

  for (const candidate of [`\n${file.block}`, `${file.block}\n`, file.block]) {
    if (state.text.includes(candidate)) {
      state.text = state.text.replace(candidate, '');
      break;
    }
  }
  state.file = null;
  state.cleaned = false;
  state.report = null;
  $('#names-input').value = state.text;
  saveState();
  update();
}

function groupCount(total) {
  const o = state.options;
  if (o.by === 'size') return total ? Math.ceil(total / o.size) : 0;
  return o.count;
}

const ruleLabel = (rule) => `${rule.type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${rule.names.join(', ')}`;

function analyzeRules(people, groupTotal) {
  const total = people.length;
  const index = new Map(people.map((p, i) => [p.name.toLowerCase(), i]));
  const unit = unitWord();

  const resolved = state.rules.map((rule) => ({
    ...rule,
    ids: rule.names.filter((name) => index.has(name.toLowerCase())).map((name) => index.get(name.toLowerCase())),
    missing: rule.names.filter((name) => !index.has(name.toLowerCase()))
  }));

  const errors = [];
  const warnings = [];

  if (total >= 2) {
    resolved.filter((rule) => rule.missing.length).forEach((rule) => {
      warnings.push(`Aturan ${ruleLabel(rule)} memakai nama yang tidak ada di daftar (${rule.missing.join(', ')}). Nama itu dilewati.`);
    });
  }

  if (total >= 2 && groupTotal >= 1 && groupTotal <= total) {
    const maxSize = Math.ceil(total / groupTotal);
    const parent = people.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));

    resolved.filter((rule) => rule.ids.length >= 2).forEach((rule) => {
      if (rule.type === 'apart' && rule.ids.length > groupTotal) {
        errors.push(`Aturan Pisahkan (${rule.names.join(', ')}) tidak bisa dipenuhi: ${rule.ids.length} orang harus dipisah tetapi hanya ada ${groupTotal} ${unit}.`);
      }
      if (rule.type === 'together') rule.ids.slice(1).forEach((id) => { parent[find(id)] = find(rule.ids[0]); });
    });

    const sizes = new Map();
    people.forEach((_, i) => sizes.set(find(i), (sizes.get(find(i)) || 0) + 1));
    [...sizes.values()].filter((size) => size > maxSize).forEach((size) => {
      errors.push(`Aturan Satukan tidak bisa dipenuhi: ${size} orang harus bersama tetapi satu ${unit} maksimal ${maxSize} orang.`);
    });

    resolved.filter((rule) => rule.type === 'apart' && rule.ids.length >= 2).forEach((rule) => {
      for (let a = 0; a < rule.ids.length; a++) {
        for (let b = a + 1; b < rule.ids.length; b++) {
          if (find(rule.ids[a]) === find(rule.ids[b])) {
            errors.push(`Aturan bentrok: ${people[rule.ids[a]].name} dan ${people[rule.ids[b]].name} harus dipisah, tetapi juga harus disatukan.`);
          }
        }
      }
    });
  }

  return { resolved, errors: [...new Set(errors)], warnings };
}

function getStatus() {
  const { people } = getParsed();
  const total = people.length;
  const groupTotal = groupCount(total);
  const analysis = analyzeRules(people, groupTotal);
  const warnings = [...analysis.warnings];
  const leaders = people.filter((p) => p.ketua).length;

  if (state.options.requireLeader && total >= 2 && leaders < groupTotal) {
    warnings.push(`Hanya ada ${leaders} peserta bertanda *Ketua* untuk ${groupTotal} ${unitWord()}. Sebagian ${unitWord()} tidak punya ketua bertanda.`);
  }

  const base = { n: total, g: groupTotal, analysis, warnings };
  if (total < 2) return { ...base, kind: 'empty', ok: false, errors: [], hint: 'Tambahkan minimal 2 peserta untuk mulai' };

  const errors = [];
  if (groupTotal > total) errors.push(`Peserta lebih sedikit dari jumlah ${unitWord()}`);
  errors.push(...analysis.errors);

  if (errors.length) {
    return { ...base, kind: 'error', ok: false, errors, hint: groupTotal > total ? errors[0] : 'Perbaiki aturan yang bentrok sebelum mengacak' };
  }
  return { ...base, kind: 'ready', ok: true, errors: [], hint: `${total} peserta siap diacak` };
}

function buildGroups(people, groupTotal, rules, options) {
  const total = people.length;
  const index = new Map(people.map((p, i) => [p.name.toLowerCase(), i]));
  const idsOf = (rule) => rule.names.map((name) => index.get(name.toLowerCase())).filter((i) => i !== undefined);

  const parent = people.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  rules.filter((rule) => rule.type === 'together').forEach((rule) => {
    const ids = idsOf(rule);
    ids.slice(1).forEach((id) => { parent[find(id)] = find(ids[0]); });
  });

  const byRoot = new Map();
  people.forEach((_, i) => {
    const root = find(i);
    if (!byRoot.has(root)) byRoot.set(root, []);
    byRoot.get(root).push(i);
  });

  const count = (members, test) => members.filter((i) => test(people[i])).length;
  const units = [...byRoot.values()].map((members, id) => ({
    id,
    members,
    size: members.length,
    L: count(members, (p) => p.gender === 'L'),
    P: count(members, (p) => p.gender === 'P'),
    K: count(members, (p) => p.ketua)
  }));

  const unitOf = [];
  units.forEach((unit) => unit.members.forEach((i) => { unitOf[i] = unit.id; }));

  const conflicts = units.map(() => new Set());
  for (const rule of rules.filter((r) => r.type === 'apart')) {
    const ids = idsOf(rule);
    for (let a = 0; a < ids.length; a++) {
      for (let b = a + 1; b < ids.length; b++) {
        const ua = unitOf[ids[a]];
        const ub = unitOf[ids[b]];
        if (ua === ub) return null;
        conflicts[ua].add(ub);
        conflicts[ub].add(ua);
      }
    }
  }

  const totals = {
    L: count(people.map((_, i) => i), (p) => p.gender === 'L'),
    P: count(people.map((_, i) => i), (p) => p.gender === 'P'),
    K: count(people.map((_, i) => i), (p) => p.ketua)
  };

  const deviation = (have, add, target) => add * (2 * (have - target) + add);
  const cost = (bin, unit) => {
    const share = bin.size / total;
    let value = 0;
    if (options.balance) value += deviation(bin.L, unit.L, totals.L * share) + deviation(bin.P, unit.P, totals.P * share);
    if (options.requireLeader) value += 3 * deviation(bin.K, unit.K, totals.K * share);
    return value;
  };
  const penaltyOf = (bins) => bins.reduce((sum, bin) => {
    const share = bin.size / total;
    let value = 0;
    if (options.balance) value += (bin.L - totals.L * share) ** 2 + (bin.P - totals.P * share) ** 2;
    if (options.requireLeader) value += 3 * (bin.K - totals.K * share) ** 2;
    return sum + value;
  }, 0);

  const attempts = total <= 60 ? 160 : total <= 200 ? 60 : 24;
  let best = null;

  for (let attempt = 0; attempt < attempts; attempt++) {
    const bins = shuffled(computeSizes(total, groupTotal))
      .map((size) => ({ size, count: 0, L: 0, P: 0, K: 0, units: [], blocked: new Set() }));
    const order = shuffled(units).sort((a, b) => b.size - a.size);
    let failed = false;

    for (const unit of order) {
      let target = null;
      let lowest = Infinity;

      for (const bin of bins) {
        if (bin.count + unit.size > bin.size || bin.blocked.has(unit.id)) continue;
        const score = cost(bin, unit) + (-Math.log(rand() || 1e-12) / (bin.size - bin.count)) * 0.01;
        if (score < lowest) {
          lowest = score;
          target = bin;
        }
      }

      if (!target) {
        failed = true;
        break;
      }
      target.units.push(unit);
      target.count += unit.size;
      target.L += unit.L;
      target.P += unit.P;
      target.K += unit.K;
      conflicts[unit.id].forEach((id) => target.blocked.add(id));
    }

    if (failed) continue;
    const penalty = penaltyOf(bins);
    if (!best || penalty < best.penalty) best = { bins, penalty };
    if (best.penalty < 1e-9) break;
  }

  if (!best) return null;

  return best.bins.map((bin, i) => {
    const members = shuffled(bin.units.flatMap((unit) => unit.members)).map((idx) => ({
      id: people[idx].id,
      name: people[idx].name,
      gender: people[idx].gender,
      ketua: people[idx].ketua,
      isLeader: false
    }));

    if (options.leader) {
      const pool = members.filter((member) => member.ketua);
      pick(pool.length ? pool : members).isLeader = true;
    } else {
      members.forEach((member) => { member.isLeader = member.ketua; });
    }
    members.sort((a, b) => Number(b.isLeader) - Number(a.isLeader));

    return { id: `g${i + 1}`, name: groupName(i), members };
  });
}

function computeViolations(groups) {
  const where = new Map();
  groups.forEach((group) => group.members.forEach((member) => where.set(member.name.toLowerCase(), group)));
  const found = [];

  state.rules.forEach((rule) => {
    const present = rule.names.filter((name) => where.has(name.toLowerCase()));
    if (present.length < 2) return;

    if (rule.type === 'apart') {
      const buckets = new Map();
      present.forEach((name) => {
        const gid = where.get(name.toLowerCase()).id;
        buckets.set(gid, [...(buckets.get(gid) || []), name]);
      });
      buckets.forEach((names, gid) => {
        if (names.length > 1) found.push({ type: 'apart', names, gids: [gid], key: `apart:${rule.id}:${gid}` });
      });
    } else {
      const gids = [...new Set(present.map((name) => where.get(name.toLowerCase()).id))];
      if (gids.length > 1) found.push({ type: 'together', names: present, gids, key: `together:${rule.id}` });
    }
  });
  return found;
}

function updateControls(status = getStatus()) {
  const has = Boolean(state.groups);
  const busy = state.shuffling;

  $('#btn-reshuffle').disabled = !has || busy || !status.ok;
  $('#btn-copy').disabled = !has || busy;
  $('#btn-download').disabled = !has || busy;
  $('#btn-present').disabled = !has || busy;
  $('#btn-present-shuffle').disabled = busy || !status.ok;

  const total = has ? state.groups.reduce((sum, group) => sum + group.members.length, 0) : 0;
  const badgeEl = $('#board-badge');
  badgeEl.textContent = has ? `${state.groups.length} ${state.resultUnit} • ${total} peserta` : '0 kelompok • 0 peserta';
  badgeEl.classList.toggle('is-filled', has);

  renderFoot(status);
}

function renderFoot(status) {
  const button = $('#btn-shuffle');
  const hint = $('#shuffle-hint');

  button.disabled = !status.ok || state.shuffling;
  button.classList.toggle('is-busy', state.shuffling);
  $('span', button).textContent = state.shuffling ? 'Mengacak...' : 'Acak Sekarang';

  hint.className = `shuffle-hint${state.shuffling ? '' : status.ok ? ' is-ok' : status.kind === 'error' ? ' is-error' : ''}`;
  hint.innerHTML = state.shuffling ? 'Sedang mengacak...' : `${status.ok ? icon('check') : ''}${esc(status.hint)}`;
}

function renderPeople() {
  const { people, duplicates } = getParsed();
  const total = people.length;
  const L = people.filter((p) => p.gender === 'L').length;
  const P = people.filter((p) => p.gender === 'P').length;
  const K = people.filter((p) => p.ketua).length;

  const pill = $('#count-pill');
  pill.textContent = [`${total} peserta`, L && `${L} L`, P && `${P} P`, K && `${K} calon ketua`].filter(Boolean).join(' • ');
  pill.classList.toggle('is-filled', total > 0);

  const chip = (p) => `
    <span class="chip${p.ketua ? ' is-leader' : ''}">
      ${badge(p.gender)}${p.ketua ? `<span class="crown" title="Calon ketua">${icon('crown')}</span>` : ''}
      <span class="chip-name">${esc(p.name)}</span>
      <button type="button" class="chip-x" data-line="${p.line}" aria-label="Hapus ${esc(p.name)}">${icon('x')}</button>
    </span>`;

  $('#chips-box').innerHTML = total
    ? people.slice(0, CHIP_LIMIT).map(chip).join('') + (total > CHIP_LIMIT ? `<span class="chip chip-more">+${total - CHIP_LIMIT} lainnya</span>` : '')
    : '<p class="chips-empty">Belum ada peserta</p>';

  const note = $('#dup-note');
  note.hidden = duplicates === 0;
  note.textContent = duplicates
    ? `${duplicates} nama ganda terdeteksi dan dihitung sekali. Tekan Rapikan Daftar, atau beri nama berbeda jika memang orang yang berbeda.`
    : '';

  const cleanButton = $('#btn-clean');
  cleanButton.disabled = state.text.trim() === '' || state.cleaned;
  cleanButton.innerHTML = `${icon(state.cleaned ? 'check' : 'wand')}Rapikan Daftar`;

  const fileChip = $('#file-chip');
  fileChip.hidden = !state.file;
  fileChip.innerHTML = state.file
    ? `${icon('file')}<div class="file-info"><strong>${esc(state.file.name)}</strong><small>${state.file.lines} baris terbaca</small></div>
       <button type="button" class="icon-btn" data-file="remove" aria-label="Hapus file ${esc(state.file.name)}">${icon('x')}</button>`
    : '';

  renderReport();
}

function renderReport() {
  const box = $('#report');
  const report = state.report;
  box.hidden = !report;
  if (!report) {
    box.innerHTML = '';
    return;
  }

  box.innerHTML = `
    <span class="report-ico">${icon('check-circle')}</span>
    <div class="report-main">
      <p class="report-text">${reportText(report.counts)}</p>
      ${report.diff ? `<button type="button" class="link-btn" data-report="toggle" aria-expanded="${report.open}">${report.open ? 'Sembunyikan' : 'Lihat'} perubahan ${icon(report.open ? 'chevron-up' : 'chevron-down')}</button>` : ''}
      ${report.diff && report.open ? diffHTML(report.diff) : ''}
    </div>
    <button type="button" class="report-close" data-report="close" aria-label="Tutup laporan">${icon('x')}</button>`;
}

function renderSettings(status) {
  const o = state.options;
  const unit = unitWord();
  const byLabel = o.by === 'count' ? `Jumlah ${unit}` : `Anggota per ${unit}`;

  $$('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === o.mode)));
  $$('[data-by]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.by === o.by));
    button.textContent = button.dataset.by === 'count' ? `Jumlah ${unit}` : `Anggota per ${unit}`;
  });

  const input = $('#step-input');
  input.value = o.by === 'count' ? o.count : o.size;
  input.setAttribute('aria-label', byLabel);
  $$('input[name="theme"]').forEach((radio) => { radio.checked = radio.value === o.theme; });
  $('#opt-leader').checked = o.leader;
  $('#opt-balance').checked = o.balance;
  $('#opt-require').checked = o.requireLeader;

  const overflow = status.n >= 2 && status.g > status.n;
  const preview = $('#split-preview');
  const error = $('#split-error');
  preview.hidden = overflow;
  error.hidden = !overflow;
  error.innerHTML = overflow ? `${icon('alert-circle')}Peserta lebih sedikit dari jumlah ${unit}` : '';
  preview.textContent = status.n < 2 ? 'Tambahkan peserta untuk melihat pembagian' : overflow ? '' : splitSummary(status.n, status.g, unit, 'preview');
}

function renderRules(status) {
  $('#rules-wrap').hidden = state.rules.length === 0;
  $('#rules-list').innerHTML = status.analysis.resolved.map((rule) => {
    const names = rule.names.map((name) => `<span class="rule-name${rule.missing.includes(name) ? ' is-missing' : ''}">${esc(name)}</span>`).join(', ');
    return `
      <li class="rule-item is-${rule.type}">
        ${icon(rule.type === 'apart' ? 'arrows-apart' : 'arrows-together')}
        <p><b>${rule.type === 'apart' ? 'Pisahkan' : 'Satukan'}:</b> ${names}</p>
        <button type="button" class="icon-btn" data-rule-del="${esc(rule.id)}" aria-label="Hapus aturan ${esc(ruleLabel(rule))}">${icon('x')}</button>
      </li>`;
  }).join('');

  const messages = [...status.analysis.errors, ...status.warnings];
  $('#rule-warnings').innerHTML = messages.length
    ? `<div class="warn-box" role="status">${icon('alert-triangle')}<ul>${messages.map((message) => `<li>${esc(message)}</li>`).join('')}</ul></div>`
    : '';
}

function renderSummaries(status) {
  const o = state.options;
  const unit = unitWord();
  const groupsText = status.g > 0 ? `${status.g} ${unit}` : `${o.size} orang per ${unit}`;
  const problem = status.analysis.errors.length || status.warnings.length;

  const texts = {
    peserta: `${status.n} peserta`,
    pengaturan: `${o.mode === 'piket' ? 'Jadwal Piket' : 'Bagi Kelompok'} - ${groupsText} - tema ${THEMES[o.theme].label}`,
    aturan: state.rules.length ? `${state.rules.length} aturan${problem ? ' • perlu dicek' : ''}` : 'Belum ada aturan'
  };

  Object.entries(texts).forEach(([key, text]) => {
    const section = $(`#acc-${key}`);
    const summary = $(`#sum-${key}`);
    summary.textContent = text;
    summary.hidden = section.classList.contains('is-open');
  });
}

function stepsHTML(status) {
  const unit = unitWord();
  const hasPeople = status.n >= 2;
  const items = [
    { title: 'Tempel atau impor nama', sub: hasPeople ? `${status.n} peserta ditambahkan` : '', cls: hasPeople ? 'is-done' : '' },
    {
      title: `Atur jumlah ${unit}`,
      sub: hasPeople ? `${status.g} ${unit}${state.groupsTouched ? '' : ' (default)'}` : '',
      cls: hasPeople ? (status.kind === 'error' ? 'is-warn' : 'is-done') : ''
    },
    { title: 'Tekan Acak Sekarang', sub: status.kind === 'ready' ? 'Siap dijalankan' : '', cls: `is-last${status.kind === 'ready' ? ' is-next' : ''}` }
  ];

  return `<div class="steps">${items.map((item, i) => `
    ${i ? `<span class="step-sep">${icon('chevron-right')}</span>` : ''}
    <div class="step ${item.cls}">
      <span class="step-num">${item.cls.includes('is-done') ? icon('check') : item.cls.includes('is-warn') ? icon('alert-triangle') : i + 1}</span>
      <span class="step-text"><strong>${esc(item.title)}</strong>${item.sub ? `<small>${esc(item.sub)}</small>` : ''}</span>
    </div>`).join('')}</div>`;
}

function illustrationHTML(isError) {
  const card = (cls, name) => `<div class="ill-card ${cls}"><span class="ill-ico">${icon(name)}</span><i></i><i></i></div>`;
  return `<div class="ill" aria-hidden="true">${card('tilt-l', 'user')}${card('mid', 'users')}${card('tilt-r', 'user')}<span class="ill-dice${isError ? ' is-warn' : ''}">${icon(isError ? 'alert-triangle' : 'dice')}</span></div>`;
}

function previewHTML(status) {
  const sizes = computeSizes(status.n, status.g).sort((a, b) => b - a);
  return Array.from({ length: Math.min(status.g, 4) }, (_, i) => `
    <div class="preview-card" style="${colorVars(i)}">
      <div class="pc-head"><span class="gc-num">${i + 1}</span><strong>${esc(themeName(state.options.theme, i))}</strong><span class="count-pill">${sizes[i]} anggota</span></div>
      ${'<i></i>'.repeat(Math.min(sizes[i], 5))}
    </div>`).join('');
}

function idleHTML(status) {
  const unit = unitWord();

  if (status.kind === 'ready') {
    return `
      <div class="idle">
        <div class="preview-grid">${previewHTML(status)}</div>
        ${status.g > 4 ? `<p class="preview-more">+${status.g - 4} ${unit} lainnya</p>` : ''}
        <h2>Siap diacak</h2>
        <p class="idle-sub">${esc(splitSummary(status.n, status.g, unit, 'board'))}</p>
        ${stepsHTML(status)}
      </div>`;
  }

  const isError = status.kind === 'error';
  return `
    <div class="idle">
      ${illustrationHTML(isError)}
      <h2>${isError ? 'Belum bisa diacak' : 'Belum ada hasil'}</h2>
      ${isError
        ? `<div class="error-box" role="alert">${icon('alert-circle')}<ul>${status.errors.map((message) => `<li>${esc(message)}</li>`).join('')}</ul></div>`
        : '<p class="idle-sub">Tambahkan peserta lalu tekan Acak Sekarang</p>'}
      ${stepsHTML(status)}
    </div>`;
}

function memberHTML(member) {
  const swapping = Boolean(state.swapSource);
  const draggable = !state.shuffling && !state.presenting && !swapping;
  return `
    <li class="member${member.isLeader ? ' is-leader' : ''}${state.swapSource === member.id ? ' is-swap-source' : ''}" data-mid="${member.id}"
        draggable="${draggable}"${swapping ? ' tabindex="0" role="button"' : ''}>
      <span class="grip">${icon('grip')}</span>
      <span class="m-name" data-final="${esc(member.name)}">${esc(member.name)}</span>
      ${badge(member.gender)}
      ${member.isLeader ? `<span class="crown" title="Ketua">${icon('crown')}<span class="sr-only">Ketua</span></span>` : ''}
      <button type="button" class="m-menu" data-menu="${member.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Opsi untuk ${esc(member.name)}">${icon('more')}</button>
    </li>`;
}

function groupHTML(group, index, violations) {
  const L = group.members.filter((m) => m.gender === 'L').length;
  const P = group.members.filter((m) => m.gender === 'P').length;
  const mine = violations.filter((v) => v.gids.includes(group.id));

  const strips = mine.map((v) => `<div class="warn-strip" role="status">${icon('alert-triangle')}<span>Melanggar aturan ${v.type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${esc(joinNames(v.names))}</span></div>`).join('');
  const composition = L + P ? `
    <footer class="gc-foot">
      <div class="comp-bar" role="img" aria-label="${L} laki-laki, ${P} perempuan">${L ? `<span class="l" style="flex:${L}"></span>` : ''}${P ? `<span class="p" style="flex:${P}"></span>` : ''}</div>
      <small>${[L && `${L} L`, P && `${P} P`].filter(Boolean).join(' • ')}</small>
    </footer>` : '';

  return `
    <article class="group-card" data-gid="${group.id}" style="${colorVars(index)}">
      <header class="gc-head">
        <span class="gc-num">${index + 1}</span>
        <label class="gc-title">
          <span class="sr-only">Nama ${state.resultUnit} ${index + 1}</span>
          <input class="gc-name" data-gid="${group.id}" value="${esc(group.name)}" maxlength="30" autocomplete="off">
          ${icon('pencil')}
        </label>
        <span class="count-pill">${group.members.length} anggota</span>
      </header>
      ${strips}
      <ul class="member-list" data-gid="${group.id}">
        ${group.members.length ? group.members.map(memberHTML).join('') : '<li class="member-empty">Tarik nama ke sini</li>'}
      </ul>
      ${composition}
    </article>`;
}

function resultHTML() {
  const violations = computeViolations(state.groups);
  const banners = [];

  if (state.swapSource) {
    const found = findMember(state.swapSource);
    banners.push(`<div class="banner banner-teal">${icon('swap')}<span>Pilih anggota lain untuk ditukar dengan <b>${esc(found ? found.member.name : '')}</b>.</span><button type="button" class="btn btn-teal" data-act="cancel-swap">Batal</button></div>`);
  }
  if (state.manual) {
    banners.push(`<div class="banner banner-amber">${icon('info')}<span>Hasil diubah manual</span><button type="button" class="btn btn-outline" data-act="restore">${icon('undo')}Kembalikan hasil awal</button></div>`);
  }

  return `${banners.join('')}<div class="groups-grid${state.swapSource ? ' is-swapping' : ''}">${state.groups.map((group, i) => groupHTML(group, i, violations)).join('')}</div>`;
}

function renderBoard(status = getStatus()) {
  $('#board-body').innerHTML = state.groups ? resultHTML() : idleHTML(status);
  updateControls(status);
}

function update() {
  const status = getStatus();
  renderPeople();
  renderSettings(status);
  renderRules(status);
  renderSummaries(status);
  pickers.forEach((picker) => picker.refresh());
  if (state.groups) updateControls(status);
  else renderBoard(status);
}

function announce(message) {
  $('#sr-status').textContent = message;
}

let toastTimer;
function showToast(message, tone = '') {
  const toast = $('#toast');
  toast.textContent = message;
  toast.className = `toast show${tone ? ` is-${tone}` : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
}

const pickers = [];

function createPicker(root, onChange) {
  root.innerHTML = `
    <div class="picker-field">
      <span class="picker-chips"></span>
      <input type="text" class="picker-input" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Cari nama peserta..." aria-label="Cari nama peserta">
    </div>
    <ul class="picker-list" role="listbox" hidden></ul>`;

  const input = $('.picker-input', root);
  const list = $('.picker-list', root);
  const chips = $('.picker-chips', root);
  const picker = { selected: [], refresh: draw, clear };
  let options = [];
  let active = -1;

  function draw() {
    chips.innerHTML = picker.selected.map((name, i) => `<span class="pchip">${esc(name)}<button type="button" data-remove="${i}" aria-label="Hapus ${esc(name)}">${icon('x')}</button></span>`).join('');

    const query = input.value.trim().toLowerCase();
    const taken = new Set(picker.selected.map((name) => name.toLowerCase()));
    const people = getParsed().people;
    options = people.map((p) => p.name).filter((name) => !taken.has(name.toLowerCase()) && name.toLowerCase().includes(query)).slice(0, 8);

    const open = document.activeElement === input;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    list.innerHTML = options.length
      ? options.map((name, i) => `<li role="option" data-i="${i}" class="${i === active ? 'is-active' : ''}">${esc(name)}</li>`).join('')
      : `<li class="picker-empty">${people.length ? 'Tidak ada nama yang cocok' : 'Tambahkan peserta terlebih dahulu'}</li>`;
    onChange(picker);
  }

  function clear() {
    picker.selected = [];
    input.value = '';
    active = -1;
    draw();
  }

  function add(name) {
    picker.selected.push(name);
    input.value = '';
    active = -1;
    draw();
    input.focus();
  }

  input.addEventListener('input', () => {
    active = -1;
    draw();
  });
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(draw, 120));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = options.length ? (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length : -1;
      draw();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const choice = active >= 0 ? options[active] : input.value.trim() ? options[0] : null;
      if (choice) add(choice);
    } else if (event.key === 'Backspace' && !input.value && picker.selected.length) {
      picker.selected.pop();
      draw();
    }
  });
  list.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const item = event.target.closest('[data-i]');
    if (item) add(options[Number(item.dataset.i)]);
  });
  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    picker.selected.splice(Number(button.dataset.remove), 1);
    draw();
  });

  pickers.push(picker);
  draw();
  return picker;
}

function addRule(type, picker) {
  if (picker.selected.length < 2) return;

  const key = [...picker.selected].map((name) => name.toLowerCase()).sort().join('|');
  const exists = state.rules.some((rule) => rule.type === type && [...rule.names].map((name) => name.toLowerCase()).sort().join('|') === key);
  if (exists) {
    showToast('Aturan yang sama sudah ada', 'warn');
    return;
  }

  state.rules.push({ id: `r${Date.now().toString(36)}${state.rules.length}`, type, names: [...picker.selected] });
  picker.clear();
  saveState();
  update();
  showToast(`Aturan ${type === 'apart' ? 'Pisahkan' : 'Satukan'} ditambahkan`);
}

let menuEl = null;
let menuAnchor = null;

function closeMenu(restoreFocus = false) {
  if (!menuEl) return;
  menuEl.remove();
  menuEl = null;
  if (menuAnchor) {
    menuAnchor.setAttribute('aria-expanded', 'false');
    if (restoreFocus && menuAnchor.isConnected) menuAnchor.focus();
  }
  menuAnchor = null;
}

function placeMenu(menu, anchor) {
  const a = anchor.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  const left = clamp(a.right - m.width, 8, Math.max(8, window.innerWidth - m.width - 8));
  const below = a.bottom + 6;
  const top = below + m.height > window.innerHeight - 8 ? Math.max(8, a.top - m.height - 6) : below;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

function openMenu(anchor, items, title) {
  closeMenu();
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.setAttribute('role', 'menu');
  document.body.append(menu);
  menuEl = menu;
  menuAnchor = anchor;
  anchor.setAttribute('aria-expanded', 'true');

  const show = (list, heading) => {
    menu.innerHTML = (heading ? `<p class="menu-title">${esc(heading)}</p>` : '')
      + list.map((item) => `<button type="button" role="menuitem">${item.icon ? icon(item.icon) : ''}<span>${esc(item.label)}</span></button>`).join('');
    $$('button', menu).forEach((button, i) => button.addEventListener('click', () => {
      const next = list[i].run();
      if (next) show(next.items, next.title);
      else closeMenu();
    }));
    placeMenu(menu, anchor);
    const first = $('button', menu);
    if (first) first.focus();
  };

  show(items, title);
}

function toggleMenu(anchor, items, title) {
  if (menuEl && menuAnchor === anchor) closeMenu(true);
  else openMenu(anchor, items, title);
}

function findMember(id) {
  for (const group of state.groups) {
    const index = group.members.findIndex((member) => member.id === id);
    if (index >= 0) return { group, index, member: group.members[index] };
  }
  return null;
}

function normalizeLeaders() {
  if (!state.leaderAuto) return;
  state.groups.forEach((group) => {
    const leaders = group.members.filter((member) => member.isLeader);
    leaders.slice(1).forEach((member) => { member.isLeader = false; });
    if (!leaders.length && group.members.length) {
      const pool = group.members.filter((member) => member.ketua);
      pick(pool.length ? pool : group.members).isLeader = true;
    }
  });
}

function applyEdit(mutator, message) {
  const before = new Set(computeViolations(state.groups).map((v) => v.key));
  mutator();
  normalizeLeaders();
  state.manual = true;
  state.swapSource = null;
  renderBoard();

  const fresh = computeViolations(state.groups).filter((v) => !before.has(v.key));
  if (fresh.length) {
    const first = fresh[0];
    showToast(`Perpindahan ini melanggar aturan ${first.type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${joinNames(first.names)}`, 'warn');
  } else {
    announce(message);
  }
}

function moveMember(id, groupId, index) {
  const found = findMember(id);
  const target = state.groups.find((group) => group.id === groupId);
  if (!found || !target) return;
  if (found.group === target && (index === found.index || index === found.index + 1)) return;

  applyEdit(() => {
    const [member] = found.group.members.splice(found.index, 1);
    let at = index;
    if (found.group === target && found.index < index) at--;
    target.members.splice(clamp(at, 0, target.members.length), 0, member);
  }, `${found.member.name} dipindah ke ${target.name}`);
}

function swapMembers(idA, idB) {
  const a = findMember(idA);
  const b = findMember(idB);
  if (!a || !b) return;

  applyEdit(() => {
    a.group.members[a.index] = b.member;
    b.group.members[b.index] = a.member;
  }, `${a.member.name} ditukar dengan ${b.member.name}`);
}

function startSwap(id) {
  state.swapSource = id;
  renderBoard();
  const row = $('.is-swap-source');
  if (row) row.focus();
  announce('Pilih anggota lain untuk ditukar');
}

function cancelSwap() {
  state.swapSource = null;
  renderBoard();
}

function restoreInitial() {
  const names = new Map(state.groups.map((group) => [group.id, group.name]));
  state.groups = clone(state.initial);
  state.groups.forEach((group) => { group.name = names.get(group.id) || group.name; });
  state.manual = false;
  state.swapSource = null;
  renderBoard();
  showToast('Hasil awal dikembalikan');
}

function renameGroup(input) {
  const index = state.groups.findIndex((group) => group.id === input.dataset.gid);
  if (index < 0) return;

  const value = input.value.replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!value) {
    input.value = state.groups[index].name;
    return;
  }
  state.groups[index].name = value;
  state.customNames[index] = value;
  input.value = value;
  announce(`Nama ${state.resultUnit} diubah menjadi ${value}`);
}

function openMemberMenu(button) {
  const id = button.dataset.menu;
  const found = findMember(id);
  if (!found) return;

  const items = [];
  if (state.groups.length > 1) {
    items.push({
      icon: 'users',
      label: 'Pindah ke kelompok...',
      run: () => ({
        title: `Pindahkan ${found.member.name} ke`,
        items: state.groups.filter((group) => group !== found.group).map((group) => ({
          label: `${group.name} (${group.members.length})`,
          run: () => moveMember(id, group.id, group.members.length)
        }))
      })
    });
  }
  items.push({ icon: 'swap', label: 'Tukar dengan...', run: () => startSwap(id) });
  toggleMenu(button, items, found.member.name);
}

function handleSwapClick(id) {
  const source = state.swapSource;
  if (!source) return;
  if (id === source) cancelSwap();
  else swapMembers(source, id);
}

function setupDragDrop(board) {
  let dragId = null;

  const clearMarks = () => {
    $$('.drop-target, .drop-before, .drop-end', board).forEach((el) => el.classList.remove('drop-target', 'drop-before', 'drop-end'));
  };

  board.addEventListener('dragstart', (event) => {
    const row = event.target.closest('.member');
    if (!row || state.shuffling || state.presenting || state.swapSource) {
      event.preventDefault();
      return;
    }
    dragId = row.dataset.mid;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', dragId);
    requestAnimationFrame(() => row.classList.add('dragging'));
  });

  board.addEventListener('dragover', (event) => {
    if (!dragId) return;
    const card = event.target.closest('.group-card');
    if (!card) return;

    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    clearMarks();
    card.classList.add('drop-target');

    const rows = $$('.member:not(.dragging)', card);
    const before = rows.find((row) => {
      const box = row.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    if (before) before.classList.add('drop-before');
    else $('.member-list', card).classList.add('drop-end');
  });

  board.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget || !board.contains(event.relatedTarget)) clearMarks();
  });

  board.addEventListener('drop', (event) => {
    if (!dragId) return;
    const card = event.target.closest('.group-card');
    if (!card) return;

    event.preventDefault();
    const group = state.groups.find((g) => g.id === card.dataset.gid);
    const marker = $('.drop-before', card);
    const index = marker ? group.members.findIndex((member) => member.id === marker.dataset.mid) : group.members.length;
    const id = dragId;
    dragId = null;
    clearMarks();
    moveMember(id, group.id, index);
  });

  document.addEventListener('dragend', () => {
    dragId = null;
    clearMarks();
    $$('.dragging', board).forEach((row) => row.classList.remove('dragging'));
  });
}

const sound = {
  ctx: null,
  ensure() {
    if (!state.sound) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && Context) this.ctx = new Context();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  },
  beep(frequency, duration, type, volume, slideTo) {
    if (!state.sound || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  },
  tick() { this.beep(820 + rand() * 140, 0.035, 'square', 0.025); },
  lock() { this.beep(520, 0.16, 'sine', 0.07, 780); }
};

function lockCard(card) {
  card.classList.remove('is-spinning');
  card.classList.add('is-locked');
  $$('.m-name', card).forEach((el) => { el.textContent = el.dataset.final; });
  sound.lock();
}

function playShuffle() {
  const board = $('#board-body');
  const cards = $$('.group-card', board);

  if (prefersReducedMotion()) {
    board.classList.add('fade-in');
    return wait(400).then(() => board.classList.remove('fade-in'));
  }

  const names = state.groups.flatMap((group) => group.members.map((member) => member.name));
  const total = 1800;
  const firstLock = 700;
  cards.forEach((card, i) => {
    card.classList.add('is-spinning');
    card.dataset.lockAt = String(firstLock + ((total - firstLock) * (i + 1)) / cards.length);
  });

  return new Promise((resolve) => {
    const start = performance.now();
    const timer = setInterval(() => {
      const elapsed = performance.now() - start;
      let spinning = 0;

      cards.forEach((card) => {
        if (card.classList.contains('is-locked')) return;
        if (elapsed >= Number(card.dataset.lockAt)) {
          lockCard(card);
          return;
        }
        spinning++;
        $$('.m-name', card).forEach((el) => { el.textContent = pick(names); });
      });

      if (spinning) sound.tick();
      if (elapsed >= total + 80) {
        clearInterval(timer);
        cards.forEach((card) => card.classList.remove('is-locked'));
        resolve();
      }
    }, 85);
  });
}

async function runShuffle() {
  if (state.shuffling) return;

  const status = getStatus();
  if (!status.ok) {
    showToast(status.hint, 'error');
    return;
  }

  sound.ensure();
  closeMenu();

  const groups = buildGroups(getParsed().people, status.g, state.rules, state.options);
  if (!groups) {
    showToast('Pengacakan tidak bisa memenuhi semua aturan. Kurangi aturan atau ubah jumlah kelompok.', 'error');
    return;
  }

  state.groups = groups;
  state.initial = clone(groups);
  state.manual = false;
  state.swapSource = null;
  state.leaderAuto = state.options.leader;
  state.resultUnit = unitWord();
  state.shuffling = true;

  setTab('hasil');
  renderBoard(status);
  await playShuffle();

  state.shuffling = false;
  renderBoard(status);
  announce(`Pengacakan selesai: ${groups.length} ${state.resultUnit}, ${status.n} peserta`);
}

function resultText() {
  return state.groups.map((group) => {
    const lines = group.members.map((member, i) => `${i + 1}. ${member.name}${member.isLeader ? ' (Ketua)' : ''}`);
    return `${group.name} (${group.members.length} anggota)\n${lines.join('\n')}`;
  }).join('\n\n');
}

async function copyResult() {
  if (!state.groups) return;
  const text = resultText();

  try {
    await navigator.clipboard.writeText(text);
    showToast('Hasil disalin ke clipboard');
    return;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand && document.execCommand('copy');
    area.remove();
    showToast(ok ? 'Hasil disalin ke clipboard' : 'Gagal menyalin. Salin manual dari layar.', ok ? '' : 'error');
  }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const fileStamp = () => new Date().toISOString().slice(0, 10);

function downloadCsv() {
  const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;
  const rows = [['Kelompok', 'Nama', 'Ketua', 'Gender']];
  state.groups.forEach((group) => group.members.forEach((member) => {
    rows.push([group.name, member.name, member.isLeader ? 'Ya' : '', member.gender || '']);
  }));
  const csv = `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}`;
  saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `team-randomizer-${fileStamp()}.csv`);
  showToast('File CSV diunduh');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitCanvasText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let end = text.length;
  while (end > 1 && ctx.measureText(`${text.slice(0, end)}…`).width > maxWidth) end--;
  return `${text.slice(0, end).trimEnd()}…`;
}

function downloadImage() {
  const groups = state.groups;
  const cols = Math.min(3, groups.length);
  const cardW = 340;
  const gap = 20;
  const pad = 28;
  const headH = 62;
  const rowH = 34;
  const titleH = 84;
  const rows = [];
  for (let i = 0; i < groups.length; i += cols) rows.push(groups.slice(i, i + cols));
  const heights = rows.map((row) => headH + Math.max(1, ...row.map((group) => group.members.length)) * rowH + 18);
  const width = pad * 2 + cols * cardW + (cols - 1) * gap;
  const height = titleH + heights.reduce((sum, h) => sum + h, 0) + (rows.length - 1) * gap + pad;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'middle';
  const font = (weight, size) => `${weight} ${size}px Manrope, "Segoe UI", system-ui, sans-serif`;

  ctx.fillStyle = '#f4f7f6';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#16222a';
  ctx.font = font(800, 24);
  ctx.fillText('Hasil Pembagian - Team Randomizer', pad, 38);
  ctx.fillStyle = '#55656e';
  ctx.font = font(500, 14);
  const people = groups.reduce((sum, group) => sum + group.members.length, 0);
  const date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillText(`${groups.length} ${state.resultUnit} • ${people} peserta • ${date}`, pad, 64);

  let y = titleH;
  rows.forEach((row, r) => {
    row.forEach((group, c) => {
      const x = pad + c * (cardW + gap);
      const [color] = GROUP_COLORS[groups.indexOf(group) % GROUP_COLORS.length];

      roundRect(ctx, x, y, cardW, heights[r], 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#dce4e2';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      roundRect(ctx, x, y, cardW, heights[r], 16);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.fillRect(x, y, cardW, 5);
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#16222a';
      ctx.font = font(800, 17);
      ctx.fillText(fitCanvasText(ctx, group.name, cardW - 130), x + 18, y + 32);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#55656e';
      ctx.font = font(600, 12);
      ctx.fillText(`${group.members.length} anggota`, x + cardW - 18, y + 32);

      group.members.forEach((member, k) => {
        const cy = y + headH + k * rowH + rowH / 2 - 4;
        roundRect(ctx, x + 12, cy - 14, cardW - 24, 28, 8);
        ctx.fillStyle = member.isLeader ? '#fff6d6' : '#f4f8f7';
        ctx.fill();

        ctx.textAlign = 'left';
        ctx.fillStyle = '#16222a';
        ctx.font = font(600, 14);
        ctx.fillText(fitCanvasText(ctx, member.name, cardW - 120), x + 24, cy);

        ctx.textAlign = 'right';
        if (member.isLeader) {
          ctx.fillStyle = '#ffc857';
          roundRect(ctx, x + cardW - 80, cy - 10, 56, 20, 10);
          ctx.fill();
          ctx.fillStyle = '#5a3b00';
          ctx.font = font(800, 11);
          ctx.textAlign = 'center';
          ctx.fillText('Ketua', x + cardW - 52, cy + 0.5);
        } else if (member.gender) {
          ctx.fillStyle = member.gender === 'L' ? '#3454c7' : '#c72868';
          ctx.font = font(800, 12);
          ctx.fillText(member.gender, x + cardW - 24, cy);
        }
      });
    });
    y += heights[r] + gap;
  });

  canvas.toBlob((blob) => {
    if (blob) {
      saveBlob(blob, `team-randomizer-${fileStamp()}.png`);
      showToast('Gambar diunduh');
    } else {
      showToast('Gagal membuat gambar', 'error');
    }
  }, 'image/png');
}

function enterPresentation() {
  if (!state.groups || state.shuffling) return;
  closeMenu();
  state.presenting = true;
  state.swapSource = null;
  document.body.classList.add('presenting');
  renderBoard();

  const request = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  if (request && request.catch) request.catch(() => {});
  $('#btn-present-exit').focus();
}

function exitPresentation() {
  if (!state.presenting) return;
  state.presenting = false;
  document.body.classList.remove('presenting');
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  renderBoard();
  $('#btn-present').focus();
}

function setTab(tab) {
  $('.workspace').dataset.tab = tab;
  $$('.tabbar button').forEach((button) => button.setAttribute('aria-selected', String(button.dataset.tab === tab)));
}

function setSound(on) {
  state.sound = on;
  const button = $('#btn-sound');
  button.setAttribute('aria-pressed', String(on));
  button.setAttribute('aria-label', on ? 'Suara hidup' : 'Suara mati');
  button.title = on ? 'Suara hidup' : 'Suara mati';
  button.innerHTML = icon(on ? 'volume' : 'volume-off');
  saveState();
}

function toggleAccordion(button) {
  const section = button.closest('.acc');
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  section.classList.toggle('is-open', open);
  $('.acc-body', section).hidden = !open;
  renderSummaries(getStatus());
}

function setMode(mode) {
  const o = state.options;
  if (o.mode === mode) return;
  o.mode = mode;

  if (mode === 'piket') {
    if (o.theme === 'angka') o.theme = 'hari';
    if (!state.groupsTouched && o.by === 'count') o.count = 5;
  } else {
    if (o.theme === 'hari') o.theme = 'angka';
    if (!state.groupsTouched && o.by === 'count') o.count = 4;
  }
  state.customNames = {};
  saveState();
  update();
}

function changeAmount(next) {
  const o = state.options;
  if (o.by === 'count') o.count = clamp(next, 2, MAX_GROUPS);
  else o.size = clamp(next, 2, MAX_SIZE);
  state.groupsTouched = true;
  saveState();
  update();
}

function cleanNow() {
  const result = cleanText(state.text);
  state.text = result.text;
  state.cleaned = true;
  state.report = { counts: result.counts, diff: result.diff, open: Boolean(result.diff) };
  $('#names-input').value = state.text;
  saveState();
  update();
}

function removeLine(line) {
  const lines = state.text.split(/\r?\n/);
  lines.splice(line, 1);
  state.text = lines.join('\n');
  state.cleaned = false;
  state.report = null;
  $('#names-input').value = state.text;
  saveState();
  update();
}

function init() {
  loadState();

  $('#names-input').value = state.text;
  setSound(state.sound);

  const apartPicker = createPicker($('#picker-apart'), (picker) => { $('#add-apart').disabled = picker.selected.length < 2; });
  const togetherPicker = createPicker($('#picker-together'), (picker) => { $('#add-together').disabled = picker.selected.length < 2; });

  $('#names-input').addEventListener('input', (event) => {
    state.text = event.target.value;
    state.cleaned = false;
    state.report = null;
    saveState();
    update();
  });

  $('#btn-import').addEventListener('click', () => $('#file-input').click());
  $('#file-input').addEventListener('change', (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (file) importFile(file);
  });

  const zone = $('#dropzone');
  ['dragenter', 'dragover'].forEach((type) => zone.addEventListener(type, (event) => {
    event.preventDefault();
    zone.classList.add('is-over');
  }));
  ['dragleave', 'drop'].forEach((type) => zone.addEventListener(type, (event) => {
    event.preventDefault();
    zone.classList.remove('is-over');
  }));
  zone.addEventListener('drop', (event) => {
    const file = event.dataTransfer && event.dataTransfer.files[0];
    if (file) importFile(file);
  });

  const hasFiles = (event) => event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files');
  window.addEventListener('dragover', (event) => { if (hasFiles(event)) event.preventDefault(); });
  window.addEventListener('drop', (event) => { if (hasFiles(event)) event.preventDefault(); });

  $('#file-chip').addEventListener('click', (event) => {
    if (event.target.closest('[data-file="remove"]')) removeImportedFile();
  });
  $('#btn-clean').addEventListener('click', cleanNow);
  $('#report').addEventListener('click', (event) => {
    const action = event.target.closest('[data-report]');
    if (!action) return;
    if (action.dataset.report === 'close') state.report = null;
    else state.report.open = !state.report.open;
    renderReport();
  });
  $('#chips-box').addEventListener('click', (event) => {
    const button = event.target.closest('.chip-x');
    if (button) removeLine(Number(button.dataset.line));
  });

  $$('.acc-toggle').forEach((button) => button.addEventListener('click', () => toggleAccordion(button)));

  $$('[data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  $$('[data-by]').forEach((button) => button.addEventListener('click', () => {
    state.options.by = button.dataset.by;
    saveState();
    update();
  }));
  $$('[data-step]').forEach((button) => button.addEventListener('click', () => {
    const o = state.options;
    changeAmount((o.by === 'count' ? o.count : o.size) + Number(button.dataset.step));
  }));
  $('#step-input').addEventListener('change', (event) => {
    const value = parseInt(event.target.value, 10);
    const o = state.options;
    if (Number.isNaN(value)) {
      event.target.value = o.by === 'count' ? o.count : o.size;
      return;
    }
    changeAmount(value);
  });
  $$('input[name="theme"]').forEach((radio) => radio.addEventListener('change', () => {
    state.options.theme = radio.value;
    state.customNames = {};
    saveState();
    update();
  }));
  [['#opt-leader', 'leader'], ['#opt-balance', 'balance'], ['#opt-require', 'requireLeader']].forEach(([selector, key]) => {
    $(selector).addEventListener('change', (event) => {
      state.options[key] = event.target.checked;
      saveState();
      update();
    });
  });

  $('#add-apart').addEventListener('click', () => addRule('apart', apartPicker));
  $('#add-together').addEventListener('click', () => addRule('together', togetherPicker));
  $('#rules-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-rule-del]');
    if (!button) return;
    state.rules = state.rules.filter((rule) => rule.id !== button.dataset.ruleDel);
    saveState();
    update();
  });

  $('#btn-shuffle').addEventListener('click', runShuffle);
  $('#btn-reshuffle').addEventListener('click', runShuffle);
  $('#btn-present-shuffle').addEventListener('click', runShuffle);
  $('#btn-copy').addEventListener('click', copyResult);
  $('#btn-download').addEventListener('click', (event) => {
    toggleMenu(event.currentTarget, [
      { icon: 'file', label: 'Unduh CSV (.csv)', run: downloadCsv },
      { icon: 'image', label: 'Unduh Gambar (.png)', run: downloadImage }
    ]);
  });
  $('#btn-present').addEventListener('click', enterPresentation);
  $('#btn-present-exit').addEventListener('click', exitPresentation);
  $('#btn-sound').addEventListener('click', () => {
    setSound(!state.sound);
    if (state.sound) {
      sound.ensure();
      sound.tick();
    }
  });
  $$('.tabbar button').forEach((button) => button.addEventListener('click', () => setTab(button.dataset.tab)));

  const board = $('#board-body');
  board.addEventListener('click', (event) => {
    const action = event.target.closest('[data-act]');
    if (action) {
      if (action.dataset.act === 'restore') restoreInitial();
      else cancelSwap();
      return;
    }
    const menuButton = event.target.closest('[data-menu]');
    if (menuButton) {
      openMemberMenu(menuButton);
      return;
    }
    const row = event.target.closest('.member');
    if (row && state.swapSource) handleSwapClick(row.dataset.mid);
  });
  board.addEventListener('keydown', (event) => {
    if (event.target.matches('.gc-name') && event.key === 'Enter') {
      event.target.blur();
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && state.swapSource && event.target.matches('.member')) {
      event.preventDefault();
      handleSwapClick(event.target.dataset.mid);
    }
  });
  board.addEventListener('change', (event) => {
    if (event.target.matches('.gc-name')) renameGroup(event.target);
  });
  setupDragDrop(board);

  document.addEventListener('pointerdown', (event) => {
    if (menuEl && !menuEl.contains(event.target) && !event.target.closest('[aria-haspopup="menu"]')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (menuEl) closeMenu(true);
    else if (state.swapSource) cancelSwap();
    else if (state.presenting) exitPresentation();
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && state.presenting) exitPresentation();
  });
  window.addEventListener('resize', () => closeMenu());

  update();
}

init();