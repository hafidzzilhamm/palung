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
    benar: aman(tingkat => { // bunyi sonar; makin langka makin panjang nadanya
      [523.3, 659.3, 784, 987.8, 1318.5].slice(0, tingkat + 1).forEach((f, i) => nada(f, f * .995, 1.1, .11, { tunda: i * .1, basah: 1 }));
      for (let i = 0; i < 16; i++) letup(.2 + Math.random() * 1.2, .06);
    }),
    salah: aman(() => { nada(170, 105, .22, .22, { type: "triangle" }); nada(120, 80, .28, .2, { tunda: .1 }); }),
    habis: aman(() => { nada(300, 85, .9, .2, { type: "triangle", basah: 1 }); }),
    detik: aman(() => nada(880, 860, .07, .05)),
  };
})();
