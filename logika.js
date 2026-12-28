const METER = [100, 300, 500, 800, 1000];
const AWALAN = /^(kabupaten|kota|provinsi|negara|unsur|gunung|pulau|buah|sayur|kue|tari|candi|suku|ikan|burung|danau)\s+(?=\S)/;

const rapikan = s => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9\s-]/g, "").trim()
  .replace(AWALAN, "").replace(/[\s-]/g, "");

const daftar = soal => soal.j.flatMap((teks, tingkat) => teks.split(",").map(x => {
  const ejaan = x.split("=").map(e => e.trim());
  return { nama: ejaan[0], kunci: ejaan.map(rapikan), tingkat, meter: METER[tingkat] };
}));

// Benar jika a dan b sama atau beda satu huruf (salah, kurang, atau lebih).
function mirip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

function cocokkan(soal, ketikan) {
  const k = rapikan(ketikan);
  if (!k) return null;
  const semua = daftar(soal);
  const tepat = semua.find(x => x.kunci.includes(k));
  if (tepat || k.length < 5) return tepat || null;
  const dekat = semua.filter(x => x.kunci.some(e => e.length >= 5 && mirip(e, k)));
  return dekat.length === 1 ? dekat[0] : null;
}

function acak(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mulberry32: acak yang hasilnya sama untuk semua pemain di hari yang sama.
const benih = s => () => {
  s = (s + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const nomorHari = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 27)) / 864e5);

// Soal tidak berulang sampai seluruh bank soal terpakai.
function soalHarian(hari, jumlah) {
  const perPutaran = Math.floor(jumlah / 7), putaran = Math.floor(hari / perPutaran);
  const urut = acak([...Array(jumlah).keys()], benih(putaran));
  const mulai = (hari - putaran * perPutaran) * 7;
  return urut.slice(mulai, mulai + 7);
}

if (typeof module !== "undefined") module.exports = { rapikan, daftar, cocokkan, soalHarian, nomorHari };
