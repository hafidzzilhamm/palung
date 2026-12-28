// Jalankan: node tes.js
const assert = require("assert");
const { SOAL } = require("./soal.js");
const { daftar, cocokkan, soalHarian, nomorHari, BANK } = require("./logika.js");
const cari = t => SOAL.find(s => s.t.includes(t));

const ganda = [];
for (const s of SOAL) {
  assert.equal(s.j.length, 5, s.t);
  const lihat = new Map();
  for (const x of daftar(s)) for (const k of x.kunci) {
    assert(k, "jawaban kosong: " + s.t);
    if (lihat.has(k) && lihat.get(k) !== x) ganda.push(`${s.t}: "${lihat.get(k).nama}" dan "${x.nama}"`);
    lihat.set(k, x);
  }
}
assert.deepEqual(ganda, [], "jawaban ganda");

assert.equal(daftar(cari("Sebutkan provinsi")).length, 38);
assert.equal(daftar(cari("Afrika")).length, 54);
assert.equal(daftar(cari("unsur")).length, 118);
assert.equal(daftar(cari("Jawa Timur")).length, 31);
assert.equal(daftar(cari("Jawa Tengah")).length, 31);
assert.equal(daftar(cari("Jawa Barat")).length, 21);
assert.equal(daftar(cari("ibu kota")).length, 38);

const nama = (t, k) => cocokkan(cari(t), k)?.nama;
assert.equal(nama("Afrika", " MESIR "), "Mesir");
assert.equal(nama("Afrika", "zimbabwee"), "Zimbabwe");
assert.equal(nama("Afrika", "Zambia"), "Zambia");
assert.equal(nama("Afrika", "Indonesia"), undefined);
assert.equal(nama("Eropa", "Australia"), undefined);
assert.equal(nama("gunung", "gunung bromo"), "Bromo");
assert.equal(nama("jajanan", "onde onde"), "Onde-Onde");
assert.equal(nama("buah", ""), undefined);

// Awalan boleh ditulis boleh tidak, dan tanda baca yang membedakan jawaban tetap dibedakan.
assert.equal(nama("jenis soto", "soto betawi"), "Betawi");
assert.equal(nama("jenis soto", "betawi"), "Betawi");
assert.equal(nama("dokter spesialis", "spesialis anak"), "Anak");
assert.equal(nama("hari peringatan", "hari batik nasional"), "Batik");
assert.equal(nama("pemrograman", "c"), "C");
assert.equal(nama("pemrograman", "C++"), "C++");
assert.equal(nama("pemrograman", "c#"), "C#");

const jumlahPasti = { "surah": 114, "negara bagian Amerika": 50, "presiden Amerika": 45, "kitab dalam": 73, "nabi dan rasul": 25, "Wali Songo": 9, "zodiak": 12, "shio": 12, "Hijriah": 12, "huruf alfabet Yunani": 24, "ASEAN": 11, "Amerika Utara": 23, "Oseania": 14, "ibu kota negara di Afrika": 54, "kecamatan di Jakarta": 44, "di Sumatera Utara": 33, "di Sumatera Barat": 18, "kota di Aceh": 23, "di Lampung": 15, "di Sumatera Selatan": 17, "di Riau": 12, "Kalimantan Timur": 10, "Kalimantan Barat": 14, "Kalimantan Selatan": 13, "Sulawesi Selatan": 24, "Nusa Tenggara Timur": 21, "kota di Jambi": 11, "kota di Bali": 9, "Malaysia": 16, "rasi bintang": 88 };
for (const [t, n] of Object.entries(jumlahPasti)) assert.equal(daftar(cari(t)).length, n, t);

// Jadwal: bank terakhir memuat semua soal, tidak berulang dalam satu putaran, dan hari yang sudah lewat tidak berubah.
const n = SOAL.length, [awalBank, isiBank] = BANK.at(-1), h = Math.floor(n / 7);
assert.equal(isiBank, n, "tambah baris BANK di logika.js");
const sePutaran = [...Array(h).keys()].flatMap(i => soalHarian(awalBank + i));
assert.equal(new Set(sePutaran).size, h * 7);
assert.deepEqual(soalHarian(9), soalHarian(9));
assert.deepEqual([0, 1, 2].map(soalHarian), [[17,20,2,24,26,27,18],[22,16,25,15,19,8,10],[6,14,1,4,23,9,21]]);
assert.equal(nomorHari(new Date(2026, 11, 28, 23, 59)), 1);
// Mesin Rust: ikan tidak boleh hilang, bertumpuk, atau menabrak kapal selam setelah 60 detik simulasi.
const m = new WebAssembly.Instance(new WebAssembly.Module(require("fs").readFileSync(__dirname + "/mesin.wasm"))).exports;
new Float64Array(m.memory.buffer, m.kisi(), 4096).fill(1);
assert.equal(m.lapis(3.3, -7.8, 2, 64), .75);
const ikan = () => new Float32Array(m.memory.buffer, m.kawanan(0), 30 * 6);
for (let i = 0; i < 30; i++) ikan().set([(i % 6) * .5, Math.floor(i / 6) * .3, -6, -1, 0, 0], i * 6);
for (let i = 0; i < 1800; i++) m.langkah(0, 30, 1 / 30, 1, .6, Math.cos(i / 200) * 6, 0, Math.sin(i / 200) * 2.6 - 5.8, 0, 0, 0);
const titik = Array.from({ length: 30 }, (_, i) => [...ikan().subarray(i * 6, i * 6 + 3)]);
for (const a of titik) {
  assert(a.every(Number.isFinite) && Math.hypot(...a) < 16, "ikan keluar dari area");
  assert(Math.hypot(...a) > 1.2, "ikan menembus kapal selam");
  for (const b of titik) assert(a === b || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > .12, "ikan bertumpuk");
}
console.log(`Lolos: ${n} soal, ${SOAL.reduce((a, s) => a + daftar(s).length, 0)} jawaban`);
