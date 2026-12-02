# Team Randomizer - Pembagi Kelompok dan Jadwal Piket Acak

**Team Randomizer** adalah aplikasi web untuk membagi daftar nama menjadi kelompok atau jadwal piket secara acak dan adil, hanya dengan sekali klik. Aplikasi ini cocok untuk guru, dosen, panitia acara, ketua tim, atau siapa saja yang sering membagi orang ke dalam kelompok.

Aplikasi dibuat dengan **HTML, CSS, dan JavaScript murni** tanpa framework dan tanpa library tambahan. Seluruh proses berjalan di browser, jadi daftar nama tidak dikirim ke server mana pun.

---

## Tampilan Aplikasi

### Halaman Utama

<img width="1366" height="644" alt="gambar" src="https://github.com/user-attachments/assets/eaa9ee36-90d6-4561-adb6-b43946d9be43" />

### Mengisi Daftar Peserta
<img width="349" height="287" alt="gambar" src="https://github.com/user-attachments/assets/47e3624a-5623-4732-b1f9-dfa27e6b79c4" />

### Siap Diacak
<img width="1366" height="592" alt="gambar" src="https://github.com/user-attachments/assets/6da4fb75-1e7e-4f83-be35-92a7da202041" />

### Hasil Pembagian Kelompok
<img width="989" height="588" alt="gambar" src="https://github.com/user-attachments/assets/c5f3bdb6-0387-4a4e-a059-03522632b44a" />

### Aturan Pisahkan dan Satukan
<p align="center">
  <img height="250" alt="gambar" src="https://github.com/user-attachments/assets/25eb4542-2c63-497e-b24d-d73547e718a9" />
  <img height="250" alt="gambar" src="https://github.com/user-attachments/assets/0b0fae59-6c6d-4a75-83a0-7287b044d432" />
  <img height="250" alt="gambar" src="https://github.com/user-attachments/assets/71378122-3777-4eb2-80db-223eebd4e6c7" />
</p>
<p align="center">
  <img width="319" alt="gambar" src="https://github.com/user-attachments/assets/fe000826-5b37-4a84-8a79-925d82fc4085" />
</p>

### Jadwal Piket
<p align="center">
  <img height="240" alt="gambar" src="https://github.com/user-attachments/assets/8f98abf4-186d-42a8-adce-15b27c08670f" />
  <img height="280" alt="gambar" src="https://github.com/user-attachments/assets/2b488be9-3e08-4f4b-93d1-bcdc5a61762d" />
</p>
<p align="center">
  <img width="974" height="580" alt="gambar" src="https://github.com/user-attachments/assets/6e9f9b07-60ca-43f4-918b-85a5751cbfb0" />
</p>

### Mode Presentasi
<img width="1366" height="768" alt="gambar" src="https://github.com/user-attachments/assets/05c5bdbc-ceee-4d1e-8fd2-e43963c7e8b2" />

### Tampilan di Ponsel
<p align="center">
  <img height="600" alt="gambar" src="https://github.com/user-attachments/assets/54ef0024-6fbf-4ed6-a738-b7a979a7ec59" />
  <img height="600" alt="gambar" src="https://github.com/user-attachments/assets/55fdf6e5-1838-432b-927d-9fcab3fecf12" />
