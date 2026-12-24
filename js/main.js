// Game state, controls, shop, saving and the frame loop.
{
const $ = id => document.getElementById(id), E = ECON, STEP = E.STEP;
const fmt = n => n < 100 ? n.toFixed(n < 10 ? 2 : 1) : Math.floor(n).toLocaleString('en-US');
const money = n => '$' + (n < 100 ? n.toFixed(2) : Math.floor(n).toLocaleString('en-US'));
const grams = g => (g < 1 ? g.toFixed(2).replace(/0$/, '') : String(g)) + ' g';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- state and saving ---------- */
const KEY = 'monster-cones-save';
const fresh = () => ({ v: 2, run: Date.now(), left: E.TOTAL, cash: 0, bong: 0, hunLv: 1, highLv: 1, hunger: 0, high: 0, lock: 0, crew: [false, false, false], time: 0, cones: 0, meals: 0, held: 'empty', done: false, sound: true });
let S = fresh(), blank = true, cloud = null, cloudBusy = false, cloudAt = 0;
const valid = d => d && typeof d.left === 'number' && Array.isArray(d.crew) && d.bong >= 0 && d.bong < E.LEVELS;
// Saves from before the 0 to 100 high meter counted high in cones.
const upgrade = d => d.v === 2 ? d : { ...d, v: 2, high: d.lock > 0 ? E.HIGH_MAX : Math.min(99, (d.high || 0) / (7 + (d.highLv || 1)) * 100), lock: d.lock > 0 ? 1 : 0 };
// The newest game wins. In the same game, the one that has been played longer wins.
const newer = (a, b) => a.run !== b.run ? a.run > b.run : a.time > b.time;
const load = d => { S = { ...fresh(), ...upgrade(d), crew: [...d.crew] }; if (world) applyState(); };
try { const d = JSON.parse(localStorage.getItem(KEY)); if (valid(d)) { S = { ...fresh(), ...upgrade(d) }; blank = false; } } catch (e) {}
function save(force) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (cloud && !cloudBusy && started && (force || performance.now() - cloudAt > 20000)) {
    cloudBusy = true; cloudAt = performance.now(); cloud.set({ ...S }).catch(() => {}).finally(() => cloudBusy = false);
  }
}
async function openCloud() {
  if (!window.claude || !claude.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc('data/users/' + id + '/monster-cones'), snap = await doc.get();
    if (snap.exists) { const d = snap.data(); if (valid(d) && (blank || S.time < 5 ? d.time > S.time : newer(d, S))) { load(d); toast('Welcome back', 'Loaded your saved game'); } }
    else if (snap.metadata && snap.metadata.fromCache) return;
    cloud = doc; $('saveNote').textContent = 'Your game also saves to your Claude account, so you can carry on from another device.'; titleText();
  } catch (e) {}
}

/* ---------- 3D setup ---------- */
let world, hands, started = false, panel = null;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, .08, 80), env = makeEnv(renderer);
scene.environment = env; scene.background = new THREE.Color('#5f6f66'); scene.fog = new THREE.FogExp2('#8c978a', .012);
world = new World(scene); hands = new Hands(env, world.budGeo, world.budMat);
const me = { p: new THREE.Vector3(2, 1.65, 10), yaw: .12, pitch: -.02, walk: 0, v: new THREE.Vector2() };
cam.rotation.order = 'YXZ';
let dpr = Math.min(devicePixelRatio || 1, 1.75), baseFov = 70, haze = 0;
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; baseFov = w < h ? 78 : 62; cam.fov = baseFov; cam.updateProjectionMatrix();
  hands.resize(w / h, h * dpr); world.puffs.m.uniforms.k.value = h * dpr / (2 * Math.tan(baseFov * Math.PI / 360));
}
addEventListener('resize', resize);

