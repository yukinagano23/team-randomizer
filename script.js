'use strict';

const STORAGE_KEY = 'team-randomizer:v1', CHIP_LIMIT = 300, MAX_GROUPS = 20, MAX_SIZE = 50, MAX_FILE_BYTES = 1024 * 1024;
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
  text: '', options: { ...DEFAULT_OPTIONS }, rules: [], groupsTouched: false, sound: true, cleaned: false,
  report: null, file: null, groups: null, initial: null, manual: false, shuffling: false,
  presenting: false, swapSource: null, leaderAuto: true, resultUnit: 'kelompok', customNames: {}
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icon = (n, c = '') => `<svg class="icon ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const clone = (v) => JSON.parse(JSON.stringify(v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const joinNames = (n) => (n.length < 3 ? n.join(' dan ') : `${n.slice(0, -1).join(', ')}, dan ${n[n.length - 1]}`);
const unitWord = () => (state.options.mode === 'piket' ? 'hari' : 'kelompok');
const badge = (g) => (g ? `<span class="g-badge ${g.toLowerCase()}" title="${g === 'L' ? 'Laki-laki' : 'Perempuan'}">${g}</span>` : '');
const colorVars = (i) => { const [b, k] = GROUP_COLORS[i % GROUP_COLORS.length]; return `--gc:${b};--gc-soft:${b}24;--gc-ink:${k}`; };
const fileStamp = () => new Date().toISOString().slice(0, 10);
const groupCount = (total) => (state.options.by === 'size' ? (total ? Math.ceil(total / state.options.size) : 0) : state.options.count);
const ruleLabel = (r) => `${r.type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${r.names.join(', ')}`;

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function themeName(theme, idx) {
  const cfg = THEMES[theme];
  if (!cfg.list) return `Kelompok ${idx + 1}`;
  const round = Math.floor(idx / cfg.list.length);
  return `${cfg.prefix ? `${cfg.prefix} ` : ''}${cfg.list[idx % cfg.list.length]}${round ? ` ${round + 1}` : ''}`;
}
const groupName = (i) => state.customNames[i] || themeName(state.options.theme, i);

function computeSizes(total, groups) {
  const base = Math.floor(total / groups), extra = total % groups;
  return Array.from({ length: groups }, (_, i) => base + (i < extra ? 1 : 0));
}

function splitSummary(total, groups, unit, lead) {
  const base = Math.floor(total / groups), extra = total % groups;
  const prefix = lead === 'board' ? `${total} peserta akan dibagi menjadi ${groups} ${unit}` : `${total} peserta menjadi ${groups} ${unit}`;
  if (!extra) return lead === 'board' ? `${prefix}, masing-masing ${base} orang` : `${prefix}: ${groups} ${unit} berisi ${base} orang`;
  return `${prefix}: ${extra} ${unit} berisi ${base + 1} orang dan ${groups - extra} ${unit} berisi ${base} orang`;
}

function saveState() {
  try {
    const { text, options, rules, sound, groupsTouched } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ text, options, rules, sound, groupsTouched }));
  } catch { console.warn('Data gagal disimpan ke browser.'); }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return;
    const o = saved.options || {}, opts = state.options;
    if (typeof saved.text === 'string') state.text = saved.text;
    if (['grup', 'piket'].includes(o.mode)) opts.mode = o.mode;
    if (['count', 'size'].includes(o.by)) opts.by = o.by;
    if (Number.isFinite(o.count)) opts.count = clamp(Math.round(o.count), 2, MAX_GROUPS);
    if (Number.isFinite(o.size)) opts.size = clamp(Math.round(o.size), 2, MAX_SIZE);
    if (THEMES[o.theme]) opts.theme = o.theme;
    ['leader', 'balance', 'requireLeader'].forEach((k) => { if (typeof o[k] === 'boolean') opts[k] = o[k]; });
    if (Array.isArray(saved.rules)) {
      state.rules = saved.rules
        .filter((r) => r && ['apart', 'together'].includes(r.type) && Array.isArray(r.names) && r.names.length >= 2 && r.names.every((n) => typeof n === 'string'))
        .map((r, i) => ({ id: String(r.id || `r${i}`), type: r.type, names: r.names }));
    }
    if (typeof saved.sound === 'boolean') state.sound = saved.sound;
    if (typeof saved.groupsTouched === 'boolean') state.groupsTouched = saved.groupsTouched;
  } catch { console.warn('Data tersimpan tidak bisa dibaca, memakai pengaturan awal.'); }
}

function parseLine(raw) {
  let gender = null, ketua = false;
  const name = raw.replace(NUMBER_PREFIX, '')
    .replace(/\[\s*([LP])\s*\]/gi, (_, g) => ((gender = g.toUpperCase()), ' '))
    .replace(/\*\s*ketua\s*\*/gi, () => ((ketua = true), ' '))
    .replace(/\s+/g, ' ').trim();
  return name ? { name, gender, ketua } : null;
}

let parsedCache = { text: null, value: null };
function getParsed() {
  if (parsedCache.text === state.text) return parsedCache.value;
  const people = [], seen = new Set();
  let duplicates = 0;
  state.text.split(/\r?\n/).forEach((raw, line) => {
    const entry = parseLine(raw);
    if (!entry) return;
    const key = entry.name.toLowerCase();
    if (seen.has(key)) return void duplicates++;
    seen.add(key);
    people.push({ id: `p${people.length + 1}`, line, ...entry });
  });
  return (parsedCache = { text: state.text, value: { people, duplicates } }).value;
}

function cleanText(text) {
  const lines = text.split(/\r?\n/);
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  const counts = { blank: 0, numbered: 0, spaces: 0, duplicates: 0 }, seen = new Set();
  const rows = lines.map((raw) => {
    const entry = parseLine(raw);
    if (!entry) return counts.blank++, { raw, out: null, kind: 'blank' };
    const key = entry.name.toLowerCase();
    if (seen.has(key)) return counts.duplicates++, { raw, out: null, kind: 'duplicate' };
    seen.add(key);
    const stripped = raw.replace(NUMBER_PREFIX, ''), out = stripped.trim().replace(/\s+/g, ' ');
    if (stripped !== raw) counts.numbered++;
    if (out !== stripped) counts.spaces++;
    return { raw, out, kind: 'keep' };
  });
  const at = rows.findIndex((r) => r.out === null || r.out !== r.raw), slice = at < 0 ? [] : rows.slice(at, at + 6);
  return {
    text: rows.filter((r) => r.out !== null).map((r) => r.out).join('\n'), counts,
    diff: at < 0 ? null : { before: slice, after: slice.filter((r) => r.out !== null).map((r) => r.out), more: rows.length > at + 6 }
  };
}

function reportText(c) {
  const p = [
    c.blank && `<b>${c.blank}</b> baris kosong dihapus`,
    c.numbered && `<b>${c.numbered}</b> nomor urut dibersihkan`,
    c.spaces && `<b>${c.spaces}</b> baris spasi dirapikan`,
    c.duplicates && `<b>${c.duplicates}</b> nama ganda dihapus`
  ].filter(Boolean);
  return p.length ? `<b>Daftar dirapikan:</b> ${p.join(', ')}.` : '<b>Daftar sudah rapi.</b> Tidak ada yang perlu diubah.';
}

const diffHTML = ({ before, after, more }) => {
  const extra = more ? '<span class="dl is-blank">…</span>' : '';
  const left = before.map((r) => (r.kind === 'blank' ? '<span class="dl is-blank">(kosong)</span>' : `<span class="dl${r.kind === 'duplicate' ? ' is-removed' : ''}">${esc(r.raw)}</span>`)).join('');
  const right = after.map((l) => `<span class="dl">${esc(l)}</span>`).join('');
  return `<div class="diff"><div class="diff-col"><h4>Sebelum</h4><div class="diff-box">${left}${extra}</div></div><span class="diff-arrow">${icon('arrow-right')}</span><div class="diff-col"><h4>Sesudah</h4><div class="diff-box">${right}${extra}</div></div></div>`;
};

const readText = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).replace(/^\uFEFF/, ''));
  r.onerror = () => rej(r.error);
  r.readAsText(file, 'utf-8');
});

function splitCsv(row, delim) {
  const cells = [];
  let cell = '', quoted = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '"') (quoted && row[i + 1] === '"') ? (cell += '"', i++) : (quoted = !quoted);
    else if (ch === delim && !quoted) (cells.push(cell), cell = '');
    else cell += ch;
  }
  return [...cells, cell];
}

function csvToLines(raw) {
  const rows = raw.split(/\r?\n/).filter((r) => r.trim());
  if (!rows.length) return [];
  const delim = [',', ';', '\t'].sort((a, b) => rows[0].split(b).length - rows[0].split(a).length)[0];
  const table = rows.map((r) => splitCsv(r, delim));
  if (/^(nama|name|peserta)$/i.test((table[0][0] || '').trim())) table.shift();
  return table.map((cells) => {
    const name = (cells[0] || '').trim();
    if (!name) return '';
    let gender = '', ketua = false;
    cells.slice(1).forEach((c) => {
      const v = c.trim().toLowerCase();
      if (['l', 'laki-laki', 'laki', 'pria', 'm'].includes(v)) gender = 'L';
      else if (['p', 'perempuan', 'wanita', 'f'].includes(v)) gender = 'P';
      else if (['ketua', 'leader'].includes(v)) ketua = true;
    });
    return [name, gender && `[${gender}]`, ketua && '*Ketua*'].filter(Boolean).join(' ');
  }).filter(Boolean);
}

function setImportError(msg) {
  const box = $('#import-error');
  box.hidden = !msg;
  box.innerHTML = msg ? `${icon('alert-circle')}${esc(msg)}` : '';
}

async function importFile(file) {
  setImportError('');
  const ext = file.name.split('.').pop().toLowerCase();
  if (!['txt', 'csv'].includes(ext)) return setImportError('Format file harus .txt atau .csv');
  if (file.size > MAX_FILE_BYTES) return setImportError('Ukuran file maksimal 1 MB');
  let lines;
  try {
    const raw = await readText(file);
    lines = ext === 'csv' ? csvToLines(raw) : raw.replace(/\s+$/, '').split(/\r?\n/);
  } catch { return setImportError('File tidak bisa dibaca. Coba file lain.'); }

  const readCount = lines.filter((l) => l.trim()).length;
  if (!readCount) return setImportError('File kosong, tidak ada nama yang terbaca');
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
  if (!state.file) return;
  for (const c of [`\n${state.file.block}`, `${state.file.block}\n`, state.file.block]) {
    if (state.text.includes(c)) { state.text = state.text.replace(c, ''); break; }
  }
  state.file = null;
  state.cleaned = false;
  state.report = null;
  $('#names-input').value = state.text;
  saveState();
  update();
}

function analyzeRules(people, gTotal) {
  const total = people.length, idx = new Map(people.map((p, i) => [p.name.toLowerCase(), i])), unit = unitWord();
  const resolved = state.rules.map((r) => ({
    ...r,
    ids: r.names.filter((n) => idx.has(n.toLowerCase())).map((n) => idx.get(n.toLowerCase())),
    missing: r.names.filter((n) => !idx.has(n.toLowerCase()))
  }));
  const errors = [], warnings = [];
  if (total >= 2) {
    resolved.filter((r) => r.missing.length).forEach((r) => warnings.push(`Aturan ${ruleLabel(r)} memakai nama yang tidak ada di daftar (${r.missing.join(', ')}). Nama itu dilewati.`));
  }
  if (total >= 2 && gTotal >= 1 && gTotal <= total) {
    const maxSize = Math.ceil(total / gTotal), parent = people.map((_, i) => i);
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    resolved.filter((r) => r.ids.length >= 2).forEach((r) => {
      if (r.type === 'apart' && r.ids.length > gTotal) errors.push(`Aturan Pisahkan (${r.names.join(', ')}) tidak bisa dipenuhi: ${r.ids.length} orang harus dipisah tetapi hanya ada ${gTotal} ${unit}.`);
      if (r.type === 'together') r.ids.slice(1).forEach((id) => { parent[find(id)] = find(r.ids[0]); });
    });
    const sizes = new Map();
    people.forEach((_, i) => sizes.set(find(i), (sizes.get(find(i)) || 0) + 1));
    [...sizes.values()].filter((s) => s > maxSize).forEach((s) => errors.push(`Aturan Satukan tidak bisa dipenuhi: ${s} orang harus bersama tetapi satu ${unit} maksimal ${maxSize} orang.`));
    resolved.filter((r) => r.type === 'apart' && r.ids.length >= 2).forEach((r) => {
      for (let a = 0; a < r.ids.length; a++) for (let b = a + 1; b < r.ids.length; b++) {
        if (find(r.ids[a]) === find(r.ids[b])) errors.push(`Aturan bentrok: ${people[r.ids[a]].name} dan ${people[r.ids[b]].name} harus dipisah, tetapi juga harus disatukan.`);
      }
    });
  }
  return { resolved, errors: [...new Set(errors)], warnings };
}

function getStatus() {
  const { people } = getParsed(), n = people.length, g = groupCount(n), analysis = analyzeRules(people, g);
  const warnings = [...analysis.warnings], leaders = people.filter((p) => p.ketua).length;
  if (state.options.requireLeader && n >= 2 && leaders < g) {
    warnings.push(`Hanya ada ${leaders} peserta bertanda *Ketua* untuk ${g} ${unitWord()}. Sebagian ${unitWord()} tidak punya ketua bertanda.`);
  }
  const base = { n, g, analysis, warnings };
  if (n < 2) return { ...base, kind: 'empty', ok: false, errors: [], hint: 'Tambahkan minimal 2 peserta untuk mulai' };
  const errors = [...(g > n ? [`Peserta lebih sedikit dari jumlah ${unitWord()}`] : []), ...analysis.errors];
  return errors.length
    ? { ...base, kind: 'error', ok: false, errors, hint: g > n ? errors[0] : 'Perbaiki aturan yang bentrok sebelum mengacak' }
    : { ...base, kind: 'ready', ok: true, errors: [], hint: `${n} peserta siap diacak` };
}

function buildGroups(people, gTotal, rules, opts) {
  const total = people.length, idx = new Map(people.map((p, i) => [p.name.toLowerCase(), i]));
  const idsOf = (r) => r.names.map((n) => idx.get(n.toLowerCase())).filter((i) => i !== undefined);
  const parent = people.map((_, i) => i), find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  rules.filter((r) => r.type === 'together').forEach((r) => { const ids = idsOf(r); ids.slice(1).forEach((id) => { parent[find(id)] = find(ids[0]); }); });

  const byRoot = new Map();
  people.forEach((_, i) => { const r = find(i); byRoot.set(r, [...(byRoot.get(r) || []), i]); });
  const count = (m, fn) => m.filter((i) => fn(people[i])).length;
  const units = [...byRoot.values()].map((members, id) => ({
    id, members, size: members.length, L: count(members, (p) => p.gender === 'L'), P: count(members, (p) => p.gender === 'P'), K: count(members, (p) => p.ketua)
  }));

  const unitOf = [], conflicts = units.map(() => new Set());
  units.forEach((u) => u.members.forEach((i) => { unitOf[i] = u.id; }));
  for (const r of rules.filter((r) => r.type === 'apart')) {
    const ids = idsOf(r);
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      const ua = unitOf[ids[a]], ub = unitOf[ids[b]];
      if (ua === ub) return null;
      conflicts[ua].add(ub); conflicts[ub].add(ua);
    }
  }

  const allIdx = people.map((_, i) => i);
  const totals = { L: count(allIdx, (p) => p.gender === 'L'), P: count(allIdx, (p) => p.gender === 'P'), K: count(allIdx, (p) => p.ketua) };
  const dev = (have, add, target) => add * (2 * (have - target) + add);
  const cost = (b, u) => {
    const s = b.size / total;
    return (opts.balance ? dev(b.L, u.L, totals.L * s) + dev(b.P, u.P, totals.P * s) : 0) + (opts.requireLeader ? 3 * dev(b.K, u.K, totals.K * s) : 0);
  };
  const penaltyOf = (bins) => bins.reduce((sum, b) => {
    const s = b.size / total;
    return sum + (opts.balance ? (b.L - totals.L * s) ** 2 + (b.P - totals.P * s) ** 2 : 0) + (opts.requireLeader ? 3 * (b.K - totals.K * s) ** 2 : 0);
  }, 0);

  const attempts = total <= 60 ? 160 : total <= 200 ? 60 : 24;
  let best = null;
  for (let a = 0; a < attempts; a++) {
    const bins = shuffled(computeSizes(total, gTotal)).map((size) => ({ size, count: 0, L: 0, P: 0, K: 0, units: [], blocked: new Set() }));
    const order = shuffled(units).sort((x, y) => y.size - x.size);
    let failed = false;
    for (const u of order) {
      let target = null, lowest = Infinity;
      for (const b of bins) {
        if (b.count + u.size > b.size || b.blocked.has(u.id)) continue;
        const score = cost(b, u) + (-Math.log(rand() || 1e-12) / (b.size - b.count)) * 0.01;
        if (score < lowest) { lowest = score; target = b; }
      }
      if (!target) { failed = true; break; }
      target.units.push(u); target.count += u.size; target.L += u.L; target.P += u.P; target.K += u.K;
      conflicts[u.id].forEach((id) => target.blocked.add(id));
    }
    if (failed) continue;
    const penalty = penaltyOf(bins);
    if (!best || penalty < best.penalty) best = { bins, penalty };
    if (best.penalty < 1e-9) break;
  }
  if (!best) return null;

  return best.bins.map((bin, i) => {
    const members = shuffled(bin.units.flatMap((u) => u.members)).map((idx) => ({ ...people[idx], isLeader: false }));
    if (opts.leader) {
      const pool = members.filter((m) => m.ketua);
      pick(pool.length ? pool : members).isLeader = true;
    } else members.forEach((m) => { m.isLeader = m.ketua; });
    members.sort((x, y) => Number(y.isLeader) - Number(x.isLeader));
    return { id: `g${i + 1}`, name: groupName(i), members };
  });
}

function computeViolations(groups) {
  const where = new Map(), found = [];
  groups.forEach((g) => g.members.forEach((m) => where.set(m.name.toLowerCase(), g)));
  state.rules.forEach((r) => {
    const present = r.names.filter((n) => where.has(n.toLowerCase()));
    if (present.length < 2) return;
    if (r.type === 'apart') {
      const buckets = new Map();
      present.forEach((n) => { const gid = where.get(n.toLowerCase()).id; buckets.set(gid, [...(buckets.get(gid) || []), n]); });
      buckets.forEach((names, gid) => { if (names.length > 1) found.push({ type: 'apart', names, gids: [gid], key: `apart:${r.id}:${gid}` }); });
    } else {
      const gids = [...new Set(present.map((n) => where.get(n.toLowerCase()).id))];
      if (gids.length > 1) found.push({ type: 'together', names: present, gids, key: `together:${r.id}` });
    }
  });
  return found;
}

function updateControls(status = getStatus()) {
  const has = Boolean(state.groups), busy = state.shuffling;
  $('#btn-reshuffle').disabled = !has || busy || !status.ok;
  $('#btn-copy').disabled = $('#btn-download').disabled = $('#btn-present').disabled = !has || busy;
  $('#btn-present-shuffle').disabled = busy || !status.ok;

  const total = has ? state.groups.reduce((s, g) => s + g.members.length, 0) : 0;
  const badgeEl = $('#board-badge');
  badgeEl.textContent = has ? `${state.groups.length} ${state.resultUnit} • ${total} peserta` : '0 kelompok • 0 peserta';
  badgeEl.classList.toggle('is-filled', has);

  const btn = $('#btn-shuffle'), hint = $('#shuffle-hint');
  btn.disabled = !status.ok || busy;
  btn.classList.toggle('is-busy', busy);
  $('span', btn).textContent = busy ? 'Mengacak...' : 'Acak Sekarang';
  hint.className = `shuffle-hint${busy ? '' : status.ok ? ' is-ok' : status.kind === 'error' ? ' is-error' : ''}`;
  hint.innerHTML = busy ? 'Sedang mengacak...' : `${status.ok ? icon('check') : ''}${esc(status.hint)}`;
}

function renderPeople() {
  const { people, duplicates } = getParsed(), total = people.length;
  const L = people.filter((p) => p.gender === 'L').length, P = people.filter((p) => p.gender === 'P').length, K = people.filter((p) => p.ketua).length;
  const pill = $('#count-pill');
  pill.textContent = [`${total} peserta`, L && `${L} L`, P && `${P} P`, K && `${K} calon ketua`].filter(Boolean).join(' • ');
  pill.classList.toggle('is-filled', total > 0);

  $('#chips-box').innerHTML = total
    ? people.slice(0, CHIP_LIMIT).map((p) => `<span class="chip${p.ketua ? ' is-leader' : ''}">${badge(p.gender)}${p.ketua ? `<span class="crown" title="Calon ketua">${icon('crown')}</span>` : ''}<span class="chip-name">${esc(p.name)}</span><button type="button" class="chip-x" data-line="${p.line}" aria-label="Hapus ${esc(p.name)}">${icon('x')}</button></span>`).join('')
      + (total > CHIP_LIMIT ? `<span class="chip chip-more">+${total - CHIP_LIMIT} lainnya</span>` : '')
    : '<p class="chips-empty">Belum ada peserta</p>';

  const note = $('#dup-note');
  note.hidden = duplicates === 0;
  note.textContent = duplicates ? `${duplicates} nama ganda terdeteksi dan dihitung sekali. Tekan Rapikan Daftar, atau beri nama berbeda jika memang orang yang berbeda.` : '';

  const cleanBtn = $('#btn-clean');
  cleanBtn.disabled = state.text.trim() === '' || state.cleaned;
  cleanBtn.innerHTML = `${icon(state.cleaned ? 'check' : 'wand')}Rapikan Daftar`;

  const fileChip = $('#file-chip');
  fileChip.hidden = !state.file;
  fileChip.innerHTML = state.file ? `${icon('file')}<div class="file-info"><strong>${esc(state.file.name)}</strong><small>${state.file.lines} baris terbaca</small></div><button type="button" class="icon-btn" data-file="remove" aria-label="Hapus file ${esc(state.file.name)}">${icon('x')}</button>` : '';
  renderReport();
}

function renderReport() {
  const box = $('#report'), r = state.report;
  box.hidden = !r;
  box.innerHTML = r ? `<span class="report-ico">${icon('check-circle')}</span><div class="report-main"><p class="report-text">${reportText(r.counts)}</p>${r.diff ? `<button type="button" class="link-btn" data-report="toggle" aria-expanded="${r.open}">${r.open ? 'Sembunyikan' : 'Lihat'} perubahan ${icon(r.open ? 'chevron-up' : 'chevron-down')}</button>` : ''}${r.diff && r.open ? diffHTML(r.diff) : ''}</div><button type="button" class="report-close" data-report="close" aria-label="Tutup laporan">${icon('x')}</button>` : '';
}

function renderSettings(status) {
  const o = state.options, unit = unitWord();
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === o.mode)));
  $$('[data-by]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.by === o.by));
    b.textContent = b.dataset.by === 'count' ? `Jumlah ${unit}` : `Anggota per ${unit}`;
  });
  const input = $('#step-input');
  input.value = o.by === 'count' ? o.count : o.size;
  input.setAttribute('aria-label', o.by === 'count' ? `Jumlah ${unit}` : `Anggota per ${unit}`);
  $$('input[name="theme"]').forEach((r) => { r.checked = r.value === o.theme; });
  $('#opt-leader').checked = o.leader; $('#opt-balance').checked = o.balance; $('#opt-require').checked = o.requireLeader;

  const overflow = status.n >= 2 && status.g > status.n, preview = $('#split-preview'), error = $('#split-error');
  preview.hidden = overflow; error.hidden = !overflow;
  error.innerHTML = overflow ? `${icon('alert-circle')}Peserta lebih sedikit dari jumlah ${unit}` : '';
  preview.textContent = status.n < 2 ? 'Tambahkan peserta untuk melihat pembagian' : overflow ? '' : splitSummary(status.n, status.g, unit, 'preview');
}

function renderRules(status) {
  $('#rules-wrap').hidden = state.rules.length === 0;
  $('#rules-list').innerHTML = status.analysis.resolved.map((r) => {
    const names = r.names.map((n) => `<span class="rule-name${r.missing.includes(n) ? ' is-missing' : ''}">${esc(n)}</span>`).join(', ');
    return `<li class="rule-item is-${r.type}">${icon(r.type === 'apart' ? 'arrows-apart' : 'arrows-together')}<p><b>${r.type === 'apart' ? 'Pisahkan' : 'Satukan'}:</b> ${names}</p><button type="button" class="icon-btn" data-rule-del="${esc(r.id)}" aria-label="Hapus aturan ${esc(ruleLabel(r))}">${icon('x')}</button></li>`;
  }).join('');
  const msgs = [...status.analysis.errors, ...status.warnings];
  $('#rule-warnings').innerHTML = msgs.length ? `<div class="warn-box" role="status">${icon('alert-triangle')}<ul>${msgs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : '';
}

function renderSummaries(status) {
  const o = state.options, unit = unitWord(), problem = status.analysis.errors.length || status.warnings.length;
  const texts = {
    peserta: `${status.n} peserta`,
    pengaturan: `${o.mode === 'piket' ? 'Jadwal Piket' : 'Bagi Kelompok'} - ${status.g > 0 ? `${status.g} ${unit}` : `${o.size} orang per ${unit}`} - tema ${THEMES[o.theme].label}`,
    aturan: state.rules.length ? `${state.rules.length} aturan${problem ? ' • perlu dicek' : ''}` : 'Belum ada aturan'
  };
  Object.entries(texts).forEach(([k, t]) => {
    const sum = $(`#sum-${k}`);
    sum.textContent = t;
    sum.hidden = $(`#acc-${k}`).classList.contains('is-open');
  });
}

function idleHTML(status) {
  const unit = unitWord(), hasPeople = status.n >= 2, isError = status.kind === 'error';
  const steps = [
    { title: 'Tempel atau impor nama', sub: hasPeople ? `${status.n} peserta ditambahkan` : '', cls: hasPeople ? 'is-done' : '' },
    { title: `Atur jumlah ${unit}`, sub: hasPeople ? `${status.g} ${unit}${state.groupsTouched ? '' : ' (default)'}` : '', cls: hasPeople ? (isError ? 'is-warn' : 'is-done') : '' },
    { title: 'Tekan Acak Sekarang', sub: status.kind === 'ready' ? 'Siap dijalankan' : '', cls: `is-last${status.kind === 'ready' ? ' is-next' : ''}` }
  ].map((it, i) => `${i ? `<span class="step-sep">${icon('chevron-right')}</span>` : ''}<div class="step ${it.cls}"><span class="step-num">${it.cls.includes('is-done') ? icon('check') : it.cls.includes('is-warn') ? icon('alert-triangle') : i + 1}</span><span class="step-text"><strong>${esc(it.title)}</strong>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span></div>`).join('');

  if (status.kind === 'ready') {
    const sizes = computeSizes(status.n, status.g).sort((a, b) => b - a);
    const cards = Array.from({ length: Math.min(status.g, 4) }, (_, i) => `<div class="preview-card" style="${colorVars(i)}"><div class="pc-head"><span class="gc-num">${i + 1}</span><strong>${esc(themeName(state.options.theme, i))}</strong><span class="count-pill">${sizes[i]} anggota</span></div>${'<i></i>'.repeat(Math.min(sizes[i], 5))}</div>`).join('');
    return `<div class="idle"><div class="preview-grid">${cards}</div>${status.g > 4 ? `<p class="preview-more">+${status.g - 4} ${unit} lainnya</p>` : ''}<h2>Siap diacak</h2><p class="idle-sub">${esc(splitSummary(status.n, status.g, unit, 'board'))}</p><div class="steps">${steps}</div></div>`;
  }
  const ill = `<div class="ill" aria-hidden="true">${[['tilt-l', 'user'], ['mid', 'users'], ['tilt-r', 'user']].map(([c, ic]) => `<div class="ill-card ${c}"><span class="ill-ico">${icon(ic)}</span><i></i><i></i></div>`).join('')}<span class="ill-dice${isError ? ' is-warn' : ''}">${icon(isError ? 'alert-triangle' : 'dice')}</span></div>`;
  return `<div class="idle">${ill}<h2>${isError ? 'Belum bisa diacak' : 'Belum ada hasil'}</h2>${isError ? `<div class="error-box" role="alert">${icon('alert-circle')}<ul>${status.errors.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : '<p class="idle-sub">Tambahkan peserta lalu tekan Acak Sekarang</p>'}<div class="steps">${steps}</div></div>`;
}

function resultHTML() {
  const violations = computeViolations(state.groups), swapping = Boolean(state.swapSource), banners = [];
  if (swapping) {
    const found = findMember(state.swapSource);
    banners.push(`<div class="banner banner-teal">${icon('swap')}<span>Pilih anggota lain untuk ditukar dengan <b>${esc(found ? found.member.name : '')}</b>.</span><button type="button" class="btn btn-teal" data-act="cancel-swap">Batal</button></div>`);
  }
  if (state.manual) banners.push(`<div class="banner banner-amber">${icon('info')}<span>Hasil diubah manual</span><button type="button" class="btn btn-outline" data-act="restore">${icon('undo')}Kembalikan hasil awal</button></div>`);

  const memberRow = (m) => `<li class="member${m.isLeader ? ' is-leader' : ''}${state.swapSource === m.id ? ' is-swap-source' : ''}" data-mid="${m.id}" draggable="${!state.shuffling && !state.presenting && !swapping}"${swapping ? ' tabindex="0" role="button"' : ''}><span class="grip">${icon('grip')}</span><span class="m-name" data-final="${esc(m.name)}">${esc(m.name)}</span>${badge(m.gender)}${m.isLeader ? `<span class="crown" title="Ketua">${icon('crown')}<span class="sr-only">Ketua</span></span>` : ''}<button type="button" class="m-menu" data-menu="${m.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Opsi untuk ${esc(m.name)}">${icon('more')}</button></li>`;

  const cards = state.groups.map((g, i) => {
    const L = g.members.filter((m) => m.gender === 'L').length, P = g.members.filter((m) => m.gender === 'P').length;
    const strips = violations.filter((v) => v.gids.includes(g.id)).map((v) => `<div class="warn-strip" role="status">${icon('alert-triangle')}<span>Melanggar aturan ${v.type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${esc(joinNames(v.names))}</span></div>`).join('');
    const foot = L + P ? `<footer class="gc-foot"><div class="comp-bar" role="img" aria-label="${L} laki-laki, ${P} perempuan">${L ? `<span class="l" style="flex:${L}"></span>` : ''}${P ? `<span class="p" style="flex:${P}"></span>` : ''}</div><small>${[L && `${L} L`, P && `${P} P`].filter(Boolean).join(' • ')}</small></footer>` : '';
    return `<article class="group-card" data-gid="${g.id}" style="${colorVars(i)}"><header class="gc-head"><span class="gc-num">${i + 1}</span><label class="gc-title"><span class="sr-only">Nama ${state.resultUnit} ${i + 1}</span><input class="gc-name" data-gid="${g.id}" value="${esc(g.name)}" maxlength="30" autocomplete="off">${icon('pencil')}</label><span class="count-pill">${g.members.length} anggota</span></header>${strips}<ul class="member-list" data-gid="${g.id}">${g.members.length ? g.members.map(memberRow).join('') : '<li class="member-empty">Tarik nama ke sini</li>'}</ul>${foot}</article>`;
  }).join('');

  return `${banners.join('')}<div class="groups-grid${swapping ? ' is-swapping' : ''}">${cards}</div>`;
}

function renderBoard(status = getStatus()) {
  $('#board-body').innerHTML = state.groups ? resultHTML() : idleHTML(status);
  updateControls(status);
}

function update() {
  const status = getStatus();
  renderPeople(); renderSettings(status); renderRules(status); renderSummaries(status);
  pickers.forEach((p) => p.refresh());
  state.groups ? updateControls(status) : renderBoard(status);
}

const announce = (msg) => { $('#sr-status').textContent = msg; };
let toastTimer;
function showToast(msg, tone = '') {
  const t = $('#toast');
  t.textContent = msg;
  t.className = `toast show${tone ? ` is-${tone}` : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4200);
}

const pickers = [];
function createPicker(root, onChange) {
  root.innerHTML = `<div class="picker-field"><span class="picker-chips"></span><input type="text" class="picker-input" role="combobox" aria-autocomplete="list" aria-expanded="false" autocomplete="off" placeholder="Cari nama peserta..." aria-label="Cari nama peserta"></div><ul class="picker-list" role="listbox" hidden></ul>`;
  const input = $('.picker-input', root), list = $('.picker-list', root), chips = $('.picker-chips', root);
  let options = [], active = -1;
  const picker = { selected: [], refresh: draw, clear: () => { picker.selected = []; input.value = ''; active = -1; draw(); } };
  const add = (name) => { picker.selected.push(name); input.value = ''; active = -1; draw(); input.focus(); };

  function draw() {
    chips.innerHTML = picker.selected.map((n, i) => `<span class="pchip">${esc(n)}<button type="button" data-remove="${i}" aria-label="Hapus ${esc(n)}">${icon('x')}</button></span>`).join('');
    const q = input.value.trim().toLowerCase(), taken = new Set(picker.selected.map((n) => n.toLowerCase())), people = getParsed().people;
    options = people.map((p) => p.name).filter((n) => !taken.has(n.toLowerCase()) && n.toLowerCase().includes(q)).slice(0, 8);
    const open = document.activeElement === input;
    list.hidden = !open;
    input.setAttribute('aria-expanded', String(open));
    list.innerHTML = options.length
      ? options.map((n, i) => `<li role="option" data-i="${i}" class="${i === active ? 'is-active' : ''}">${esc(n)}</li>`).join('')
      : `<li class="picker-empty">${people.length ? 'Tidak ada nama yang cocok' : 'Tambahkan peserta terlebih dahulu'}</li>`;
    onChange(picker);
  }

  input.addEventListener('input', () => { active = -1; draw(); });
  input.addEventListener('focus', draw);
  input.addEventListener('blur', () => setTimeout(draw, 120));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); active = options.length ? (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length : -1; draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); const c = active >= 0 ? options[active] : input.value.trim() ? options[0] : null; if (c) add(c); }
    else if (e.key === 'Backspace' && !input.value && picker.selected.length) { picker.selected.pop(); draw(); }
  });
  list.addEventListener('mousedown', (e) => { e.preventDefault(); const item = e.target.closest('[data-i]'); if (item) add(options[Number(item.dataset.i)]); });
  chips.addEventListener('click', (e) => { const btn = e.target.closest('[data-remove]'); if (btn) { picker.selected.splice(Number(btn.dataset.remove), 1); draw(); } });
  pickers.push(picker); draw();
  return picker;
}

