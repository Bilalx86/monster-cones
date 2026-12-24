// Monster Cones: every balance number lives here.
// Tuned so an attentive player finishes in about 5 hours. simulate() at the bottom checks it.
const ECON = (() => {
  const TOTAL = 100000;          // grams in the warehouse
  const LEVELS = 50;             // bongs, and levels of each tolerance

  // Seconds each step of one cone takes.
  const STEP = { grab: 0.9, crush: 2.2, pack: 1.7, smoke: 3.1, exhale: 2.0, eat: 2.6 };

  const nice = g => g < 1 ? Math.round(g * 100) / 100 : g < 10 ? Math.round(g * 10) / 10 : Math.round(g);
  // Cone size: 0.1 g for the water bottle up to 100 g for the Monster Cone Ripper.
  const cone = Array.from({ length: LEVELS }, (_, i) => nice(0.1 * Math.pow(1000, i / (LEVELS - 1))));

  // Price of bong i, as a number of cones from the bong before it.
  const TUNE = { first: 5, last: 62, curve: 1.6, tolFirst: 0.5, tolLast: 800, high: 20, highTol: 30 };
  const round2 = n => {
    if (n < 10) return Math.round(n * 10) / 10;
    const p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / p) * p;
  };
  const bongCost = i => i === 0 ? 0
    : round2(cone[i - 1] * (TUNE.first + (TUNE.last - TUNE.first) * Math.pow((i - 1) / (LEVELS - 2), TUNE.curve)));

  // Tolerances start at level 1. This is the price to go from `level` to `level + 1`.
  const tolCost = level => round2(TUNE.tolFirst * Math.pow(TUNE.tolLast / TUNE.tolFirst, (level - 1) / (LEVELS - 2)));

  const hungerCap = level => 5 + level;                 // cones before you must eat
  // High runs from 0 to 100 and always drops 1 every second. At 100 you are too high until it falls to HIGH_OK.
  const HIGH_MAX = 100, HIGH_OK = 85, HIGH_FADE = 1;
  // More grams get you higher. Each tolerance level takes some of that away.
  const highGain = (g, level) => Math.min(HIGH_MAX, Math.round(10 * TUNE.high * Math.pow(g / 0.1, 0.4) / Math.pow(TUNE.highTol, (level - 1) / (LEVELS - 1))) / 10);

  const crew = [
    { name: 'Ahmad', price: 2, rate: 2, says: "oi i'm too fried surely get me ice cold water" },
    { name: 'Gabriel', price: 30, rate: 2.5, says: "mums soul i'm too fried surely have a mad feed" },
    { name: 'Jack', price: 500, rate: 3, says: 'oi surely rack me a 2 pack qm' }
  ];
  // Grams per minute one crew member smokes with bong i.
  const crewGpm = (w, i) => nice(cone[i] * crew[w].rate);

  // Plays the game with a sensible buyer. idle = seconds of human delay per cone.
  function simulate(idle = 2.5, walk = 11, trip = 12) {
    let t = 0, left = TOTAL, cash = 0, b = 0, hu = 1, hi = 1, hunger = 0, high = 0, n = 0, waits = 0;
    const hired = [false, false, false], log = [];
    const work = s => {
      const g = crew.reduce((a, _, w) => a + (hired[w] ? crewGpm(w, b) : 0), 0) * s / 60;
      const u = Math.min(left, g); left -= u; cash += u; t += s; high = Math.max(0, high - HIGH_FADE * s);
    };
    while (left > 1e-6 && t < 1e6) {
      work(STEP.grab + STEP.crush + STEP.pack + STEP.smoke + STEP.exhale + idle);
      const g = Math.min(left, cone[b]); left -= g; cash += g; n++; hunger++; high = Math.min(HIGH_MAX, high + highGain(g, hi));
      if (high >= HIGH_MAX) { work((HIGH_MAX - HIGH_OK) / HIGH_FADE); waits++; }
      if (hunger >= hungerCap(hu)) { work(walk + STEP.eat); hunger = 0; }
      let bought = false;
      for (let again = true; again;) {
        again = false;
        const w = hired.indexOf(false);
        if (w >= 0 && cash >= crew[w].price) { cash -= crew[w].price; hired[w] = true; log.push([crew[w].name, Math.round(t / 60)]); again = bought = true; continue; }
        const tol = Math.min(hu, hi), tc = tol < LEVELS ? tolCost(tol) : Infinity;
        const bc = b < LEVELS - 1 ? bongCost(b + 1) : Infinity;
        if (tc < bc * 0.35 && cash >= tc) { cash -= tc; hu <= hi ? hu++ : hi++; again = bought = true; continue; }
        if (cash >= bc) { cash -= bc; b++; if (b % 7 === 0) log.push(['bong ' + (b + 1), Math.round(t / 60), Math.round(TOTAL - left)]); again = bought = true; }
      }
      if (bought) work(trip); // walk to the computer and back
    }
    return { hours: +(t / 3600).toFixed(2), cones: n, waits, bong: b + 1, hunger: hu, high: hi, log };
  }

  return { TOTAL, LEVELS, STEP, TUNE, cone, bongCost, tolCost, hungerCap, highGain, HIGH_MAX, HIGH_OK, HIGH_FADE, crew, crewGpm, simulate };
})();
