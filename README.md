# Build Home

Pencatat pembangunan rumah sendiri. Dipakai berdua: orang tua lewat HP Android, anak lewat PC sebagai admin. Tanpa login, tanpa server, tanpa data pribadi.

## Isinya

| Bagian | Fungsi |
|---|---|
| Nota | Foto nota, scan otomatis (toko, tanggal, total, rincian), koreksi, lalu kunci |
| Progress | Target ukuran per pekerjaan (m², m³, titik), persen dihitung dari ukuran terpasang |
| Keuangan | Anggaran total dan per kategori, realisasi, sisa, peringatan sebelum jebol |
| Pekerja | Absen satu ketukan, upah harian dan setengah hari, penanda lunas |
| Pembeli | Siapa yang belanja, plus uang titipan masuk dan sisanya |

Aturan yang dijaga aplikasi:

- Nota yang dikunci tidak bisa diedit. Perbaikan jadi nota koreksi, riwayat tetap utuh.
- Nota wajib menempel ke satu tahap pekerjaan, supaya biaya bisa dibandingkan dengan progress.
- Kategori dan bahan dibuat sendiri. Contoh: kategori Dinding berisi bata, hebel, bata ringan, semen instan.

## Jalankan di komputer

```bash
npm install
npm run dev
```

Lalu buka alamat yang muncul di layar. Untuk membuat ikon aplikasi sekali saja: `node scripts/make-icons.mjs`.

## Pasang di HP orang tua

1. Buka alamat GitHub Pages aplikasi ini di Chrome Android.
2. Menu titik tiga, pilih **Tambah ke layar utama**.
3. Ikonnya muncul seperti aplikasi biasa dan tetap bisa dibuka tanpa internet.

## Scan nota: AI atau offline

Pilih di **Pengaturan › Scan nota pakai AI**:

| Mode | Cara kerja | Konsekuensi |
|---|---|---|
| **Offline (di HP saja)** | Tesseract.js di dalam browser | Foto tidak keluar dari perangkat, gratis, tapi lebih sering meleset pada nota tulis tangan |
| **OpenAI / Google Gemini / Anthropic Claude** | Foto dikirim ke API penyedia, jawabannya JSON | Jauh lebih teliti, perlu internet dan kunci API berbayar. **Foto nota keluar dari perangkat** |

Kunci API diisi sendiri di aplikasi. Modelnya bisa diganti; bawaannya `gpt-4o-mini`, `gemini-2.5-flash`, `claude-sonnet-5-5`. Tombol **Uji kunci AI** mengecek kunci dengan satu gambar kecil.

Kalau panggilan AI gagal (kunci salah, kuota habis, tidak ada sinyal), aplikasi otomatis jatuh ke pembaca offline dan alasannya ditulis di layar. Apa pun modenya, hasil scan selalu ditampilkan untuk dikoreksi dulu dan nota baru dihitung sebagai pengeluaran setelah dikunci.

Kunci API hanya tersimpan di perangkat itu, tidak pernah ikut ke `data/db.json`.

## Sinkron dan deployment lewat GitHub

**Deployment: tidak perlu token.** Dorong kode ke cabang `main`. GitHub Actions membangun dan menerbitkan ke GitHub Pages sendiri. Aktifkan dulu di **Settings › Pages › Source: GitHub Actions**.

**Database: token opsional.** Tanpa token aplikasi tetap jalan penuh, hanya saja data berhenti di masing-masing perangkat dan pindahnya lewat tombol **Unduh cadangan**. Token diisi kalau HP ortu dan PC harus melihat data yang sama. Data disimpan sebagai `data/db.json` di repo privat pilihanmu, foto nota di `data/foto/`. Siapkan di layar Pengaturan:

1. Buat repo **privat** untuk data, misalnya `build-home-data`.
2. Buat fine-grained token di GitHub: **Settings › Developer settings › Personal access tokens › Fine-grained**, batasi hanya ke repo itu, izin **Contents: read and write**.
3. Di aplikasi, buka Pengaturan, isi nama repo dan token, tekan **Uji sambungan**, lalu **Sinkron sekarang**.

Token hanya disimpan di perangkat itu, tidak pernah ikut masuk ke berkas data.

Cara gabung data: setiap catatan punya id dan waktu ubah. Yang lebih baru menang, dan nota yang sudah dikunci tidak pernah ditimpa oleh versi draf. Karena pusatnya repo Git, tiap sinkron jadi titik pulih.

## Susunan berkas

```
src/
  lib/        data, hitungan, scan nota, sinkron GitHub
  state/      wadah keadaan aplikasi
  components/ potongan tampilan (kaca, pop up bawah, ikon)
  screens/    Dashboard, Nota, Progress, Keuangan, Pekerja, Pengaturan
  styles/     sistem tampilan kaca
public/       manifest, ikon, service worker
scripts/      pembuat ikon PNG
```

## Catatan teknis

- Mode offline memakai Tesseract.js di dalam browser. Data bahasa pembacanya diunduh saat scan pertama, karena itu scan pertama perlu internet. Setelah itu tersimpan.
- Panggilan ke API AI dan ke GitHub tidak pernah disimpan service worker, supaya jawabannya tidak tertinggal di cache.
- Foto dikompres ke sisi terpanjang 1600 piksel sebelum disimpan.
- Hasil scan selalu ditampilkan untuk dikoreksi, lengkap dengan tingkat keyakinan. Foto asli tetap disimpan sebagai bukti.
- Pilihan peran di Pengaturan hanya menyesuaikan tampilan. Ini aplikasi pribadi tanpa login, jadi bukan kunci keamanan.