function addRule(type, picker) {
  if (picker.selected.length < 2) return;
  const key = [...picker.selected].map((n) => n.toLowerCase()).sort().join('|');
  if (state.rules.some((r) => r.type === type && [...r.names].map((n) => n.toLowerCase()).sort().join('|') === key)) return showToast('Aturan yang sama sudah ada', 'warn');
  state.rules.push({ id: `r${Date.now().toString(36)}${state.rules.length}`, type, names: [...picker.selected] });
  picker.clear(); saveState(); update();
  showToast(`Aturan ${type === 'apart' ? 'Pisahkan' : 'Satukan'} ditambahkan`);
}

let menuEl = null, menuAnchor = null;
function closeMenu(restore = false) {
  if (!menuEl) return;
  menuEl.remove(); menuEl = null;
  if (menuAnchor) { menuAnchor.setAttribute('aria-expanded', 'false'); if (restore && menuAnchor.isConnected) menuAnchor.focus(); }
  menuAnchor = null;
}

function openMenu(anchor, items, title) {
  closeMenu();
  const menu = Object.assign(document.createElement('div'), { className: 'menu' });
  menu.setAttribute('role', 'menu');
  document.body.append(menu);
  menuEl = menu; menuAnchor = anchor;
  anchor.setAttribute('aria-expanded', 'true');

  const show = (list, head) => {
    menu.innerHTML = (head ? `<p class="menu-title">${esc(head)}</p>` : '') + list.map((it) => `<button type="button" role="menuitem">${it.icon ? icon(it.icon) : ''}<span>${esc(it.label)}</span></button>`).join('');
    $$('button', menu).forEach((b, i) => b.addEventListener('click', () => { const next = list[i].run(); next ? show(next.items, next.title) : closeMenu(); }));
    const a = anchor.getBoundingClientRect(), m = menu.getBoundingClientRect(), below = a.bottom + 6;
    menu.style.left = `${clamp(a.right - m.width, 8, Math.max(8, innerWidth - m.width - 8))}px`;
    menu.style.top = `${below + m.height > innerHeight - 8 ? Math.max(8, a.top - m.height - 6) : below}px`;
    $('button', menu)?.focus();
  };
  show(items, title);
}
const toggleMenu = (anchor, items, title) => (menuEl && menuAnchor === anchor ? closeMenu(true) : openMenu(anchor, items, title));