</p>

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Cara Menggunakan Aplikasi](#cara-menggunakan-aplikasi)
3. [Format Penulisan Daftar Peserta](#format-penulisan-daftar-peserta)
4. [Penjelasan Lengkap Fitur](#penjelasan-lengkap-fitur)
5. [Teknologi yang Digunakan](#teknologi-yang-digunakan)
6. [Cara Kerja Pengacakan](#cara-kerja-pengacakan)
7. [Penyimpanan Data dan Privasi](#penyimpanan-data-dan-privasi)
8. [Aksesibilitas](#aksesibilitas)
9. [Struktur Proyek](#struktur-proyek)
10. [Cara Menjalankan](#cara-menjalankan)
11. [Batasan Aplikasi](#batasan-aplikasi)
12. [Ide Pengembangan](#ide-pengembangan)

---

## Fitur Utama

| Fitur | Keterangan |
|---|---|
| Dua mode pembagian | **Bagi Kelompok** untuk tugas atau acara, dan **Jadwal Piket** untuk membagi orang ke hari-hari piket. |
| Dua cara membagi | Berdasarkan **jumlah kelompok** atau berdasarkan **jumlah anggota per kelompok**. |
| Input fleksibel | Tempel daftar nama, atau impor dari file `.txt` dan `.csv` (termasuk seret dan lepas file). |
| Penanda peserta | Tandai jenis kelamin `[L]` atau `[P]` dan calon ketua `*Ketua*` langsung di samping nama. |
| Rapikan Daftar | Menghapus baris kosong, nomor urut, spasi berlebih, dan nama ganda, lengkap dengan perbandingan sebelum dan sesudah. |
| Seimbangkan L dan P | Jumlah laki-laki dan perempuan dibagi merata di setiap kelompok. |
| Ketua otomatis | Satu orang di setiap kelompok ditunjuk sebagai ketua dan diberi ikon mahkota. |
| Aturan Pisahkan dan Satukan | Tentukan siapa yang tidak boleh sekelompok dan siapa yang harus sekelompok. |
| Tema nama kelompok | Angka, Warna, Hewan, Planet, atau Hari. |
| Animasi pengacakan | Efek "slot machine" dengan suara yang bisa dimatikan. |
| Edit hasil manual | Seret anggota antar kelompok, pindahkan lewat menu, atau tukar dua anggota. |
| Ubah nama kelompok | Nama setiap kelompok bisa diketik ulang langsung di kartu hasil. |
| Salin dan unduh | Salin hasil sebagai teks, unduh sebagai CSV, atau unduh sebagai gambar PNG. |
| Mode Presentasi | Menampilkan hasil layar penuh untuk diproyeksikan di depan kelas atau rapat. |
| Data tersimpan otomatis | Daftar nama, pengaturan, dan aturan tetap ada setelah halaman ditutup. |
| Responsif | Dua panel berdampingan di layar lebar, dan tab **Atur** / **Hasil** di layar sempit. |

---

## Cara Menggunakan Aplikasi

### Langkah dasar (membagi kelompok)

1. **Masukkan nama peserta.** Pada bagian **1. Peserta**, tempel daftar nama (satu nama per baris) ke kolom yang tersedia, atau impor dari file.
2. **Atur pembagian.** Buka bagian **2. Pengaturan Kelompok**, lalu pilih mode, cara membagi, jumlah, dan tema nama kelompok.
3. **Atur aturan (opsional).** Buka bagian **3. Aturan Pengacakan** untuk mengaktifkan ketua otomatis, keseimbangan L dan P, serta aturan Pisahkan atau Satukan.
4. **Tekan Acak Sekarang.** Setelah animasi selesai, hasil pembagian muncul di panel kanan (atau tab **Hasil** di layar sempit).
5. **Gunakan hasilnya.** Ubah manual bila perlu, lalu salin, unduh, atau tampilkan lewat Mode Presentasi.

Tombol **Acak Sekarang** aktif setelah ada minimal 2 peserta dan semua pengaturan valid. Teks di bawah tombol menunjukkan status atau alasan jika belum bisa diacak.

### Membuat jadwal piket

1. Di **2. Pengaturan Kelompok**, pilih mode **Jadwal Piket**.
2. Tema otomatis berpindah ke **Hari** dan jumlah awal menjadi 5 (Senin sampai Jumat). Kamu bebas mengubahnya.
3. Tekan **Acak Sekarang**. Setiap "kartu" mewakili satu hari, berisi petugas piket hari itu.

### Mengimpor daftar dari file

1. Pada bagian **Peserta**, klik **Impor dari File (.txt / .csv)**, atau seret file ke area tersebut.
2. Isi file akan ditambahkan di bawah nama yang sudah ada. Nama file dan jumlah baris yang terbaca tampil sebagai kartu kecil.
3. Klik tanda **x** pada kartu file untuk membatalkan impor dan menghapus baris yang tadi ditambahkan.

### Mengedit hasil secara manual

- **Seret dan lepas:** tarik nama anggota ke kelompok lain. Garis penanda menunjukkan posisi jatuhnya.
- **Menu titik tiga (⋮) di samping nama:**
  - **Pindah ke kelompok...** memindahkan anggota ke kelompok yang dipilih.
  - **Tukar dengan...** lalu klik anggota lain untuk saling menukar posisi.
- **Ubah nama kelompok:** klik nama di bagian atas kartu, ketik nama baru (maksimal 30 karakter), lalu tekan Enter.
- **Kembalikan hasil awal:** setelah diedit, muncul banner kuning dengan tombol untuk kembali ke hasil acak yang asli. Nama kelompok yang sudah kamu ubah tetap dipertahankan.

---

## Format Penulisan Daftar Peserta

Tulis satu nama per baris. Tambahkan penanda di sebelah nama bila diperlukan.

```text
Budi [L]
Siti [P]
Andi [L] *Ketua*
Dewi *Ketua*
Rudi
```

| Penanda | Arti |
|---|---|
| `[L]` | Laki-laki |
| `[P]` | Perempuan |
| `*Ketua*` | Calon ketua. Hanya peserta bertanda ini yang akan dipilih sebagai ketua (jika ada di kelompoknya). |

Beberapa hal yang dilakukan aplikasi saat membaca daftar:

- Nomor urut di depan nama (misalnya `1.`, `2)`, `3 -`) dan tanda daftar (`-`, `•`) dihapus otomatis.
- Penanda `[L]`, `[P]` tidak peka huruf besar-kecil, begitu juga `*ketua*`.
- Nama ganda (tanpa memperhatikan huruf besar-kecil) hanya dihitung satu kali, dan muncul pemberitahuan di bawah daftar.
- Baris kosong diabaikan.

### Format file CSV

- Kolom pertama berisi **nama**.
- Kolom berikutnya (opsional) dapat berisi jenis kelamin atau penanda ketua.
- Pemisah kolom (koma, titik koma, atau tab) dikenali otomatis.
- Baris judul seperti `Nama`, `Name`, atau `Peserta` dilewati otomatis.

Nilai yang dikenali di kolom tambahan:

| Arti | Nilai yang dikenali |
|---|---|
| Laki-laki | `L`, `laki-laki`, `laki`, `pria`, `M` |
| Perempuan | `P`, `perempuan`, `wanita`, `F` |
| Calon ketua | `ketua`, `leader` |

Contoh isi file `.csv`:

```csv
Nama;Gender;Peran
Budi;L;
Siti;P;ketua
Andi;L;
```

---

## Penjelasan Lengkap Fitur

### 1. Peserta

- **Kolom daftar peserta:** tempat menempel atau mengetik nama. Setiap perubahan langsung dihitung ulang dan disimpan.
- **Chip peserta:** setiap nama tampil sebagai chip lengkap dengan badge L atau P dan ikon mahkota untuk calon ketua. Klik **x** pada chip untuk menghapus nama itu dari daftar. Jika peserta lebih dari 300, chip yang tampil dibatasi dan sisanya ditulis sebagai "+N lainnya" (semua tetap ikut diacak).
- **Penghitung peserta:** menampilkan total peserta, jumlah L, jumlah P, dan jumlah calon ketua.
- **Rapikan Daftar:** merapikan teks dalam sekali klik. Aplikasi menampilkan laporan berisi jumlah baris kosong, nomor urut, spasi, dan nama ganda yang dibersihkan. Tombol **Lihat perubahan** memperlihatkan perbandingan **Sebelum** dan **Sesudah** untuk beberapa baris pertama yang berubah.
- **Impor file:** mendukung `.txt` dan `.csv` dengan ukuran maksimal 1 MB. Jika format salah, file terlalu besar, kosong, atau tidak terbaca, muncul pesan kesalahan yang jelas.

### 2. Pengaturan Kelompok

- **Mode:**
  - **Bagi Kelompok:** hasil berupa kelompok (Kelompok 1, 2, 3, dan seterusnya).
  - **Jadwal Piket:** hasil berupa hari-hari piket. Istilah di seluruh aplikasi ikut berubah dari "kelompok" menjadi "hari".
- **Cara membagi:**
  - **Jumlah kelompok:** kamu menentukan banyaknya kelompok (2 sampai 20).
  - **Anggota per kelompok:** kamu menentukan banyak anggota (2 sampai 50), dan jumlah kelompok dihitung otomatis.
- **Stepper angka:** tombol **+** dan **-**, atau ketik langsung angkanya.
- **Pratinjau pembagian:** kalimat di bawah stepper menjelaskan hasilnya, misalnya "10 peserta menjadi 3 kelompok: 1 kelompok berisi 4 orang dan 2 kelompok berisi 3 orang". Pembagian selalu serata mungkin, dengan selisih antar kelompok paling banyak satu orang.
- **Tema nama kelompok:**

| Tema | Contoh nama |
|---|---|
| Angka | Kelompok 1, Kelompok 2, Kelompok 3 |
| Warna | Tim Merah, Tim Biru, Tim Hijau |
| Hewan | Tim Elang, Tim Harimau, Tim Lumba-lumba |
| Planet | Tim Merkurius, Tim Venus, Tim Mars |
| Hari | Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Minggu |

Jika jumlah kelompok melebihi daftar nama pada sebuah tema, nama diulang dengan nomor putaran (misalnya "Tim Merah 2").

### 3. Aturan Pengacakan

- **Tunjuk ketua otomatis:** satu orang acak di setiap kelompok dijadikan ketua dan diberi mahkota. Jika di kelompok itu ada peserta bertanda `*Ketua*`, ketua dipilih dari mereka. Jika dimatikan, hanya peserta bertanda `*Ketua*` yang diberi mahkota. *(Aktif secara bawaan.)*
- **Seimbangkan L dan P di setiap kelompok:** menyebar laki-laki dan perempuan merata berdasarkan penanda `[L]` dan `[P]`. *(Aktif secara bawaan.)*
- **Setiap kelompok wajib punya 1 ketua:** menyebar peserta bertanda `*Ketua*` supaya satu kelompok mendapat satu ketua. Jika jumlah peserta bertanda `*Ketua*` kurang dari jumlah kelompok, muncul peringatan. *(Nonaktif secara bawaan.)*
- **Pisahkan Mereka:** pilih dua nama atau lebih yang tidak boleh berada di kelompok yang sama.
- **Satukan Mereka:** pilih dua nama atau lebih yang harus selalu berada di kelompok yang sama.
- **Pemilih nama:** ketik untuk mencari nama dari daftar peserta. Gunakan tombol panah atas/bawah dan Enter untuk memilih, atau Backspace untuk menghapus pilihan terakhir.
- **Aturan aktif:** semua aturan tampil dalam daftar dan dapat dihapus satu per satu. Aturan yang sama persis tidak bisa ditambahkan dua kali.

**Pemeriksaan aturan otomatis.** Aplikasi memeriksa aturan sebelum mengacak:

- Aturan **Pisahkan** gagal jika orang yang harus dipisah lebih banyak daripada jumlah kelompok.
- Aturan **Satukan** gagal jika orang yang harus bersama lebih banyak daripada kapasitas satu kelompok.
- Dua aturan yang bertentangan (orang yang sama harus dipisah sekaligus disatukan) terdeteksi sebagai bentrok.
- Aturan yang memakai nama yang sudah tidak ada di daftar tetap tersimpan, tetapi nama itu dilewati dan muncul peringatan.

Jika ada masalah yang menghalangi, tombol **Acak Sekarang** dinonaktifkan dan penyebabnya dijelaskan di area hasil.

### 4. Hasil Pembagian

- **Kartu kelompok berwarna:** setiap kelompok punya warna sendiri, nama yang bisa diubah, jumlah anggota, dan daftar nama.
- **Ikon mahkota:** menandai ketua kelompok, dan ketua selalu ditampilkan di urutan teratas.
- **Komposisi L dan P:** bagian bawah kartu menampilkan bilah proporsi laki-laki dan perempuan serta jumlahnya.
- **Lencana ringkasan:** di toolbar tertera jumlah kelompok dan jumlah peserta, misalnya "4 kelompok • 21 peserta".
- **Peringatan pelanggaran aturan:** jika hasil diedit manual dan melanggar aturan Pisahkan atau Satukan, kartu terkait menampilkan strip peringatan dan muncul notifikasi. Perubahan tetap diizinkan, hanya diberi tanda.
- **Acak Ulang:** mengacak lagi dengan daftar dan pengaturan yang sama.

### 5. Animasi dan Suara

- Saat mengacak, nama-nama berputar cepat seperti mesin slot (sekitar 1,8 detik), lalu kartu terkunci satu per satu.
- Efek suara "tik" dan "klik kunci" dibuat langsung oleh browser (tanpa file audio). Matikan atau hidupkan lewat ikon speaker di pojok kanan atas. Pilihan ini tersimpan.
- Pengguna yang mengaktifkan pengaturan **kurangi gerakan** (reduced motion) di perangkatnya hanya akan melihat transisi pudar singkat tanpa animasi berputar.

### 6. Menyalin dan Mengunduh Hasil

| Aksi | Hasil |
|---|---|
| **Salin Hasil** | Menyalin teks bernomor ke clipboard, dengan keterangan "(Ketua)" di samping nama ketua. |
| **Unduh → CSV** | File `team-randomizer-TAHUN-BULAN-TANGGAL.csv` dengan kolom `Kelompok`, `Nama`, `Ketua`, dan `Gender`. Pemisah titik koma dan memakai penanda UTF-8, sehingga langsung terbaca benar di Excel. |
| **Unduh → Gambar** | File `team-randomizer-TAHUN-BULAN-TANGGAL.png` berisi kartu-kartu hasil (tiga kolom, resolusi 2x) lengkap dengan judul dan tanggal. |

Contoh teks hasil salinan:

```text
Kelompok 1 (3 anggota)
1. Siti (Ketua)
2. Budi
3. Rudi

Kelompok 2 (3 anggota)
1. Dewi (Ketua)
2. Andi
3. Joko
```

### 7. Mode Presentasi

Tombol **Mode Presentasi** (aktif setelah ada hasil) menampilkan hasil dalam layar penuh dengan latar gelap. Toolbar dan panel pengaturan disembunyikan, dan kartu kelompok ditampilkan lebih besar. Di mode ini tersedia tombol **Acak Ulang** dan **Keluar**. Tekan tombol **Esc** atau keluar dari layar penuh untuk kembali. Fitur seret anggota dinonaktifkan selama presentasi supaya hasil tidak berubah tanpa sengaja.

### 8. Tampilan Responsif

- **Layar lebar:** panel pengaturan di kiri dan area hasil di kanan.
- **Layar sempit (lebar 900 px ke bawah, misalnya ponsel dan tablet):** hanya satu panel tampil, dan pengguna berpindah lewat tab **Atur** dan **Hasil** di bagian bawah. Setelah menekan Acak Sekarang, aplikasi otomatis berpindah ke tab **Hasil**.
- Pada perangkat sentuh, elemen interaktif disesuaikan agar mudah ditekan.

---

## Teknologi yang Digunakan

| Teknologi | Penggunaan |
|---|---|
| **HTML5** | Struktur halaman, ikon SVG sprite (`<symbol>` dan `<use>`), elemen form, dan atribut ARIA. |
| **CSS3** | Variabel CSS (custom properties), Flexbox, Grid, animasi `@keyframes`, dan media query (`max-width`, `pointer: coarse`, `prefers-reduced-motion`). |
| **JavaScript (ES2020+, vanilla)** | Seluruh logika aplikasi tanpa framework dan tanpa dependensi. |
| **Google Fonts (Manrope)** | Jenis huruf utama. Jika tidak ada koneksi internet, aplikasi memakai font bawaan sistem. |

Web API bawaan browser yang dipakai:

| API | Fungsi |
|---|---|
| `crypto.getRandomValues` | Sumber angka acak yang lebih kuat daripada `Math.random()`. |
| `localStorage` | Menyimpan daftar nama, pengaturan, dan aturan. |
| `FileReader` | Membaca file `.txt` dan `.csv` yang diimpor. |
| Drag and Drop API | Memindahkan anggota antar kelompok dan menyeret file ke area impor. |
| Clipboard API | Menyalin hasil (dengan cadangan `execCommand('copy')`). |
| Canvas 2D | Membuat gambar PNG hasil pembagian. |
| Fullscreen API | Mode Presentasi. |
| Web Audio API | Efek suara animasi pengacakan. |
| `matchMedia` | Mendeteksi preferensi kurangi gerakan. |

### Pengelolaan state

Aplikasi memakai satu objek `state` sebagai sumber data tunggal (daftar teks, opsi, aturan, hasil, dan status tampilan). Alurnya satu arah:

1. Aksi pengguna (klik, ketik, seret) mengubah `state`.
2. `saveState()` menyimpan bagian yang perlu bertahan ke `localStorage`.
3. `update()` dan `renderBoard()` menggambar ulang panel peserta, pengaturan, aturan, dan hasil dari `state`.

Hasil pengacakan sengaja tidak disimpan ke `localStorage`, hanya masukan dan pengaturannya.

---

## Cara Kerja Pengacakan

1. **Penguraian daftar:** setiap baris dibaca menjadi nama, jenis kelamin, dan status calon ketua. Nama ganda digabung.
2. **Ukuran kelompok:** peserta dibagi serata mungkin. Misalnya 10 peserta ke 3 kelompok menghasilkan ukuran 4, 3, dan 3, dan kelompok mana yang lebih besar ditentukan secara acak.
3. **Penggabungan aturan Satukan:** orang-orang yang harus bersama digabung menjadi satu "unit" (memakai struktur union-find), lalu unit ditempatkan sebagai satu kesatuan.
4. **Penempatan:** unit diurutkan dari yang terbesar, lalu satu per satu ditaruh di kelompok yang paling mendekati keseimbangan L/P dan ketua, sambil menghindari kelompok yang melanggar aturan Pisahkan. Sedikit unsur acak ditambahkan agar hasil tetap bervariasi.
5. **Banyak percobaan:** proses diulang beberapa kali (160 kali untuk sampai 60 peserta, lebih sedikit untuk daftar yang lebih besar), lalu hasil dengan ketidakseimbangan terkecil dipilih.
6. **Penunjukan ketua:** dilakukan setelah penempatan, sesuai pengaturan ketua.
7. **Gagal dengan jelas:** jika tidak ada susunan yang memenuhi semua aturan, aplikasi memberi tahu pengguna untuk mengurangi aturan atau mengubah jumlah kelompok.

Semua pengacakan memakai `crypto.getRandomValues` dan algoritma Fisher-Yates untuk pengocokan.

---

## Penyimpanan Data dan Privasi

- Semua pemrosesan terjadi di perangkatmu. Tidak ada data yang dikirim ke server.
- Data yang disimpan di `localStorage` (kunci `team-randomizer:v1`): daftar nama, pengaturan pembagian, aturan, dan status suara.
- Untuk menghapus data, bersihkan data situs di pengaturan browser, atau kosongkan kolom peserta dan hapus aturan secara manual.
- Satu-satunya koneksi internet yang dipakai adalah memuat font dari Google Fonts.

---

## Aksesibilitas

- Seluruh tombol dan kolom memiliki label (`aria-label`) dan dapat dioperasikan dengan keyboard.
- Perubahan penting (misalnya hasil pengacakan selesai atau anggota dipindah) diumumkan lewat area status untuk pembaca layar.
- Tombol **Esc** menutup menu, membatalkan mode tukar, dan keluar dari Mode Presentasi.
- Anggota juga bisa dipindahkan tanpa mouse lewat menu titik tiga, tidak hanya dengan seret dan lepas.
- Animasi dikurangi otomatis untuk pengguna yang memilih pengaturan kurangi gerakan.

---

## Struktur Proyek

```text
team-randomizer/
├── index.html      # Struktur halaman, ikon SVG, dan kerangka panel
├── style.css       # Seluruh gaya, tema warna, animasi, dan tampilan responsif
├── script.js       # Logika aplikasi: parsing, aturan, pengacakan, edit hasil, ekspor
├── README.md       # Dokumentasi ini
└── screenshots/    # (tambahkan sendiri) gambar tangkapan layar untuk README
```

---

## Cara Menjalankan

### Langsung di browser

1. Unduh atau salin ketiga file (`index.html`, `style.css`, `script.js`) ke satu folder.
2. Klik dua kali `index.html`. Aplikasi langsung terbuka di browser, tanpa instalasi apa pun.

### Dengan server lokal (opsional)

Jika memakai VS Code, pasang ekstensi **Live Server**, klik kanan `index.html`, lalu pilih **Open with Live Server**. Alternatif lain lewat terminal:

```bash
npx serve .
```

atau

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`.

### Menayangkan online lewat GitHub Pages

1. Unggah folder proyek ke repositori GitHub.
2. Buka **Settings → Pages**.
3. Pada **Source**, pilih branch `main` dan folder `/ (root)`, lalu simpan.
4. Tunggu beberapa menit sampai alamat situs muncul.

### Browser yang disarankan

Versi terbaru Chrome, Edge, Firefox, atau Safari. Tombol **Salin Hasil** dan layar penuh bekerja paling baik pada `https://` atau `localhost`.

---

## Batasan Aplikasi

| Batasan | Nilai |
|---|---|
| Jumlah kelompok | 2 sampai 20 |
| Anggota per kelompok | 2 sampai 50 |
| Ukuran file impor | Maksimal 1 MB |
| Format file impor | `.txt` dan `.csv` |
| Chip peserta yang ditampilkan | 300 (sisanya tetap ikut diacak) |
| Panjang nama kelompok | Maksimal 30 karakter |
| Minimal peserta | 2 orang |

Catatan lain:

- Hasil pengacakan tidak tersimpan setelah halaman ditutup. Unduh atau salin hasilnya terlebih dahulu.
- Dua peserta yang namanya persis sama dianggap satu orang. Beri nama yang berbeda (misalnya "Budi A" dan "Budi B") jika memang dua orang berbeda.
- Aturan Pisahkan dan Satukan mengenali peserta berdasarkan nama, jadi mengubah ejaan nama di daftar membuat aturan lama tidak berlaku untuk nama itu.

---

## Ide Pengembangan

- Menyimpan riwayat hasil pengacakan agar bisa dilihat kembali.
- Mode "hindari pasangan lama" supaya anggota tidak sering sekelompok dengan orang yang sama pada pengacakan berikutnya.
- Bobot kemampuan (misalnya level 1 sampai 3) agar kekuatan antar kelompok seimbang.
- Ekspor ke PDF dan berbagi hasil lewat tautan.
- Dukungan tema gelap dan pilihan bahasa.
- Pengujian otomatis (unit test) untuk fungsi `buildGroups`, `analyzeRules`, dan `cleanText`.
