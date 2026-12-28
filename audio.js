// Semua suara dibuat langsung oleh browser (Web Audio), jadi tidak ada file audio yang diunduh.
const suara = (() => {
  let ac, induk, laut, saring, mesin, mesinF, dengung, ombak, gema, nanti = 0;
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
  function nada(f0, f1, lama, v, { tunda = 0, type = "sine", basah = .6 } = {}) {
    const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + lama);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g); g.connect(induk); const k = kuat(basah, gema); g.connect(k);
    o.onended = () => { g.disconnect(); k.disconnect(); }; o.start(t); o.stop(t + lama + .05);
  }
  const letup = (tunda = 0, v = .05) => { const f = 260 + Math.random() * 700; nada(f, f * 2.1, .05 + Math.random() * .08, v * (.3 + Math.random()), { tunda, basah: .3 }); };
  function atur() {
    if (!ac || ac.state !== "running") return;
    const t = ac.currentTime, d = (window.kedalamanKini ?? window.kedalaman ?? 0) / 7000, c = window.lajuSelam || 0;
    saring.frequency.setTargetAtTime(150 + 750 * Math.exp(-d * 5), t, .4); // makin dalam makin teredam
    laut.gain.setTargetAtTime(.5 + .25 * d, t, .5);
    ombak.gain.setTargetAtTime(.22 * Math.exp(-d * 45), t, .5);
    dengung.gain.setTargetAtTime(.015 + .10 * d, t, .8);
    mesin.gain.setTargetAtTime(.022 + .10 * c, t, .25);
    mesinF.forEach((o, i) => o.frequency.setTargetAtTime([46, 69.3, 92.6][i] * (1 + c * .55), t, .35));
    if (t > nanti) { const n = 2 + Math.floor(Math.random() * 5 + c * 8); for (let i = 0; i < n; i++) letup(i * .05 + Math.random() * .12); nanti = t + (c > .15 ? .3 : 1.6 + Math.random() * 3.5); }
  }
  function mulai() { // harus dipanggil dari sentuhan pemain; browser melarang suara otomatis
    if (ac) { if (!bisu && !document.hidden) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || bisu) return;
    ac = new AC();
    const kompres = ac.createDynamicsCompressor(); kompres.connect(ac.destination);
    induk = kuat(.75, kompres);
    gema = ac.createConvolver();
    const n = ac.sampleRate * 2.4, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let x = 0; for (let i = 0; i < n; i++) { x += .22 * (Math.random() * 2 - 1 - x); d[i] = x * (1 - i / n) ** 3; } }
    gema.buffer = ir; gema.connect(kuat(.8, induk));
    laut = kuat(.5, induk); saring = filter("lowpass", 800, .4, laut); derau().connect(saring);
    ombak = kuat(0, induk); const pasang = kuat(.6, ombak), lfo = ac.createOscillator(); lfo.frequency.value = .13; lfo.connect(kuat(.4, pasang.gain)); lfo.start();
    derau().connect(filter("bandpass", 900, .5, pasang));
    dengung = kuat(0, induk); for (const f of [38, 38.4, 57.2]) { const o = ac.createOscillator(); o.frequency.value = f; o.connect(dengung); o.start(); }
    mesin = kuat(0, induk); const lp = filter("lowpass", 240, 1, mesin);
    mesinF = [46, 69.3, 92.6].map((f, i) => { const o = ac.createOscillator(); o.type = i ? "triangle" : "sawtooth"; o.frequency.value = f; o.connect(lp); o.start(); return o; });
    setInterval(atur, 120);
  }
  document.addEventListener("visibilitychange", () => { if (ac) document.hidden || bisu ? ac.suspend() : ac.resume(); });
  const aman = fn => (...a) => { if (ac && !bisu) fn(...a); };
  return {
    mulai,
    get bisu() { return bisu; },
    ganti() { bisu = !bisu; try { localStorage.setItem("palung-bisu", bisu ? "1" : "0"); } catch {} if (bisu) ac?.suspend(); else mulai(); },
    benar: aman(tingkat => [ // satu bunyi khas untuk tiap kelangkaan
      () => { nada(210, 430, .13, .26, { basah: .25 }); nada(392, 390, .3, .09, { tunda: .1, type: "triangle", basah: .3 }); }, // sering: satu gelembung pendek
      () => [523.3, 659.3].forEach((f, i) => { nada(f, f, .55, .15, { tunda: i * .13, basah: .5 }); nada(f * 4, f * 4, .09, .05, { tunda: i * .13 }); }), // umum: dua ketukan marimba
      () => [0, .34, .68].forEach((tunda, i) => { nada(1046.5, 1030, .9, .17 / (1 + i * 1.4), { tunda, basah: 1 }); nada(1568, 1550, .5, .06 / (1 + i * 1.4), { tunda, basah: 1 }); }), // jarang: sonar yang memantul
      () => { // langka: petikan harpa naik, ditutup akor
        [392, 493.9, 587.3, 784, 987.8, 1174.7].forEach((f, i) => nada(f, f, .8, .12, { tunda: i * .075, type: "triangle", basah: .8 }));
        [784, 987.8, 1174.7, 1568].forEach(f => nada(f, f * .998, 1.7, .07, { tunda: .5, basah: 1 })); nada(98, 96, 1.1, .2, { tunda: .5 });
        for (let i = 0; i < 12; i++) letup(.4 + Math.random(), .06);
      },
    ][tingkat]()),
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
    }),
    salah: aman(() => { nada(170, 105, .22, .22, { type: "triangle" }); nada(120, 80, .28, .2, { tunda: .1 }); }),
    habis: aman(() => { // dua klakson turun, lalu lambung berderit
      [[311, 0], [233, .24]].forEach(([f, tunda]) => { nada(f, f * .97, .34, .15, { tunda, type: "triangle" }); nada(f * 1.01, f * .98, .34, .1, { tunda, type: "triangle" }); });
      nada(120, 42, 1.3, .3, { tunda: .5, type: "triangle", basah: 1 });
    }),
    detik: aman(() => nada(880, 860, .07, .05)),
  };
})();