function findMember(id) {
  for (const group of state.groups) {
    const index = group.members.findIndex((m) => m.id === id);
    if (index >= 0) return { group, index, member: group.members[index] };
  }
  return null;
}

function applyEdit(mutator, msg) {
  const before = new Set(computeViolations(state.groups).map((v) => v.key));
  mutator();
  if (state.leaderAuto) {
    state.groups.forEach((g) => {
      const leaders = g.members.filter((m) => m.isLeader);
      leaders.slice(1).forEach((m) => { m.isLeader = false; });
      if (!leaders.length && g.members.length) { const pool = g.members.filter((m) => m.ketua); pick(pool.length ? pool : g.members).isLeader = true; }
    });
  }
  state.manual = true; state.swapSource = null;
  renderBoard();
  const fresh = computeViolations(state.groups).filter((v) => !before.has(v.key));
  fresh.length ? showToast(`Perpindahan ini melanggar aturan ${fresh[0].type === 'apart' ? 'Pisahkan' : 'Satukan'}: ${joinNames(fresh[0].names)}`, 'warn') : announce(msg);
}

function moveMember(id, groupId, index) {
  const found = findMember(id), target = state.groups.find((g) => g.id === groupId);
  if (!found || !target || (found.group === target && (index === found.index || index === found.index + 1))) return;
  applyEdit(() => {
    const [m] = found.group.members.splice(found.index, 1);
    target.members.splice(clamp(found.group === target && found.index < index ? index - 1 : index, 0, target.members.length), 0, m);
  }, `${found.member.name} dipindah ke ${target.name}`);
}

