# Palung

Game trivia harian berbahasa Indonesia, terinspirasi dari Krillion. Jawab 7 pertanyaan; makin langka jawabannya, makin dalam kamu menyelam (maksimal 7.000 m).

## Main

Paling mudah lewat GitHub Pages (lihat di bawah). Untuk mencoba di komputer sendiri, jalankan `python3 -m http.server` di folder ini lalu buka http://localhost:8000.

Kalau `index.html` dibuka langsung dengan klik dua kali, permainan tetap jalan tetapi memakai gambar 2D sederhana, karena browser memblokir model 3D dari file lokal.

## Mengubah soal

Semua soal ada di `soal.js`. Tiap soal punya 5 tingkat jawaban, dari paling umum (100 m) sampai paling langka (1.000 m). Tingkat kelangkaan adalah perkiraan, bukan data survei.

Kata yang sudah ada di pertanyaan tidak perlu ditulis ulang sebagai ejaan lain. Untuk "Sebutkan jenis soto", cukup tulis `Betawi`; pemain tetap boleh mengetik "Soto Betawi".

Kalau menambah soal:

1. Taruh soal baru di akhir daftar.
2. Tambah satu baris di `BANK` (`logika.js`) berisi hari mulai berlaku dan jumlah soal yang baru. Pilih hari yang belum tiba, supaya selaman yang sedang berjalan tidak berganti soal.

Setelah mengubah soal, jalankan tes: `node tes.js`

## Online gratis dengan GitHub Pages

Di repo GitHub: Settings > Pages > Branch `main`, folder `/ (root)` > Save.

## Struktur

| File | Isi |
|---|---|
| `soal.js` | Bank soal dan tingkat kelangkaan |
| `logika.js` | Pencocokan jawaban dan jadwal soal harian |
| `index.html` | Tampilan, timer, skor, penyimpanan |
| `laut.js` | Adegan 3D |
| `audio.js` | Musik latar, desir laut, gelembung, dan efek jawaban (dibuat langsung oleh browser) |
| `rust/` dan `mesin.wasm` | Simulasi kawanan ikan dan pembentuk tebing |
| `model/` | Model ikan barramundi (CC0) |

## Mengubah bagian Rust

Hanya perlu kalau `rust/src/lib.rs` diubah:

```
rustup target add wasm32-unknown-unknown
cd rust && cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/mesin.wasm ..
```

## Grafik

Adegan laut ada di `laut.js`, memakai [three.js](https://threejs.org) 0.170.0 (MIT) dari CDN jsDelivr, jadi perlu internet. Kapal selam, kapal pinisi, tebing, karang, dan ubur-ubur dibuat dari kode.

Efek yang dipakai, semuanya ditulis di `laut.js` tanpa library tambahan:

- **Tekstur PBR prosedural**: warna, normal, oklusi, kekasaran, dan logam dihitung saat game dimuat.
- **Pantulan planar**: adegan digambar ulang dari kamera cermin di permukaan laut.
- **Cahaya volumetrik**: sinar matahari dan lampu kapal selam ditelusuri per piksel, lengkap dengan bayangannya.
- **Bloom emisif**, **tone mapping ACES**, dan **color grading** yang berubah menurut kedalaman.

Selama 3D disiapkan, layar muat tampil dan terisi mengikuti tahap di `laut.js`. Latarnya, `muat.webp`, adalah tangkapan dari adegan 3D game ini di kedalaman 3.400 m. Kalau 3D gagal dimuat, game tetap terbuka dengan latar sederhana.

Kalau perangkat tidak sanggup 30 fps, efek dilepas satu per satu: pantulan, cahaya volumetrik, bayangan, lalu resolusi.

Kakap merah, ekor kuning, hiu, dan gurita juga dibentuk dari kode, jadi bebas dipakai tanpa kredit. Satu-satunya model dari luar adalah `model/barramundi.glb`, dari Khronos glTF Sample Assets dengan lisensi CC0 (domain publik, tidak wajib kredit).
