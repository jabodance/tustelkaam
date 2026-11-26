# Tustelkaam — prototipe web, tahap A

Kamera yang menolak memotret. *created by Unggul Kardjono*

Tahap A hanya menjawab satu pertanyaan: **apakah model pengenal gambar di browser cukup kuat untuk 42 benda Tustelkaam?**
Belum ada layar tulis puisi, kamus, bank kalimat, engkol ULANG, atau album. Itu tahap B.

## Isi

| Berkas | Guna |
|---|---|
| `index.html` | Halaman tunggal: pelat atas, bidik, rana, panel uji. |
| `style.css` | Tampilan kamera saku 1950-an (kulit hitam, krom, amber). |
| `app.js` | Kamera, model, logika rana, catatan uji. |
| `benda.js` | 42 benda + kalimat Inggris yang dibaca model, dan daftar pengalih. |

Tidak ada langkah build. Pustaka model (transformers.js 4.3.2) diambil dari jsDelivr, berkas model dari Hugging Face, keduanya gratis.

## Mengunggah ke GitHub Pages

1. Buat repo publik, misalnya `tustelkaam`.
2. Unggah keempat berkas di atas (dan README ini) ke akar repo.
3. Settings → Pages → Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
4. Buka `https://<nama-akun>.github.io/tustelkaam/` di browser ponsel (Chrome Android atau Safari iOS).

Kamera hanya jalan lewat https, jadi membuka `index.html` langsung dari berkas tidak akan berhasil.

## Cara menguji

1. Pencet rana sekali untuk membangunkan Tustelkaam. Izinkan kamera. Unduhan model pertama kali berukuran puluhan MB (pakai Wi-Fi); setelah itu tersimpan di browser.
2. Ketuk nama benda di pita atas untuk memilih benda yang diuji.
3. Arahkan kamera. Rana **menyala amber** bila benda itu jadi tebakan pertama model dan keyakinannya di atas ambang; kalau belum, rana berpendar makin terang saat makin dekat. Baris kecil di bawah menunjukkan tiga tebakan teratas dan waktu per bingkai.
4. Pencet rana untuk **mencatat** (menyala atau redup, keduanya dicatat), lalu jawab *ADA* atau *TIDAK ADA*: apakah benda itu memang ada di bidik. Jawaban inilah yang membuat catatan berguna.
5. Untuk tiap benda, usahakan beberapa catatan *ADA* (sudut, jarak, cahaya berbeda) dan beberapa *TIDAK ADA* (benda mirip, atau foto benda itu di layar).
6. Panel **UJI** (kenop kanan atas): ringkasan per benda, ambang, ganti model, dan **Unduh catatan (CSV)**.

## Kolom CSV

`waktu, model, dtype, mesin, benda` (yang dicari), `ambang, rana` (menyala/redup), `yakin_benda` (0–1), `peringkat_benda`, `lihat1..3` dan `yakin1..3` (tiga tebakan teratas; nama pengalih seperti *layar* atau *lantai* juga bisa muncul), `terang` (0–255, di bawah 30 berarti gelap), `ms` (waktu model per bingkai), `penilaian` (ada/tidak/kosong).

## Cara membaca hasil

- **Benda ada tapi rana jarang menyala** → coba ubah kalimat Inggrisnya di `benda.js`, atau turunkan ambang. Kalau tetap gagal, benda itu calon dicoret.
- **Benda tidak ada tapi rana menyala** → naikkan ambang, atau tambahkan pengalih yang sering tertukar ke `PENGALIH` di `benda.js`.
- **`ms` di atas ±500** → terlalu lambat untuk rana real-time; coba mesin WebGPU, atau pertimbangkan menilai setelah dipotret.
- Kalau MobileCLIP-S0 terlalu lemah, coba CLIP ViT-B/32 dari panel sebelum memutuskan ganti pendekatan.

## Yang perlu diketahui

- Model hanya paham bahasa Inggris; nama Indonesia hanya label di layar.
- Model melihat **potongan persegi di tengah** gambar kamera, kira-kira area di antara empat garis sudut.
- Keyakinan diratakan antarbingkai supaya rana tidak berkedip, jadi ada jeda sepersekian detik saat kamera digeser.
- Catatan tersimpan di browser ponsel itu saja. Unduh sebelum membersihkan data browser.
- Setelan *fp16*, *fp32*, dan *WebGPU* tidak tersedia untuk semua model dan ponsel. Kalau gagal dimuat, kembali ke *q8* dan *WASM*.