function swapMembers(idA, idB) {
  const a = findMember(idA), b = findMember(idB);
  if (a && b) applyEdit(() => { [a.group.members[a.index], b.group.members[b.index]] = [b.member, a.member]; }, `${a.member.name} ditukar dengan ${b.member.name}`);
}

const startSwap = (id) => { state.swapSource = id; renderBoard(); $('.is-swap-source')?.focus(); announce('Pilih anggota lain untuk ditukar'); };
const cancelSwap = () => { state.swapSource = null; renderBoard(); };
const handleSwapClick = (id) => { if (state.swapSource) id === state.swapSource ? cancelSwap() : swapMembers(state.swapSource, id); };

function restoreInitial() {
  const names = new Map(state.groups.map((g) => [g.id, g.name]));
  state.groups = clone(state.initial);
  state.groups.forEach((g) => { g.name = names.get(g.id) || g.name; });
  state.manual = false; state.swapSource = null;
  renderBoard(); showToast('Hasil awal dikembalikan');
}

function renameGroup(input) {
  const idx = state.groups.findIndex((g) => g.id === input.dataset.gid);
  if (idx < 0) return;
  const val = input.value.replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!val) return void (input.value = state.groups[idx].name);
  state.groups[idx].name = state.customNames[idx] = input.value = val;
  announce(`Nama ${state.resultUnit} diubah menjadi ${val}`);
}