function applyState() {
  world.setPile(S.left / E.TOTAL, true); world.board(S.left); world.setTier(S.bong); hands.setBong(S.bong); world.workers.forEach((w, i) => w.hired = S.crew[i]); SOUND.on = S.sound !== false; world.setDoor(S.done ? 1 : 0); tags(); titleText();
}
const tags = () => world.workers.forEach((w, i) => w.label(E.crew[i].name, S.crew[i] ? E.crewGpm(i, S.bong) + ' g/min' : 'Hire on the computer'));

/* ---------- actions ---------- */
let phase = null, pt = 0, holding = false, tap = false, lastGrab = null;
const capH = () => E.hungerCap(S.hunLv), wait = () => Math.max(1, Math.ceil((S.high - E.HIGH_OK) / E.HIGH_FADE));
const near = p => Math.hypot(me.p.x - p.x, me.p.z - p.z);
const atPile = () => S.left > 0 && Math.hypot(me.p.x, me.p.z + 9) < world.pileR + 2.1;
const atFridge = () => near(world.fridgePos) < 2.7;
const atPC = () => near(world.pcPos) < 2.1;

// What the round button does right now.
function action() {
  if (S.left <= 0) return { t: 'Done', off: 1 };
  const eat = atFridge() && S.hunger > 0;
  if (atPC() && !(eat && near(world.fridgePos) < near(world.pcPos))) return { t: 'Use', s: 'computer', once: 1, go: () => open('shop') };
  if (eat) return { t: 'Eat', go: () => begin('eat') };
  if (S.held === 'empty') return atPile() ? { t: 'Grab weed', go: () => begin('grab') } : { t: 'Grab weed', s: 'at the pile', off: 1, why: 'Walk up to the weed pile first' };
  if (S.held === 'bud') return { t: 'Crush', go: () => begin('crush') };
  if (S.held === 'ground') return { t: 'Pack cone', go: () => begin('pack') };
  if (S.hunger >= capH()) return { t: 'Too hungry', s: 'eat first', off: 1, why: 'You have the munchies. Get food from the fridge' };
  if (S.lock > 0) return { t: 'Too high', s: wait() + ' s', off: 1, why: 'You are too high. Wait to come down' };
  return { t: 'Smoke', s: grams(Math.min(S.left, E.cone[S.bong])), go: () => begin('smoke') };
}
function begin(p) { phase = p; pt = 0; if (p !== 'exhale') SOUND[p](); else SOUND.exhale(S.bong / 49); if (p === 'eat') { hands.foodI = S.meals % hands.foods.length; world.fridgeWant = 1; } }
function finish() {
  const p = phase; phase = null;
  if (p === 'grab') S.held = 'bud'; else if (p === 'crush') S.held = 'ground'; else if (p === 'pack') S.held = 'packed';
  else if (p === 'eat') { S.hunger = 0; S.meals++; world.fridgeWant = 0; }
  else if (p === 'smoke') {
    const g = Math.min(S.left, E.cone[S.bong]); smokeGrams(g); S.held = 'empty'; S.cones++; S.hunger = Math.min(capH(), S.hunger + 1); S.high = Math.min(E.HIGH_MAX, S.high + E.highGain(g, S.highLv));
    if (S.high >= E.HIGH_MAX) S.lock = 1;
    gain('+' + money(g)); begin('exhale');
  }
  save();
}
function smokeGrams(g) {
  g = Math.min(g, S.left); S.left -= g; S.cash += g; if (S.left < 1e-4) { S.left = 0; }
  if (S.left === 0 && !S.done) { S.done = true; holding = false; ending(); }
}
function hire(i) { const c = E.crew[i]; if (S.crew[i] || S.cash < c.price) return SOUND.no(); S.cash -= c.price; S.crew[i] = true; world.workers[i].hired = true; tags(); SOUND.buy(); toast(c.name + ' joined your crew', E.crewGpm(i, S.bong) + ' g/min'); save(true); }
function buyBong() { const i = S.bong + 1, c = E.bongCost(i); if (i >= E.LEVELS || S.cash < c) return SOUND.no(); S.cash -= c; S.bong = i; hands.setBong(i); world.setTier(i); tags(); SOUND.buy(); toast(i === 49 ? 'The final bong' : 'New bong', BONGS.LIST[i].name, thumb(i)); save(true); }
function buyTol(k) { const lv = S[k], c = E.tolCost(lv); if (lv >= E.LEVELS || S.cash < c) return SOUND.no(); S.cash -= c; S[k]++; SOUND.buy(); save(); }

