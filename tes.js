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
console.log(`Lolos: ${n} soal, ${SOAL.reduce((a, s) => a + daftar(s).length, 0)} jawaban`);