function openMemberMenu(btn) {
  const id = btn.dataset.menu, found = findMember(id);
  if (!found) return;
  const items = state.groups.length > 1 ? [{
    icon: 'users', label: 'Pindah ke kelompok...',
    run: () => ({ title: `Pindahkan ${found.member.name} ke`, items: state.groups.filter((g) => g !== found.group).map((g) => ({ label: `${g.name} (${g.members.length})`, run: () => moveMember(id, g.id, g.members.length) })) })
  }] : [];
  toggleMenu(btn, [...items, { icon: 'swap', label: 'Tukar dengan...', run: () => startSwap(id) }], found.member.name);
}

function setupDragDrop(board) {
  let dragId = null;
  const clearMarks = () => $$('.drop-target, .drop-before, .drop-end', board).forEach((el) => el.classList.remove('drop-target', 'drop-before', 'drop-end'));
  board.addEventListener('dragstart', (e) => {
    const row = e.target.closest('.member');
    if (!row || state.shuffling || state.presenting || state.swapSource) return e.preventDefault();
    dragId = row.dataset.mid; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId);
    requestAnimationFrame(() => row.classList.add('dragging'));
  });
  board.addEventListener('dragover', (e) => {
    const card = dragId && e.target.closest('.group-card');
    if (!card) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move'; clearMarks(); card.classList.add('drop-target');
    const before = $$('.member:not(.dragging)', card).find((r) => { const b = r.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
    before ? before.classList.add('drop-before') : $('.member-list', card).classList.add('drop-end');
  });
  board.addEventListener('dragleave', (e) => { if (!e.relatedTarget || !board.contains(e.relatedTarget)) clearMarks(); });
  board.addEventListener('drop', (e) => {
    const card = dragId && e.target.closest('.group-card');
    if (!card) return;
    e.preventDefault();
    const g = state.groups.find((x) => x.id === card.dataset.gid), marker = $('.drop-before', card), id = dragId;
    dragId = null; clearMarks();
    moveMember(id, g.id, marker ? g.members.findIndex((m) => m.id === marker.dataset.mid) : g.members.length);
  });
  document.addEventListener('dragend', () => { dragId = null; clearMarks(); $$('.dragging', board).forEach((r) => r.classList.remove('dragging')); });
}

const sound = {
  ctx: null,
  ensure() {
    if (!state.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx && Ctx) this.ctx = new Ctx();
      if (this.ctx?.state === 'suspended') this.ctx.resume();
    } catch { this.ctx = null; }
  },
  beep(freq, dur, type, vol, slide) {
    if (!state.sound || !this.ctx) return;
    const t = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    gain.gain.setValueAtTime(vol, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
  },
  tick() { this.beep(820 + rand() * 140, 0.035, 'square', 0.025); },
  lock() { this.beep(520, 0.16, 'sine', 0.07, 780); }
};

function playShuffle() {
  const board = $('#board-body'), cards = $$('.group-card', board);
  if (prefersReducedMotion()) { board.classList.add('fade-in'); return wait(400).then(() => board.classList.remove('fade-in')); }
  const names = state.groups.flatMap((g) => g.members.map((m) => m.name)), total = 1800, firstLock = 700;
  cards.forEach((c, i) => { c.classList.add('is-spinning'); c.dataset.lockAt = String(firstLock + ((total - firstLock) * (i + 1)) / cards.length); });
  return new Promise((resolve) => {
    const start = performance.now(), timer = setInterval(() => {
      const elapsed = performance.now() - start;
      let spinning = 0;
      cards.forEach((c) => {
        if (c.classList.contains('is-locked')) return;
        if (elapsed >= Number(c.dataset.lockAt)) {
          c.classList.remove('is-spinning'); c.classList.add('is-locked');
          $$('.m-name', c).forEach((el) => { el.textContent = el.dataset.final; });
          return sound.lock();
        }
        spinning++; $$('.m-name', c).forEach((el) => { el.textContent = pick(names); });
      });
      if (spinning) sound.tick();
      if (elapsed >= total + 80) { clearInterval(timer); cards.forEach((c) => c.classList.remove('is-locked')); resolve(); }
    }, 85);
  });
}

async function runShuffle() {
  if (state.shuffling) return;
  const status = getStatus();
  if (!status.ok) return showToast(status.hint, 'error');
  sound.ensure(); closeMenu();
  const groups = buildGroups(getParsed().people, status.g, state.rules, state.options);
  if (!groups) return showToast('Pengacakan tidak bisa memenuhi semua aturan. Kurangi aturan atau ubah jumlah kelompok.', 'error');
  Object.assign(state, { groups, initial: clone(groups), manual: false, swapSource: null, leaderAuto: state.options.leader, resultUnit: unitWord(), shuffling: true });
  setTab('hasil'); renderBoard(status);
  await playShuffle();
  state.shuffling = false; renderBoard(status);
  announce(`Pengacakan selesai: ${groups.length} ${state.resultUnit}, ${status.n} peserta`);
}

async function copyResult() {
  if (!state.groups) return;
  const text = state.groups.map((g) => `${g.name} (${g.members.length} anggota)\n${g.members.map((m, i) => `${i + 1}. ${m.name}${m.isLeader ? ' (Ketua)' : ''}`).join('\n')}`).join('\n\n');
  try { await navigator.clipboard.writeText(text); showToast('Hasil disalin ke clipboard'); }
  catch {
    const area = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' });
    document.body.append(area); area.select();
    const ok = document.execCommand?.('copy'); area.remove();
    showToast(ok ? 'Hasil disalin ke clipboard' : 'Gagal menyalin. Salin manual dari layar.', ok ? '' : 'error');
  }
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob), link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv() {
  const cell = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['Kelompok', 'Nama', 'Ketua', 'Gender'], ...state.groups.flatMap((g) => g.members.map((m) => [g.name, m.name, m.isLeader ? 'Ya' : '', m.gender || '']))];
  saveBlob(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), `team-randomizer-${fileStamp()}.csv`);
  showToast('File CSV diunduh');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function fitCanvasText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let end = text.length;
  while (end > 1 && ctx.measureText(`${text.slice(0, end)}…`).width > maxW) end--;
  return `${text.slice(0, end).trimEnd()}…`;
}