/* ---------- ending ---------- */
let doorT = -1;
function ending() { doorT = 0; SOUND.door(); hint('The door is opening'); }
function showEnd() { hint(''); $('endT').textContent = `You smoked 100,000 grams in ${clock(S.time)}. ${S.cones.toLocaleString('en-US')} cones were yours and you ate ${S.meals.toLocaleString('en-US')} meals.`; $('end').hidden = false; }
$('again').onclick = () => { $('end').hidden = true; newGame(); };
$('stay').onclick = () => { $('end').hidden = true; me.p.set(0, 1.65, 12); me.yaw = Math.PI; me.pitch = 0; };
const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : `${m} min`; };

/* ---------- small messages ---------- */
let toastT = 0;
function toast(a, b, img) { const t = $('toast'); t.textContent = ''; if (img) { const i = new Image(); i.src = img; i.alt = ''; t.append(i); } t.append(a); const s = document.createElement('strong'); s.textContent = b; t.append(s); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2300); }
function gain(t) { const g = $('gain'); g.textContent = t; g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); }
let hintText = null; function hint(t) { if (t === hintText) return; hintText = t; $('hint').style.opacity = t ? 1 : 0; if (t) $('hint').textContent = t; }

/* ---------- controls ---------- */
const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 };
const view = $('view'), SE = $('stick'), act = $('act');
view.addEventListener('pointerdown', e => {
  if (!started || panel) return; try { view.setPointerCapture(e.pointerId); } catch (x) {}
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; SE.classList.add('live', 'float'); SE.style.left = e.clientX + 'px'; SE.style.top = e.clientY + 'px'; }
  else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
});
// Grabbing the joystick itself keeps it in place. Touching elsewhere on the left brings it to the thumb.
const knob = SE.querySelector('i');
function push(e) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; stick.x = l < .12 ? 0 : x; stick.y = l < .12 ? 0 : y; }
SE.addEventListener('pointerdown', e => {
  if (!started || panel || stick.id !== null) return; e.preventDefault(); try { SE.setPointerCapture(e.pointerId); } catch (x) {}
  const r = SE.getBoundingClientRect(); stick.id = e.pointerId; stick.ox = r.left + r.width / 2; stick.oy = r.top + r.height / 2; SE.classList.add('live'); push(e);
});
SE.addEventListener('pointermove', e => { if (e.pointerId === stick.id) push(e); });
view.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) push(e);
  else if (e.pointerId === look.id) { const k = .0052; me.yaw -= (e.clientX - look.x) * k; me.pitch = Math.max(-1.25, Math.min(1.25, me.pitch - (e.clientY - look.y) * k)); look.x = e.clientX; look.y = e.clientY; }
});
const release = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; SE.classList.remove('live', 'float'); SE.style.left = SE.style.top = ''; knob.style.transform = ''; } if (e.pointerId === look.id) look.id = null; };
for (const t of [view, SE]) for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) t.addEventListener(k, release);
const press = () => { if (panel || !started) return; SOUND.start(); holding = tap = true; act.classList.add('press'); }, lift = () => { holding = false; act.classList.remove('press'); };
act.addEventListener('pointerdown', e => { e.preventDefault(); try { act.setPointerCapture(e.pointerId); } catch (x) {} press(); });
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) act.addEventListener(k, lift);
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.id === 'saveCode') return; if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; } keys[e.code] = 1; if (!started) return; if (e.code === 'Escape' && panel) return close(); if ((e.code === 'Space' || e.code === 'KeyE') && !panel) { e.preventDefault(); press(); } if (e.code === 'KeyB') panel ? close() : atPC() && S.left > 0 && open('shop'); });
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'Space' || e.code === 'KeyE') { if (!panel && started) e.preventDefault(); lift(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; lift(); });

