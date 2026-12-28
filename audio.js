// Semua suara dibuat langsung oleh browser (Web Audio), jadi tidak ada file audio yang diunduh.
const suara = (() => {
  let ac, induk, latar, akor = 0, petik = 0, laut, mesin, mesinF, gema, nanti = 0;
  let bisu = false;
  try { bisu = localStorage.getItem("palung-bisu") === "1"; } catch {}
  const derau = () => { // derau cokelat 4 detik, disambung halus
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    let x = 0;
    for (let i = 0; i < n; i++) { x = (x + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = x * 3.5; }
    for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / ac.sampleRate; s.start(0, Math.random() * 3);
    return s;
  };
  const kuat = (v, ke) => { const g = ac.createGain(); g.gain.value = v; g.connect(ke); return g; };
  const filter = (type, f, Q, ke) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; b.connect(ke); return b; };
  function nada(f0, f1, lama, v, { tunda = 0, type = "sine", basah = .6, ke = induk, masuk = .012 } = {}) {
    const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + lama);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + masuk); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g); g.connect(ke); const k = basah && kuat(basah, gema); if (k) g.connect(k);
    o.onended = () => { g.disconnect(); if (k) k.disconnect(); }; o.start(t); o.stop(t + lama + .05);
  }
  const letup = (tunda = 0, v = .05, ke = induk) => { const f = 260 + Math.random() * 700; nada(f, f * 2.1, .05 + Math.random() * .08, v * (.3 + Math.random()), { tunda, basah: ke === induk ? .3 : 0, ke }); };
  // Musik latar: akor lembut yang berganti tiap 9 detik, dengan petikan jarang dari nada yang sama.
  const AKOR = [[261.6, 329.6, 392, 493.9], [220, 329.6, 392, 523.3], [174.6, 261.6, 329.6, 440], [196, 293.7, 392, 440]];
  let ke = 0;
  function musik(t) {
    if (t > akor) { AKOR[ke++ % 4].forEach((f, i) => nada(f, f, 13, .055, { type: i ? "sine" : "triangle", basah: 0, ke: latar, masuk: 4 })); akor = t + 9; }
    if (t > petik) { const f = AKOR[(ke + 3) % 4][Math.floor(Math.random() * 4)] * 2; nada(f, f, 3, .03, { basah: 0, ke: latar, masuk: .03 }); nada(f, f, 2.4, .012, { tunda: .42, basah: 0, ke: latar, masuk: .03 }); petik = t + 2.2 + Math.random() * 2.6; }
  }
  // Kecilkan latar sebentar supaya efek suara terdengar jelas.
  function redam(lama) { const t = ac.currentTime; latar.gain.cancelScheduledValues(t); latar.gain.setTargetAtTime(.18, t, .03); latar.gain.setTargetAtTime(1, t + lama, .6); }
  function atur() {
    if (!ac || ac.state !== "running") return;
    const t = ac.currentTime, d = (window.kedalamanKini ?? window.kedalaman ?? 0) / 7000, c = window.lajuSelam || 0;
    musik(t);
    laut.gain.setTargetAtTime(.045 * Math.exp(-d * 3), t, .5); // desir laut tipis, hilang di kedalaman
    mesin.gain.setTargetAtTime(.05 * c, t, .25); // mesin hanya terdengar saat bergerak
    mesinF.forEach((o, i) => o.frequency.setTargetAtTime([110, 165][i] * (1 + c * .4), t, .35));
    if (t > nanti) { const n = 2 + Math.floor(Math.random() * 2 + c * 4); for (let i = 0; i < n; i++) letup(i * .07 + Math.random() * .12, .02, latar); nanti = t + (c > .15 ? .4 : 4 + Math.random() * 5); }
  }
  function mulai() { // harus dipanggil dari sentuhan pemain; browser melarang suara otomatis
    if (ac) { if (!bisu && !document.hidden) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || bisu) return;
    ac = new AC({ latencyHint: "balanced" }); // penyangga lebih longgar supaya suara tidak putus saat grafik berat
    const kompres = ac.createDynamicsCompressor(); kompres.connect(ac.destination);
    induk = kuat(1, kompres); latar = kuat(1, kompres);
    gema = ac.createConvolver();
    const n = ac.sampleRate * 2.4, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let x = 0; for (let i = 0; i < n; i++) { x += .22 * (Math.random() * 2 - 1 - x); d[i] = x * (1 - i / n) ** 3; } }
    gema.buffer = ir; gema.connect(kuat(.8, induk));
    laut = kuat(0, latar); derau().connect(filter("lowpass", 420, .4, laut));
    mesin = kuat(0, latar); const lp = filter("lowpass", 400, .7, mesin);
    mesinF = [110, 165].map(f => { const o = ac.createOscillator(); o.type = "triangle"; o.frequency.value = f; o.connect(lp); o.start(); return o; });
    setInterval(atur, 120);
  }
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden || bisu ? ac.suspend() : ac.resume(); });
  const aman = (fn, lama) => (...a) => { if (ac && !bisu) { if (lama) redam(lama); fn(...a); } };
  return {
    mulai,
    get bisu() { return bisu; },
    ganti() { bisu = !bisu; try { localStorage.setItem("palung-bisu", bisu ? "1" : "0"); } catch {} if (bisu) ac?.suspend(); else mulai(); },
    benar: aman(tingkat => [ // satu bunyi khas untuk tiap kelangkaan
      () => { nada(320, 640, .14, .34, { basah: .25 }); nada(523.3, 523.3, .4, .2, { tunda: .1, type: "triangle", basah: .3 }); }, // sering: satu gelembung pendek
      () => [523.3, 659.3].forEach((f, i) => { nada(f, f, .55, .15, { tunda: i * .13, basah: .5 }); nada(f * 4, f * 4, .09, .05, { tunda: i * .13 }); }), // umum: dua ketukan marimba
      () => [0, .34, .68].forEach((tunda, i) => { nada(1046.5, 1030, .9, .17 / (1 + i * 1.4), { tunda, basah: 1 }); nada(1568, 1550, .5, .06 / (1 + i * 1.4), { tunda, basah: 1 }); }), // jarang: sonar yang memantul
      () => { // langka: petikan harpa naik, ditutup akor
        [392, 493.9, 587.3, 784, 987.8, 1174.7].forEach((f, i) => nada(f, f, .8, .12, { tunda: i * .075, type: "triangle", basah: .8 }));
        [784, 987.8, 1174.7, 1568].forEach(f => nada(f, f * .998, 1.7, .07, { tunda: .5, basah: 1 })); nada(98, 96, 1.1, .2, { tunda: .5 });
        for (let i = 0; i < 12; i++) letup(.4 + Math.random(), .06);
      },
    ][tingkat](), 1.4),
    // Jawaban paling langka: dentuman palung, desir naik, rentetan nada, lalu lonceng. Tiap kali beruntun, nadanya naik.
    palung: aman(beruntun => {
      const f = 293.7 * 2 ** (Math.min(beruntun - 1, 6) * 2 / 12), t = ac.currentTime;
      nada(150, 36, 1, .5, { basah: .5 });
      nada(300, 60, .16, .16, { type: "triangle", basah: .2 });
      const s = derau(), g = kuat(0, induk), b = filter("bandpass", 300, 1.2, g);
      s.connect(b); b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(5200, t + .66);
      g.gain.linearRampToValueAtTime(.55, t + .6); g.gain.linearRampToValueAtTime(0, t + .74);
      s.onended = () => g.disconnect(); s.stop(t + .8);
      [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3].forEach((r, i) => nada(f * r, f * r, .3, .05 + i * .007, { tunda: .16 + i * .06, type: "triangle", basah: .7 }));
      [1, 3 / 2, 2, 5 / 2, 3].forEach((r, i) => { // lonceng penutup
        nada(f * r, f * r * .999, 2, .1, { tunda: .72 + i * .012, basah: 1 });
        nada(f * r * 2.76, f * r * 2.75, .5, .022, { tunda: .72 + i * .012, basah: 1 });
      });
      nada(f / 4, f / 4, 1.3, .28, { tunda: .72 });
      for (let i = 0; i < 12; i++) nada(f * [4, 5, 6, 8][i * 7 % 4], f * [4, 5, 6, 8][i * 7 % 4], .35, .03 * (1 - i / 14), { tunda: .95 + i * .085, basah: 1 });
      for (let i = 0; i < 18; i++) letup(.7 + Math.random() * 1.3, .06);
    }, 2.2),
    salah: aman(() => { nada(370, 311, .16, .24, { type: "triangle", basah: .2 }); nada(277, 220, .26, .26, { tunda: .13, type: "triangle", basah: .2 }); }, .5),
    habis: aman(() => { // dua klakson turun, lalu lambung berderit
      [[311, 0], [233, .24]].forEach(([f, tunda]) => { nada(f, f * .97, .34, .15, { tunda, type: "triangle" }); nada(f * 1.01, f * .98, .34, .1, { tunda, type: "triangle" }); });
      nada(120, 42, 1.3, .3, { tunda: .5, type: "triangle", basah: 1 });
    }, 1.5),
    detik: aman(() => nada(880, 860, .07, .05)),
  };
})();