function downloadImage() {
  const groups = state.groups, cols = Math.min(3, groups.length), cardW = 340, gap = 20, pad = 28, headH = 62, rowH = 34, titleH = 84, scale = 2;
  const rows = Array.from({ length: Math.ceil(groups.length / cols) }, (_, i) => groups.slice(i * cols, (i + 1) * cols));
  const heights = rows.map((r) => headH + Math.max(1, ...r.map((g) => g.members.length)) * rowH + 18);
  const width = pad * 2 + cols * cardW + (cols - 1) * gap, height = titleH + heights.reduce((s, h) => s + h, 0) + (rows.length - 1) * gap + pad;

  const canvas = Object.assign(document.createElement('canvas'), { width: width * scale, height: height * scale });
  const ctx = canvas.getContext('2d'), font = (w, s) => `${w} ${s}px Manrope, "Segoe UI", system-ui, sans-serif`;
  ctx.scale(scale, scale); ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f7f6'; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#16222a'; ctx.font = font(800, 24); ctx.fillText('Hasil Pembagian - Team Randomizer', pad, 38);
  ctx.fillStyle = '#55656e'; ctx.font = font(500, 14);
  const people = groups.reduce((s, g) => s + g.members.length, 0), date = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.fillText(`${groups.length} ${state.resultUnit} • ${people} peserta • ${date}`, pad, 64);

  let y = titleH;
  rows.forEach((row, r) => {
    row.forEach((g, c) => {
      const x = pad + c * (cardW + gap), [color] = GROUP_COLORS[groups.indexOf(g) % GROUP_COLORS.length];
      roundRect(ctx, x, y, cardW, heights[r], 16);
      ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#dce4e2'; ctx.lineWidth = 1; ctx.stroke();
      ctx.save(); roundRect(ctx, x, y, cardW, heights[r], 16); ctx.clip(); ctx.fillStyle = color; ctx.fillRect(x, y, cardW, 5); ctx.restore();

      ctx.textAlign = 'left'; ctx.fillStyle = '#16222a'; ctx.font = font(800, 17); ctx.fillText(fitCanvasText(ctx, g.name, cardW - 130), x + 18, y + 32);
      ctx.textAlign = 'right'; ctx.fillStyle = '#55656e'; ctx.font = font(600, 12); ctx.fillText(`${g.members.length} anggota`, x + cardW - 18, y + 32);

      g.members.forEach((m, k) => {
        const cy = y + headH + k * rowH + rowH / 2 - 4;
        roundRect(ctx, x + 12, cy - 14, cardW - 24, 28, 8);
        ctx.fillStyle = m.isLeader ? '#fff6d6' : '#f4f8f7'; ctx.fill();
        ctx.textAlign = 'left'; ctx.fillStyle = '#16222a'; ctx.font = font(600, 14); ctx.fillText(fitCanvasText(ctx, m.name, cardW - 120), x + 24, cy);
        ctx.textAlign = 'right';
        if (m.isLeader) {
          ctx.fillStyle = '#ffc857'; roundRect(ctx, x + cardW - 80, cy - 10, 56, 20, 10); ctx.fill();
          ctx.fillStyle = '#5a3b00'; ctx.font = font(800, 11); ctx.textAlign = 'center'; ctx.fillText('Ketua', x + cardW - 52, cy + 0.5);
        } else if (m.gender) {
          ctx.fillStyle = m.gender === 'L' ? '#3454c7' : '#c72868'; ctx.font = font(800, 12); ctx.fillText(m.gender, x + cardW - 24, cy);
        }
      });
    });
    y += heights[r] + gap;
  });

  canvas.toBlob((blob) => (blob ? (saveBlob(blob, `team-randomizer-${fileStamp()}.png`), showToast('Gambar diunduh')) : showToast('Gagal membuat gambar', 'error')), 'image/png');
}