/* ---------- shop ---------- */
let tab = null, thumbs = {}, studio = null, want = [], shopKey = '';
function thumb(i) {
  if (thumbs[i]) return thumbs[i];
  try {
    if (!studio) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(168, 196, false); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); s.environment = makeEnv(r); s.add(new THREE.HemisphereLight('#fff', '#8a7a60', 1.6)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(1, 2, 2); s.add(l); studio = { r, s, c: new THREE.PerspectiveCamera(26, 168 / 196, .1, 10) }; }
    const b = BONGS.build(i), H = b.userData.H; b.userData.set(1, 0, 0, 0); b.rotation.y = -.25; studio.s.add(b); const D = Math.max(H, .42) * 2.75; studio.c.position.set(.03, H * .5 + D * .16, D); studio.c.lookAt(.03, H * .49, 0); studio.r.render(studio.s, studio.c);
    thumbs[i] = studio.r.domElement.toDataURL(); studio.s.remove(b); BONGS.dispose(b);
  } catch (e) { thumbs[i] = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; }
  return thumbs[i];
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
function buyBtn(cost, fn) { const b = el('button', 'buy num', money(cost).replace('.00', '')); b.dataset.cost = cost; b.disabled = S.cash < cost; b.onclick = () => { SOUND.start(); fn(); drawShop(); }; return b; }
function drawShop() {
  const L = $('shopList'), keep = L.scrollTop, same = shopKey === tab; shopKey = tab; L.textContent = ''; want = [];
  document.querySelectorAll('.task [data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  $('win').hidden = !tab; $('wall').src = thumb(S.bong); $('wallT').textContent = BONGS.LIST[S.bong].name; if (!tab) return;
  $('winT').textContent = { bongs: 'Bong Shop', body: 'Tolerance', crew: 'Crew' }[tab]; $('winF').textContent = { bongs: `${S.bong + 1} of 50 bongs owned`, body: `Hunger ${S.hunLv} of 50, high ${S.highLv} of 50`, crew: `${S.crew.filter(Boolean).length} of 3 hired` }[tab];
  if (tab === 'bongs') {
    BONGS.LIST.forEach((d, i) => {
      const r = el('div', 'row' + (i === S.bong + 1 ? ' next' : i > S.bong ? ' lock' : '')), im = el(thumbs[i] ? 'img' : 'div', 'ph'); if (thumbs[i]) { im.src = thumbs[i]; im.alt = ''; } else want.push([i, im]);
      const m = el('div'); m.append(el('h3', '', `${i + 1}. ${d.name}`), el('p', '', `${grams(E.cone[i])} cone`), el('p', '', 'Crew: ' + E.crew.map((_, w) => E.crewGpm(w, i)).join(', ') + ' g/min'));
      r.append(im, m, i < S.bong ? el('span', 'own', 'Owned') : i === S.bong ? el('span', 'own', 'In use') : i === S.bong + 1 ? buyBtn(E.bongCost(i), buyBong) : el('span', 'num', money(E.bongCost(i)).replace('.00', ''))); if (i === S.bong + 1 || (i === 49 && S.bong === 49)) r.id = 'nextRow'; L.append(r);
    });
    want.sort((a, b) => Math.abs(a[0] - S.bong - 1) - Math.abs(b[0] - S.bong - 1));
  } else if (tab === 'body') {
    [['hunLv', 'Hunger tolerance', 'var(--orange)', l => `${E.hungerCap(l)} cones before you need to eat`], ['highLv', 'High tolerance', 'var(--violet)', l => `Your ${grams(E.cone[S.bong])} cone adds ${E.highGain(E.cone[S.bong], l)} high`]].forEach(([k, n, c, f]) => {
      const l = S[k], r = el('div', 'row two'), m = el('div'), p = el('div', 'pip'), b = el('b'); b.style.cssText = `width:${l * 2}%;background:${c}`; p.append(b);
      m.append(el('h3', '', `${n}, level ${l} of 50`), el('p', '', f(l))); if (l < 50) m.append(el('p', '', 'Next: ' + f(l + 1))); m.append(p); r.append(m, l < 50 ? buyBtn(E.tolCost(l), () => buyTol(k)) : el('span', 'own', 'Max')); L.append(r);
    });
  } else E.crew.forEach((c, i) => {
    const r = el('div', 'row two'), m = el('div'); m.append(el('h3', '', c.name), el('p', '', S.crew[i] ? `Smoking ${E.crewGpm(i, S.bong)} g/min` : `Would smoke ${E.crewGpm(i, S.bong)} g/min with your bong`), el('p', '', 'Gets every bong you unlock. Never hungry, never too high.')); r.append(m, S.crew[i] ? el('span', 'own', 'Hired') : buyBtn(c.price, () => hire(i))); L.append(r);
  });
  if (same) L.scrollTop = keep; else { const n = $('nextRow'); if (n) L.scrollTop = Math.max(0, n.offsetTop - L.offsetTop - 110); }
}
function open(id) { panel = id; lift(); $(id).hidden = false; if (id === 'shop') { shopKey = ''; drawShop(); } else if (id === 'menu') menuText(); }
function close() { $(panel).hidden = true; panel = null; if (started) save(); }
$('tutBtn').onclick = () => open('tut'); $('tutBtn2').onclick = () => { close(); open('tut'); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = close); document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { SOUND.start(); tab = tab === b.dataset.tab ? null : b.dataset.tab; drawShop(); }); $('winX').onclick = () => { tab = null; drawShop(); };
let guide = 0; $('cash').onclick = () => { guide = performance.now() + 9000; }; $('menuBtn').onclick = () => open('menu');
function menuText() { $('sndBtn').textContent = S.sound ? 'Sound is on' : 'Sound is off'; $('record').textContent = `Played ${clock(S.time)}. ${S.cones.toLocaleString('en-US')} cones smoked, ${S.meals.toLocaleString('en-US')} meals eaten.`; $('wipe').className = 'menu-btn'; $('wipe').textContent = 'Start a new game'; if (!$('saveNote').textContent) $('saveNote').textContent = 'Your game saves on this device by itself.'; }
$('sndBtn').onclick = () => { S.sound = !S.sound; SOUND.on = S.sound; menuText(); };
$('wipe').onclick = () => { const w = $('wipe'); if (!w.classList.contains('sure')) { w.classList.add('sure'); w.textContent = 'Tap again to erase this game'; return; } newGame(); close(); };
function newGame() { S = { ...fresh(), sound: S.sound }; blank = false; phase = null; doorT = -1; haze = 0; hint(''); me.p.set(2, 1.65, 10); me.yaw = .12; me.pitch = 0; applyState(); save(true); }

