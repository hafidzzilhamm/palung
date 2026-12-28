//! Hitungan berat PALUNG yang dijalankan di browser lewat WebAssembly:
//! derau pembentuk tebing/tekstur, dan simulasi kawanan ikan (boids).
//! Browser menjalankannya di satu thread, jadi keadaan disimpan di `static mut`.

const MAKS_KAWANAN: usize = 8;
const MAKS_IKAN: usize = 48;
const ISI: usize = 6; // x, y, z, vx, vy, vz

static mut KISI: [f64; 4096] = [0.0; 4096];
static mut IKAN: [[f32; MAKS_IKAN * ISI]; MAKS_KAWANAN] = [[0.0; MAKS_IKAN * ISI]; MAKS_KAWANAN];

/// Alamat tabel acak 64x64 yang diisi oleh JavaScript.
#[no_mangle]
pub extern "C" fn kisi() -> *mut f64 {
    &raw mut KISI as *mut f64
}

fn derau(k: &[f64; 4096], x: f64, y: f64, ulang: i32) -> f64 {
    let (xi, yi) = (x.floor(), y.floor());
    let (fx, fy) = (x - xi, y - yi);
    let (fx, fy) = (fx * fx * (3.0 - 2.0 * fx), fy * fy * (3.0 - 2.0 * fy));
    let (xi, yi) = (xi as i32, yi as i32);
    let g = |a: i32, b: i32| k[(b.rem_euclid(ulang) * 64 + a.rem_euclid(ulang)) as usize & 4095];
    (g(xi, yi) * (1.0 - fx) + g(xi + 1, yi) * fx) * (1.0 - fy)
        + (g(xi, yi + 1) * (1.0 - fx) + g(xi + 1, yi + 1) * fx) * fy
}

/// Derau berlapis `n` oktaf; `ulang` membuat tekstur bersambung tanpa garis.
#[no_mangle]
pub extern "C" fn lapis(mut x: f64, mut y: f64, n: i32, ulang: i32) -> f64 {
    let k = unsafe { &*(&raw const KISI) };
    let (mut a, mut s, mut u) = (0.5, 0.0, ulang.clamp(1, 64));
    for _ in 0..n {
        s += a * derau(k, x, y, u);
        x *= 2.0;
        y *= 2.0;
        u = (u * 2).min(64);
        a *= 0.5;
    }
    s
}

/// Alamat data kawanan `id`: `MAKS_IKAN` baris berisi x, y, z, vx, vy, vz.
#[no_mangle]
pub extern "C" fn kawanan(id: usize) -> *mut f32 {
    unsafe { (*(&raw mut IKAN))[id % MAKS_KAWANAN].as_mut_ptr() }
}

/// Majukan satu kawanan sebesar `dt` detik. `p` = titik yang diikuti, `k` = pusat kapal selam.
#[no_mangle]
pub extern "C" fn langkah(id: usize, n: usize, dt: f32, laju: f32, jarak: f32, px: f32, py: f32, pz: f32, kx: f32, ky: f32, kz: f32) {
    let data = unsafe { &mut (*(&raw mut IKAN))[id % MAKS_KAWANAN] };
    let n = n.min(MAKS_IKAN);
    let lama = *data;
    let lihat = jarak * 3.2;
    for i in 0..n {
        let a = &lama[i * ISI..i * ISI + ISI];
        let (mut pisah, mut pusat, mut arah, mut teman) = ([0f32; 3], [0f32; 3], [0f32; 3], 0f32);
        for j in (0..n).filter(|&j| j != i) {
            let b = &lama[j * ISI..j * ISI + ISI];
            let d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
            let r = (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]).sqrt().max(0.001);
            if r > lihat {
                continue;
            }
            teman += 1.0;
            for s in 0..3 {
                pusat[s] += b[s];
                arah[s] += b[s + 3];
                if r < jarak {
                    pisah[s] += d[s] / r * (1.0 - r / jarak);
                }
            }
        }
        let tuju = [px - a[0], py - a[1], pz - a[2]];
        let rt = (tuju[0] * tuju[0] + tuju[1] * tuju[1] + tuju[2] * tuju[2]).sqrt().max(0.001);
        let hindar = [a[0] - kx, a[1] - ky, a[2] - kz];
        let rk = (hindar[0] * hindar[0] + hindar[1] * hindar[1] + hindar[2] * hindar[2]).sqrt().max(0.001);
        let mut g = [0f32; 3];
        for s in 0..3 {
            g[s] = pisah[s] * 5.0 + tuju[s] / rt * (0.25 + rt * 0.22).min(1.6) * laju;
            if teman > 0.0 {
                g[s] += (pusat[s] / teman - a[s]) * 0.35 + (arah[s] / teman - a[s + 3]) * 1.1;
            }
            if rk < 2.6 {
                g[s] += hindar[s] / rk * (2.6 - rk) * 3.0;
            }
        }
        g[1] -= a[4] * 1.4; // ikan lebih suka berenang mendatar
        let kuat = (g[0] * g[0] + g[1] * g[1] + g[2] * g[2]).sqrt();
        let rem = (3.2 / kuat.max(0.001)).min(1.0);
        let mut v = [0f32; 3];
        for s in 0..3 {
            v[s] = a[s + 3] + g[s] * rem * dt;
        }
        let cepat = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt().max(0.001);
        let atur = cepat.clamp(laju * 0.6, laju * 2.2) / cepat;
        for s in 0..3 {
            v[s] *= atur;
            data[i * ISI + s] = a[s] + v[s] * dt;
            data[i * ISI + s + 3] = v[s];
        }
    }
}
