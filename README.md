# Palung

Game trivia harian berbahasa Indonesia, terinspirasi dari Krillion. Jawab 7 pertanyaan; makin langka jawabannya, makin dalam kamu menyelam (maksimal 7.000 m).

## Main

Paling mudah lewat GitHub Pages (lihat di bawah). Untuk mencoba di komputer sendiri, jalankan `python3 -m http.server` di folder ini lalu buka http://localhost:8000.

Kalau `index.html` dibuka langsung dengan klik dua kali, permainan tetap jalan tetapi memakai gambar 2D sederhana, karena browser memblokir model 3D dari file lokal.

## Mengubah soal

Semua soal ada di `soal.js`. Tiap soal punya 5 tingkat jawaban, dari paling umum (100 m) sampai paling langka (1.000 m). Tingkat kelangkaan adalah perkiraan, bukan data survei.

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
| `audio.js` | Suara laut, mesin, gelembung, dan efek jawaban (dibuat langsung oleh browser) |
| `rust/` dan `mesin.wasm` | Simulasi kawanan ikan dan pembentuk tebing |
| `model/` | Model hewan |

## Mengubah bagian Rust

Hanya perlu kalau `rust/src/lib.rs` diubah:

```
rustup target add wasm32-unknown-unknown
cd rust && cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/mesin.wasm ..
```

## Grafik

Adegan laut ada di `laut.js`, memakai [three.js](https://threejs.org) 0.170.0 (MIT) dari CDN jsDelivr, jadi perlu internet. Kapal selam, kapal pinisi, tebing, karang, dan ubur-ubur dibuat dari kode.

Kredit model di folder `model/` (tekstur dan geometri diperkecil):

- `hiu.glb`, `gurita.glb`, `kakap.glb`: [Babylon.js Assets](https://github.com/BabylonJS/Assets), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- `barramundi.glb`: [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/BarramundiFish), CC0
