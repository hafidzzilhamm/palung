// Jalankan: node tes.js
const assert = require("assert");
const { SOAL } = require("./soal.js");
const { daftar, cocokkan, soalHarian, nomorHari } = require("./logika.js");
const cari = t => SOAL.find(s => s.t.includes(t));

const ganda = [];
for (const s of SOAL) {
  assert.equal(s.j.length, 5, s.t);
  const lihat = new Map();
  for (const x of daftar(s)) for (const k of x.kunci) {
    assert(k, "jawaban kosong: " + s.t);
    if (lihat.has(k)) ganda.push(`${s.t}: "${lihat.get(k)}" dan "${x.nama}"`);
    lihat.set(k, x.nama);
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

const n = SOAL.length, h = Math.floor(n / 7);
const sePutaran = [...Array(h).keys()].flatMap(i => soalHarian(i, n));
assert.equal(new Set(sePutaran).size, h * 7);
assert.deepEqual(soalHarian(9, n), soalHarian(9, n));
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