/* ---------- moving a save ---------- */
$('copySave').onclick = async () => {
  const code = btoa(JSON.stringify(S)), box = $('saveCode'), b = $('copySave'); box.value = code;
  try { await navigator.clipboard.writeText(code); b.textContent = 'Copied'; } catch (e) { box.focus(); box.select(); b.textContent = 'Select the code below and copy it'; }
  setTimeout(() => b.textContent = 'Copy save code', 2500);
};
$('useSave').onclick = () => {
  const b = $('useSave'); let d = null; try { d = JSON.parse(atob($('saveCode').value.trim())); } catch (e) {}
  const num = k => Number.isFinite(d[k]) && d[k] >= 0;
  if (!valid(d) || !['left', 'cash', 'bong', 'hunLv', 'highLv', 'hunger', 'high', 'lock', 'time', 'cones', 'meals'].every(num)) { b.textContent = 'That code does not work'; setTimeout(() => b.textContent = 'Load this code', 2500); return; }
  phase = null; doorT = -1; blank = false; load({ ...d, run: Date.now() }); $('saveCode').value = ''; close(); save(true); toast('Save loaded', fmt(S.left) + ' g left');
};

// Home screen install and offline play, on its own address only.
if ('serviceWorker' in navigator && /(^|\.)github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- title ---------- */
function titleText() { $('sub').textContent = S.time > 5 ? `${fmt(S.left)} g left, bong ${S.bong + 1} of 50` : ''; }
$('playBtn').onclick = () => { SOUND.start(); started = true; $('title').hidden = true; $('play').hidden = false; me.p.set(2, 1.65, 10); me.yaw = .12; me.pitch = -.02; if (S.done) showEnd(); else if (!S.cones && S.time < 5) open('tut'); };

/* ---------- frame loop ---------- */
const pct = (id, v, max, text) => { const b = $(id); b.querySelector('b').style.width = Math.min(100, v / max * 100) + '%'; b.lastElementChild.textContent = text; };
let last = performance.now(), time = 0, uiT = 0, saveT = 0, slow = 0, frames = 0, stepN = 0, fwd = new THREE.Vector3();
function tick(dt) {
  time += dt;
  if (started) {
    if (!S.done) S.time += dt;
    // crew
    let gpm = 0; S.crew.forEach((h, i) => { if (h) gpm += E.crewGpm(i, S.bong); }); if (gpm && S.left > 0) smokeGrams(gpm * dt / 60);
    // high wears off
    S.high = Math.max(0, S.high - E.HIGH_FADE * dt); if (S.high <= E.HIGH_OK) S.lock = 0;
    // walking
    let x = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = stick.y + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    if (panel || !$('end').hidden) x = y = 0; const e = 1 - Math.exp(-dt * 12); me.v.x += (x - me.v.x) * e; me.v.y += (y - me.v.y) * e;
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), sp = 4.6 * dt; me.p.x += (me.v.x * c + me.v.y * s) * sp; me.p.z += (-me.v.x * s + me.v.y * c) * sp; world.collide(me.p);
    const mv = me.v.length(); me.walk += mv * dt * 7; if (Math.floor(me.walk / Math.PI) !== stepN) { stepN = Math.floor(me.walk / Math.PI); if (mv > .3) SOUND.step(); }
    // the cone in hand
    if (phase) { pt += dt / STEP[phase]; if (phase === 'exhale') { if (pt < .62) exhale(dt); } if (pt >= 1) finish(); tap = tap && !!phase && phase !== 'exhale' ? tap : tap; }
    if (!phase && (holding || tap) && !panel) { const a = action(); if (a.go && !a.off) { a.go(); if (a.once) holding = false; } else if (tap) { SOUND.no(); if (a.why) hint(a.why); } tap = false; }
    if (doorT >= 0) { doorT += dt; world.setDoor(Math.min(1, doorT / 3.4)); me.yaw += Math.atan2(Math.sin(Math.PI - me.yaw), Math.cos(Math.PI - me.yaw)) * Math.min(1, dt * 2); $('fade').style.opacity = Math.max(0, Math.min(1, (doorT - 3.6) / 1.4)); if (doorT > 5.2) { doorT = -1; $('fade').style.opacity = 0; showEnd(); save(true); } }
  }
  const k = S.high / E.HIGH_MAX, sw = calm || !started ? 0 : k * k;
  if (started) {
    cam.position.copy(me.p); cam.position.y += Math.sin(me.walk * 2) * .035; cam.rotation.set(me.pitch + Math.sin(time * .9) * .025 * sw, me.yaw + Math.sin(time * .7) * .03 * sw, Math.sin(time * .55) * .06 * sw);
    const f = baseFov + Math.sin(time * 1.1) * 5 * sw; if (Math.abs(f - cam.fov) > .02) { cam.fov = f; cam.updateProjectionMatrix(); }
  } else { const a = Math.sin(time * .08) * .45; cam.position.set(Math.sin(a) * 15, 3.1, -9 + Math.cos(a) * 17); cam.lookAt(0, 2.7, -9); }
  haze = Math.max(0, haze - dt * .02); scene.fog.density = .012 + haze * .03;
  world.update(dt, time); if (started) hands.update(phase === 'exhale' ? null : phase, pt, S.held, time, dt, me.walk);
}
function exhale(dt) {
  const big = S.bong / 49, n = dt * (26 + big * 22); cam.getWorldDirection(fwd); haze = Math.min(1, haze + dt * (.05 + big * .2));
  for (let i = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i--;) { const v = 2.3 + Math.random() * 1.5, j = () => (Math.random() - .5) * .55; world.puffs.emit(cam.position.x + fwd.x * .55, cam.position.y - .16 + fwd.y * .55, cam.position.z + fwd.z * .55, fwd.x * v + j(), fwd.y * v + j() * .7, fwd.z * v + j(), .22, 1.5 + big * 2.2, 2.8 + big * 2.4, .85); }
}
// Hired crew talk when you stand in front of them.
let talker = -1; const sayAt = new THREE.Vector3(), SAY = $('say');
function talk() {
  let i = -1, d = 2.4; if (!panel && !S.done) world.workers.forEach((w, k) => { const n = near(w.pos); if (S.crew[k] && n < d) { d = n; i = k; } });
  if (i >= 0) { const w = world.workers[i]; cam.updateMatrixWorld(); sayAt.set(0, 1.9, .05); w.g.localToWorld(sayAt).project(cam); if (sayAt.z > 1 || Math.abs(sayAt.x) > 1.1) i = -1; }
  if (i !== talker) { if (talker >= 0) world.workers[talker].label.tag.visible = true; talker = i; SAY.hidden = i < 0; if (i >= 0) { SAY.textContent = E.crew[i].says; world.workers[i].label.tag.visible = false; } }
  if (i < 0) return;
  const bw = SAY.offsetWidth, bh = SAY.offsetHeight, x = (sayAt.x + 1) / 2 * innerWidth, y = (1 - sayAt.y) / 2 * innerHeight, l = Math.max(innerHeight < 480 ? 252 : 10, Math.min(innerWidth - bw - 10, x - bw / 2)), t = Math.max(innerHeight < 480 ? 12 : 112, Math.min(innerHeight - bh - 20, y - bh - 16));
  SAY.style.transform = `translate(${l}px,${t}px)`; SAY.style.setProperty('--tail', Math.max(26, Math.min(bw - 26, x - l)) + 'px');
}
function ui() {
  world.board(S.left); world.setPile(S.left / E.TOTAL); if (world.shadowDirty) { world.shadowDirty = false; renderer.shadowMap.needsUpdate = true; }
  if (!started) return;
  $('left').firstChild.nodeValue = (S.left < 1000 ? S.left.toFixed(1) : Math.ceil(S.left).toLocaleString('en-US')) + ' '; $('cash').textContent = money(S.cash);
  pct('hb', S.hunger, capH(), `${S.hunger}/${capH()}`); pct('gb', S.high, E.HIGH_MAX, Math.round(S.high)); $('haze').style.opacity = Math.pow(S.high / E.HIGH_MAX, 2) * .8;
  const a = action(), busy = phase && phase !== 'exhale', T = $('actT'), label = busy ? { grab: 'Grabbing', crush: 'Crushing', pack: 'Packing', smoke: 'Ripping', eat: 'Eating' }[phase] : a.t, sub = busy ? '' : a.s || '', key = label + sub;
  if (T.dataset.k !== key) { T.dataset.k = key; T.textContent = label; if (sub) T.append(el('small', 'num', sub)); } act.classList.toggle('off', !busy && !!a.off);
  // guidance
  const starving = S.hunger >= capH(), next = S.bong < 49 && S.cash >= E.bongCost(S.bong + 1), A = world.arrow; let to = null, h = '';
  if (S.left > 0 && !phase) {
    if (starving && !atFridge()) { to = 'f'; h = 'You have the munchies. Go to the fridge'; }
    else if (performance.now() < guide && !atPC()) { to = 'c'; h = 'Upgrades are on the computer, next to the fridge'; }
    else if (next && S.bong < 4 && S.held === 'empty' && !atPC()) { to = 'c'; h = 'You can afford a new bong. Go to the computer'; } else if (S.lock > 0) h = `Too high to smoke. ${wait()} s to come down`;
    else if (atPC() && S.bong < 2) h = 'Tap the button to use the computer';
    else if (S.held === 'empty' && !atPile() && !atFridge()) { to = 'p'; if (S.cones < 3) h = 'Walk up to the weed pile. Push the joystick to walk, drag the right side to look'; }
    else if (S.cones < 2) h = { empty: 'Tap the button to grab a bud', bud: 'Now crush it', ground: 'Pack the cone', packed: 'Smoke it' }[S.held];
  }
  if (S.left > 0) hint(talker < 0 ? h : ''); $('cash').style.background = next ? 'var(--lime)' : ''; $('cash').style.color = next ? '#13230f' : ''; world.pcScreen(next); world.pcLabel.tag.visible = near(world.pcPos) > 2.4;
  A.visible = !!to; if (to === 'f') { A.position.x = -12; A.position.z = 4; A.userData.y = 2.9; } else if (to === 'c') { A.position.x = -12; A.position.z = .2; A.userData.y = 3; } else if (to) { A.position.x = 0; A.position.z = -9; A.userData.y = 5.4 * world.ps + 1.1; }
  if (panel === 'shop') { $('shopCash').textContent = money(S.cash); document.querySelectorAll('.buy').forEach(b => b.disabled = S.cash < +b.dataset.cost); const L = $('shopList'), mid = L.scrollTop + L.clientHeight / 2; want.sort((a, b) => Math.abs(a[1].parentNode.offsetTop - L.offsetTop - mid) - Math.abs(b[1].parentNode.offsetTop - L.offsetTop - mid)); const w = want.shift(); if (w && w[1].isConnected) { const i = el('img', 'ph'); i.alt = ''; i.src = thumb(w[0]); w[1].replaceWith(i); } }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(.1, Math.max(0, raw)); tick(dt); if (started) talk();
  if ((uiT += dt) > .09) { uiT = 0; ui(); } if (started && (saveT += dt) > 3) { saveT = 0; save(); }
  // Drop resolution if the phone cannot keep up.
  if (!document.hidden && raw < .3) { slow += raw; if (++frames >= 90) { if (slow / frames > .027 && dpr > .8) { dpr = Math.max(.8, dpr * .82); resize(); } slow = frames = 0; } }
  if (panel) return;
  renderer.clear(); renderer.render(scene, cam); if (started && !S.done) { renderer.clearDepth(); renderer.render(hands.scene, hands.cam); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); lift(); } last = performance.now(); }); addEventListener('pagehide', () => save(true));

resize(); applyState(); ui(); requestAnimationFrame(frame); $('playBtn').disabled = false; $('playBtn').textContent = 'Play'; openCloud();
if (document.fonts) document.fonts.ready.then(() => { world.shown = null; world.workers.forEach(w => w.label.k = null); world.pcLabel.k = world.pcReady = null; tags(); });
// For testing from the console: MC.S is the save, MC.tick(dt) steps the game.
window.MC = { get S() { return S; }, me, world, hands, tick, ui, begin, applyState, thumb, buyBong, buyTol, hire, cam, renderer, scene, get phase() { return phase; }, get pt() { return pt; }, set pt(v) { pt = v; } };
}
