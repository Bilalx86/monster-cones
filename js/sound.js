// Every sound is synthesised, so there are no audio files.
const SOUND = (() => {
  let ac, out, noise, on = true;
  const start = () => {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = on ? .7 : 0; out.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const h = ac.createOscillator(), g = ac.createGain(); h.frequency.value = 58; g.gain.value = .012; h.connect(g).connect(out); h.start(); // warehouse hum
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  };
  const hiss = (at, dur, freq, vol, type = 'bandpass', q = 1, to = freq) => {
    if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, dur * .3)); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02);
  };
  const tone = (at, dur, a, b, vol, type = 'sine') => {
    if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  };
  return {
    start,
    get on() { return on; }, set on(v) { on = v; if (out) out.gain.value = v ? .7 : 0; },
    grab() { hiss(.3, .18, 2600, .16); hiss(.45, .15, 3400, .12); },
    crush() { for (let i = 0; i < 9; i++) hiss(.45 + i * .155, .13, 1500 + (i % 2) * 900, .2, 'bandpass', 2.5); tone(1.85, .08, 900, 500, .12, 'triangle'); },
    pack() { [.25, .8, 1.35].forEach(t => { tone(t, .06, 420, 190, .2, 'triangle'); hiss(t, .1, 3000, .08); }); },
    smoke() { hiss(.38, .04, 5200, .4); hiss(.48, .04, 5200, .4); hiss(.55, 1.9, 700, .07, 'lowpass'); for (let i = 0; i < 38; i++) { const f = 130 + Math.random() * 190; tone(.65 + i * .05 + Math.random() * .03, .07, f, f * 1.9, .13); } hiss(2.5, .45, 900, .16, 'bandpass', .8, 2200); },
    exhale(big) { hiss(.05, 1.6, 1100, .15, 'bandpass', .7, 480); if (Math.random() < .14 + big * .25) this.cough(1.2); },
    cough(at = 0) { [0, .28, .5].forEach(t => { hiss(at + t, .16, 850, .4, 'bandpass', 1.2, 420); tone(at + t, .13, 210, 110, .16, 'sawtooth'); }); },
    eat() { [.55, 1.4, 2.2].forEach(t => { hiss(t, .1, 1900, .28); hiss(t + .15, .08, 1300, .2); hiss(t + .3, .08, 1500, .15); }); },
    buy() { [660, 880, 1320].forEach((f, i) => tone(i * .08, .22, f, f, .14, 'triangle')); },
    no() { tone(0, .14, 200, 130, .16, 'square'); },
    step() { hiss(0, .07, 300, .1, 'lowpass'); },
    door() { for (let i = 0; i < 24; i++) hiss(i * .13, .12, 500 + (i % 3) * 200, .22, 'bandpass', 3); }
  };
})();