function enterPresentation() {
  if (!state.groups || state.shuffling) return;
  closeMenu(); state.presenting = true; state.swapSource = null;
  document.body.classList.add('presenting'); renderBoard();
  document.documentElement.requestFullscreen?.().catch(() => {});
  $('#btn-present-exit').focus();
}

function exitPresentation() {
  if (!state.presenting) return;
  state.presenting = false; document.body.classList.remove('presenting');
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  renderBoard(); $('#btn-present').focus();
}

const setTab = (tab) => { $('.workspace').dataset.tab = tab; $$('.tabbar button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab))); };
const setSound = (on) => {
  state.sound = on; const b = $('#btn-sound'), lbl = on ? 'Suara hidup' : 'Suara mati';
  b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', lbl); b.title = lbl; b.innerHTML = icon(on ? 'volume' : 'volume-off');
  saveState();
};

function setMode(mode) {
  const o = state.options;
  if (o.mode === mode) return;
  o.mode = mode;
  if (mode === 'piket') { if (o.theme === 'angka') o.theme = 'hari'; if (!state.groupsTouched && o.by === 'count') o.count = 5; }
  else { if (o.theme === 'hari') o.theme = 'angka'; if (!state.groupsTouched && o.by === 'count') o.count = 4; }
  state.customNames = {}; saveState(); update();
}

const changeAmount = (next) => { const o = state.options; o.by === 'count' ? (o.count = clamp(next, 2, MAX_GROUPS)) : (o.size = clamp(next, 2, MAX_SIZE)); state.groupsTouched = true; saveState(); update(); };

function init() {
  loadState(); $('#names-input').value = state.text; setSound(state.sound);
  const apartPicker = createPicker($('#picker-apart'), (p) => { $('#add-apart').disabled = p.selected.length < 2; });
  const togetherPicker = createPicker($('#picker-together'), (p) => { $('#add-together').disabled = p.selected.length < 2; });

  $('#names-input').addEventListener('input', (e) => { state.text = e.target.value; state.cleaned = false; state.report = null; saveState(); update(); });
  $('#btn-import').addEventListener('click', () => $('#file-input').click());
  $('#file-input').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });

  const zone = $('#dropzone');
  ['dragenter', 'dragover'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((t) => zone.addEventListener(t, (e) => { e.preventDefault(); zone.classList.remove('is-over'); }));
  zone.addEventListener('drop', (e) => { const f = e.dataTransfer?.files[0]; if (f) importFile(f); });
  const hasFiles = (e) => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  ['dragover', 'drop'].forEach((t) => window.addEventListener(t, (e) => { if (hasFiles(e)) e.preventDefault(); }));

  $('#file-chip').addEventListener('click', (e) => { if (e.target.closest('[data-file="remove"]')) removeImportedFile(); });
  $('#btn-clean').addEventListener('click', () => { const r = cleanText(state.text); state.text = $('#names-input').value = r.text; state.cleaned = true; state.report = { counts: r.counts, diff: r.diff, open: Boolean(r.diff) }; saveState(); update(); });
  $('#report').addEventListener('click', (e) => { const a = e.target.closest('[data-report]'); if (a) { a.dataset.report === 'close' ? (state.report = null) : (state.report.open = !state.report.open); renderReport(); } });
  $('#chips-box').addEventListener('click', (e) => { const b = e.target.closest('.chip-x'); if (b) { const l = state.text.split(/\r?\n/); l.splice(Number(b.dataset.line), 1); state.text = $('#names-input').value = l.join('\n'); state.cleaned = false; state.report = null; saveState(); update(); } });

  $$('.acc-toggle').forEach((b) => b.addEventListener('click', () => {
    const sec = b.closest('.acc'), open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); sec.classList.toggle('is-open', open); $('.acc-body', sec).hidden = !open; renderSummaries(getStatus());
  }));

  $$('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $$('[data-by]').forEach((b) => b.addEventListener('click', () => { state.options.by = b.dataset.by; saveState(); update(); }));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => changeAmount((state.options.by === 'count' ? state.options.count : state.options.size) + Number(b.dataset.step))));
  $('#step-input').addEventListener('change', (e) => { const v = parseInt(e.target.value, 10), o = state.options; Number.isNaN(v) ? (e.target.value = o.by === 'count' ? o.count : o.size) : changeAmount(v); });
  $$('input[name="theme"]').forEach((r) => r.addEventListener('change', () => { state.options.theme = r.value; state.customNames = {}; saveState(); update(); }));
  [['#opt-leader', 'leader'], ['#opt-balance', 'balance'], ['#opt-require', 'requireLeader']].forEach(([s, k]) => $(s).addEventListener('change', (e) => { state.options[k] = e.target.checked; saveState(); update(); }));

  $('#add-apart').addEventListener('click', () => addRule('apart', apartPicker));
  $('#add-together').addEventListener('click', () => addRule('together', togetherPicker));
  $('#rules-list').addEventListener('click', (e) => { const b = e.target.closest('[data-rule-del]'); if (b) { state.rules = state.rules.filter((r) => r.id !== b.dataset.ruleDel); saveState(); update(); } });

  ['#btn-shuffle', '#btn-reshuffle', '#btn-present-shuffle'].forEach((s) => $(s).addEventListener('click', runShuffle));
  $('#btn-copy').addEventListener('click', copyResult);
  $('#btn-download').addEventListener('click', (e) => toggleMenu(e.currentTarget, [{ icon: 'file', label: 'Unduh CSV (.csv)', run: downloadCsv }, { icon: 'image', label: 'Unduh Gambar (.png)', run: downloadImage }]));
  $('#btn-present').addEventListener('click', enterPresentation);
  $('#btn-present-exit').addEventListener('click', exitPresentation);
  $('#btn-sound').addEventListener('click', () => { setSound(!state.sound); if (state.sound) { sound.ensure(); sound.tick(); } });
  $$('.tabbar button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));

  const board = $('#board-body');
  board.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]'), menuBtn = e.target.closest('[data-menu]'), row = e.target.closest('.member');
    if (act) return act.dataset.act === 'restore' ? restoreInitial() : cancelSwap();
    if (menuBtn) return openMemberMenu(menuBtn);
    if (row && state.swapSource) handleSwapClick(row.dataset.mid);
  });
  board.addEventListener('keydown', (e) => {
    if (e.target.matches('.gc-name') && e.key === 'Enter') return e.target.blur();
    if ((e.key === 'Enter' || e.key === ' ') && state.swapSource && e.target.matches('.member')) { e.preventDefault(); handleSwapClick(e.target.dataset.mid); }
  });
  board.addEventListener('change', (e) => { if (e.target.matches('.gc-name')) renameGroup(e.target); });
  setupDragDrop(board);

  document.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest('[aria-haspopup="menu"]')) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menuEl ? closeMenu(true) : state.swapSource ? cancelSwap() : state.presenting && exitPresentation(); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && state.presenting) exitPresentation(); });
  window.addEventListener('resize', () => closeMenu());
  update();
}

init();