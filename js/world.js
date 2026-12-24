// The warehouse: room, weed pile, fridge, crew, smoke.
const ROOM = { x: 13, z: 20, h: 10 };

function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}

// Soft reflections for glass and metal.
function makeEnv(renderer) {
  const t = canvasTex(256, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dfe9e4'); g.addColorStop(.45, '#6d7a72'); g.addColorStop(1, '#2b241c');
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff';
    [20, 90, 160, 220].forEach(x => c.fillRect(x, 18, 24, 26)); c.fillStyle = '#ffb35c'; c.fillRect(120, 50, 18, 12);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  const p = new THREE.PMREMGenerator(renderer), r = p.fromEquirectangular(t).texture; p.dispose(); return r;
}

// All smoke is one draw call of soft points.
class Puffs {
  constructor(scene, n) {
    this.n = n; this.i = 0; this.live = [];
    const g = this.g = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 3); this.s = new Float32Array(n); this.a = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('sz', new THREE.BufferAttribute(this.s, 1)); g.setAttribute('al', new THREE.BufferAttribute(this.a, 1));
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { k: { value: 500 }, map: { value: Puffs.tex() }, col: { value: new THREE.Color('#e9e6da') } },
      vertexShader: 'attribute float sz;attribute float al;varying float v;varying float r;uniform float k;void main(){vec4 m=modelViewMatrix*vec4(position,1.);v=al*smoothstep(.12,.7,-m.z+.25);r=sz*7.;gl_PointSize=min(sz*k/max(.1,-m.z),1000.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 col;varying float v;varying float r;void main(){vec2 u=gl_PointCoord-.5;float c=cos(r),s=sin(r);u=mat2(c,-s,s,c)*u+.5;gl_FragColor=vec4(col,texture2D(map,u).a*v);}'
    });
    this.pts = new THREE.Points(g, this.m); this.pts.frustumCulled = false; this.pts.renderOrder = 9; scene.add(this.pts);
    for (let i = 0; i < n; i++) this.live.push(null);
  }
  static tex() {
    return Puffs._t || (Puffs._t = canvasTex(128, 128, c => {
      const r = seeded(7);
      for (let i = 0; i < 26; i++) {
        const a = r() * 6.28, d = r() * 26, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 16 + r() * 18, g = c.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      }
    }));
  }
  emit(x, y, z, vx, vy, vz, size, grow, life, alpha) { this.live[this.i] = { x, y, z, vx, vy, vz, size, grow, life, alpha, t: 0 }; this.i = (this.i + 1) % this.n; }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.live[i]; if (!q) { this.a[i] = 0; this.s[i] = 0; continue; }
      q.t += dt; if (q.t >= q.life) { this.live[i] = null; this.a[i] = 0; continue; }
      const f = q.t / q.life, drag = Math.exp(-dt * 1.3); q.vx *= drag; q.vy = q.vy * drag + dt * .06; q.vz *= drag;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z;
      this.s[i] = q.size + q.grow * Math.sqrt(f); this.a[i] = q.alpha * Math.min(1, f * 8) * (1 - f) * (1 - f * .3);
    }
    for (const k of ['position', 'sz', 'al']) this.g.attributes[k].needsUpdate = true;
  }
}

// Leafy speckle with a few orange hairs, shared by the buds and the pile.
function weedTex(rx, ry) {
  const r = seeded(19), t = canvasTex(512, 512, (c, w) => {
    c.fillStyle = '#4f7f2c'; c.fillRect(0, 0, w, w);
    const G = ['#2f5519', '#3d6b20', '#5f9434', '#79ab44', '#97c45c', '#274714'];
    for (let i = 0; i < 5200; i++) { c.fillStyle = G[r() * 6 | 0]; c.save(); c.translate(r() * w, r() * w); c.rotate(r() * 6.3); c.beginPath(); c.ellipse(0, 0, 3 + r() * 9, 1.5 + r() * 3, 0, 0, 7); c.fill(); c.restore(); }
    for (let i = 0; i < 330; i++) { const x = r() * w, y = r() * w; c.strokeStyle = r() < .75 ? '#cf7f2e' : '#77588f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 16 - 8, y + r() * 16 - 8, x + r() * 26 - 13, y + r() * 26 - 13); c.stroke(); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = 'rgba(240,255,215,.6)'; c.fillRect(r() * w, r() * w, 1.5, 1.5); }
  }, rx, ry); return t;
}

function budGeometry() {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, nm = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .2 * Math.sin(x * 7 + y * 5) * Math.cos(z * 8 - y * 4);
    p.setXYZ(i, x * n * .72, y * n * 1.05, z * n * .72); v.set(x + .45 * Math.sin(y * 9 + z * 5), y + .3, z + .45 * Math.sin(x * 9 - y * 6)).normalize(); nm.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

class World {
  constructor(scene) {
    this.scene = scene; this.boxes = []; this.rnd = seeded(42); this.room(); this.props(); this.pile(); this.fridge(); this.computer(); this.crew();
    this.puffs = new Puffs(scene, 110);
    const a = this.arrow = new THREE.Mesh(new THREE.ConeGeometry(.28, .6, 4), new THREE.MeshBasicMaterial({ color: '#c6f432' })); a.rotation.x = Math.PI; a.visible = false; scene.add(a);
  }
  // Plain surfaces use the cheap Lambert material so phones keep up. Only metal needs reflections.
  mat(color, o = {}) { if (o.metalness) return new THREE.MeshStandardMaterial({ color, roughness: .85, ...o }); const { roughness, ...q } = o; return new THREE.MeshLambertMaterial({ color, ...q }); }
  add(geo, mat, x, y, z, parent = this.scene, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; }
  box(w, h, d, mat, x, y, z, parent) { return this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent); }
  solid(x, z, w, d) { this.boxes.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]); }

  room() {
    const S = this.scene, { x: X, z: Z, h: H } = ROOM, r = this.rnd;
    const floor = canvasTex(1024, 1024, (c, w) => {
      c.fillStyle = '#8b867a'; c.fillRect(0, 0, w, w);
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${r() < .5 ? '40,34,28' : '225,215,195'},${r() * .1})`; c.fillRect(r() * w, r() * w, 1 + r() * 4, 1 + r() * 4); }
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * w, R = 20 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(45,38,30,.3)'); g.addColorStop(1, 'rgba(45,38,30,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }
      c.strokeStyle = 'rgba(40,36,30,.55)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 256, 0); c.lineTo(i * 256, w); c.moveTo(0, i * 256); c.lineTo(w, i * 256); c.stroke(); }
    }, 2, 3);
    const f = this.add(new THREE.PlaneGeometry(X * 2, Z * 2), new THREE.MeshLambertMaterial({ map: floor }), 0, 0, 0); f.rotation.x = -Math.PI / 2; f.castShadow = false;
    const line = this.mat('#e3b32a'); for (const s of [-1, 1]) this.box(.12, .012, Z * 2 - 2, line, s * 6.6, .006, 0).castShadow = false;

    const wall = rx => new THREE.MeshLambertMaterial({
      map: canvasTex(256, 512, (c, w, h) => {
        for (let x = 0; x < w; x++) { const s = .5 + .5 * Math.sin(x / w * Math.PI * 16); c.fillStyle = `rgb(${88 + s * 52},${112 + s * 54},${104 + s * 50})`; c.fillRect(x, 0, 1, h); }
        for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h * .4, l = 40 + r() * 200, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, 'rgba(120,62,28,.35)'); g.addColorStop(1, 'rgba(120,62,28,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + r() * 5, l); }
        c.fillStyle = 'rgba(30,26,20,.35)'; c.fillRect(0, h - 26, w, 26); c.fillStyle = 'rgba(20,22,20,.5)'; c.fillRect(0, h * .5, w, 3);
      }, rx, 1)
    });
    const wa = wall(8), wb = wall(12);
    const W = (w, m, x, z, ry) => { const p = this.add(new THREE.PlaneGeometry(w, H), m, x, H / 2, z); p.rotation.y = ry; p.castShadow = false; };
    W(X * 2, wa, 0, -Z, 0); W(X * 2, wa, 0, Z, Math.PI); W(Z * 2, wb, -X, 0, Math.PI / 2); W(Z * 2, wb, X, 0, -Math.PI / 2);

    // Roof with skylights and trusses.
    const roof = this.add(new THREE.PlaneGeometry(X * 2, Z * 2), this.mat('#39433f'), 0, H, 0); roof.rotation.x = Math.PI / 2; roof.castShadow = false;
    const steel = this.mat('#4d3a30', { metalness: .3, roughness: .6 }), sky = new THREE.MeshBasicMaterial({ color: '#f3fbff', fog: false });
    const ray = new THREE.MeshBasicMaterial({ color: '#fff3d0', transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let z = -16; z <= 16; z += 8) {
      this.box(X * 2, .3, .22, steel, 0, H - .5, z); this.box(X * 2, .16, .16, steel, 0, H - 1.6, z);
      for (let x = -12; x < 12; x += 2) { const b = this.box(.1, 1.55, .1, steel, x + 1, H - 1.05, z); b.rotation.z = (x / 2) % 2 ? .9 : -.9; b.scale.y = 1.05; }
      for (const s of [-1, 1]) this.box(.35, H, .35, steel, s * (X - .2), H / 2, z);
      if (z < 16) for (const s of [-1, 1]) {
        const q = this.add(new THREE.PlaneGeometry(3.2, 4.4), sky, s * 6, H - .03, z + 4, S, false); q.rotation.x = Math.PI / 2;
        for (let k = 0; k < 3; k++) { const b = this.add(new THREE.PlaneGeometry(3 + k * .5, 13), ray, s * 6 - 2.2, H / 2, z + 3 + k, S, false); b.rotation.z = -.42; b.renderOrder = 8; }
      }
    }

    S.add(new THREE.HemisphereLight('#dcebe6', '#6a5236', 1.9));
    const sun = this.sun = new THREE.DirectionalLight('#fff0cf', 2.3); sun.position.set(9, 20, 8); sun.target.position.set(0, 0, -2); S.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 22, bottom: -22, near: 1, far: 50 });
    for (const [x, z] of [[9, 4], [-10, 4]]) {
      const l = new THREE.PointLight('#ffae5a', 34, 15, 1.7); l.position.set(x, 4.6, z); S.add(l);
      this.add(new THREE.ConeGeometry(.5, .45, 18, 1, true), this.mat('#2f5b46', { side: THREE.DoubleSide }), x, 5, z, S, false);
      this.add(new THREE.SphereGeometry(.16, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe2ad' }), x, 4.8, z, S, false); this.box(.03, 4.8, .03, steel, x, 7.6, z);
    }

    // Live counter on the back wall.
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 220; this.boardCtx = cv.getContext('2d');
    this.boardTex = new THREE.CanvasTexture(cv); this.boardTex.colorSpace = THREE.SRGBColorSpace;
    this.box(11.4, 2.5, .15, this.mat('#23302a'), 0, 8.1, -Z + .3);
    this.add(new THREE.PlaneGeometry(11, 2.3), new THREE.MeshBasicMaterial({ map: this.boardTex }), 0, 8.1, -Z + .39, S, false);
    this.shown = null; this.board(ECON.TOTAL);

    // Locked roller door at the front.
    const slats = canvasTex(64, 256, (c, w, h) => { for (let y = 0; y < h; y += 16) { const g = c.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#e08a35'); g.addColorStop(.7, '#c56d20'); g.addColorStop(1, '#6b3710'); c.fillStyle = g; c.fillRect(0, y, w, 16); } }, 1, 2);
    const out = this.add(new THREE.PlaneGeometry(6, 5.4), new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false }), 0, 2.7, Z - .02, S, false); out.rotation.y = Math.PI;
    this.door = new THREE.Group(); S.add(this.door);
    const dr = this.box(6, 5.4, .1, new THREE.MeshStandardMaterial({ map: slats, roughness: .6, metalness: .2 }), 0, 2.7, Z - .1, this.door);
    const lock = this.mat('#d9b23c', { metalness: .8, roughness: .3 }); this.box(.5, .45, .18, lock, 0, 1.3, Z - .28, this.door);
    const sh = this.add(new THREE.TorusGeometry(.17, .045, 8, 18, Math.PI), this.mat('#b9bec2', { metalness: .9, roughness: .25 }), 0, 1.52, Z - .28, this.door);
    for (let i = -9; i <= 9; i++) { const c = this.add(new THREE.TorusGeometry(.1, .028, 6, 12), this.mat('#8d9296', { metalness: .8, roughness: .35 }), i * .3, 1.45 - Math.cos(i / 9 * 1.5) * .12, Z - .2, this.door); c.rotation.y = i % 2 ? 1.2 : 0; c.scale.x = 1.7; }
    for (const s of [-1, 1]) this.box(.35, 5.8, .4, line, s * 3.2, 2.9, Z - .15); this.box(6.8, .6, .5, line, 0, 5.7, Z - .2);
  }
  // u: 0 shut, 1 rolled up into the lintel.
  setDoor(u) { const s = 1 - u * .95; this.door.scale.y = s; this.door.position.y = 5.4 * (1 - s); }
  board(g) {
    const s = g.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); if (s === this.shown) return; this.shown = s;
    const c = this.boardCtx; c.fillStyle = '#17231d'; c.fillRect(0, 0, 1024, 220); c.fillStyle = '#c6f432'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 130px "Bowlby One", Impact, sans-serif'; c.fillText(s + ' g', 512, 88, 980); c.font = '600 40px "Barlow Condensed", Arial, sans-serif'; c.fillStyle = '#f4ecd2'; c.fillText('left to smoke before the door opens', 512, 184); this.boardTex.needsUpdate = true;
  }

  props() {
    const wood = this.mat('#a97c48'), card = [this.mat('#b98d57'), this.mat('#a67a47'), this.mat('#c79c66')], r = this.rnd;
    const pallet = (x, z, n) => {
      for (let i = 0; i < 5; i++) this.box(1.5, .05, .22, wood, x, .16, z - .56 + i * .28); for (let i = -1; i <= 1; i++) this.box(.12, .13, 1.3, wood, x + i * .6, .065, z);
      for (let i = 0; i < n; i++) { const b = this.box(.62, .5, .56, card[i % 3], x + (i % 2 ? .34 : -.34), .44 + (i >> 2) * .51, z + ((i >> 1) % 2 ? .3 : -.3)); b.rotation.y = (r() - .5) * .16; const t = this.box(.63, .02, .1, this.mat('#e6d9b8'), 0, .25, 0, b); }
      this.solid(x, z, 1.6, 1.4);
    };
    pallet(-11, 13, 8); pallet(-9, 13.6, 4); pallet(11, 14, 7); pallet(-11.3, -14, 8); pallet(11.2, -15, 6); pallet(6.5, 17.8, 5);
    const drum = (x, z, c) => { this.add(new THREE.CylinderGeometry(.36, .36, 1.05, 20), this.mat(c, { roughness: .5, metalness: .3 }), x, .53, z); for (const y of [.36, .7]) { const t = this.add(new THREE.TorusGeometry(.365, .02, 6, 22), this.mat(c), x, y, z); t.rotation.x = Math.PI / 2; } this.solid(x, z, .8, .8); };
    drum(-12, 9, '#2f6c8f'); drum(-11.2, 9.5, '#b5402e'); drum(12, 11, '#2f6c8f'); drum(-12, -3, '#c8972b');
    // Shelving on both long walls near the front.
    const blue = this.mat('#2b5f8c', { roughness: .5 }), shelf = this.mat('#d07428');
    for (const [x, z] of [[-12.2, 17], [12.2, 18]]) {
      for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(.09, 3.6, .09, blue, x + a * .4, 1.8, z + b * 1.4);
      for (const y of [.5, 1.7, 2.9]) { this.box(.95, .07, 2.9, shelf, x, y, z); for (let i = 0; i < 4; i++) this.box(.5 + r() * .2, .4 + r() * .4, .5, card[i % 3], x, y + .3, z - 1 + i * .66); }
      this.solid(x, z, 1.1, 3.1);
    }
    // A forklift that has seen better days.
    const F = new THREE.Group(); F.position.set(-7.6, 0, 16.6); F.rotation.y = .5; this.scene.add(F);
    const y = this.mat('#e8a91e', { roughness: .45 }), k = this.mat('#23211f');
    this.box(1.15, .7, 1.7, y, 0, .75, 0, F); this.box(1.05, .5, .5, y, 0, 1.2, .6, F); this.box(.5, .12, .5, k, 0, 1.15, .1, F); this.box(.5, .5, .1, k, 0, 1.45, .35, F);
    for (const a of [-1, 1]) { this.box(.07, 1.2, .07, k, a * .52, 1.7, -.6, F); this.box(.07, 1.2, .07, k, a * .52, 1.7, .75, F); this.box(.1, 2.3, .1, k, a * .32, 1.2, -1, F); this.box(.12, .06, 1.1, k, a * .3, .15, -1.55, F); for (const b of [-.6, .6]) { const w = this.add(new THREE.CylinderGeometry(.33, .33, .25, 18), k, a * .55, .33, b, F); w.rotation.z = Math.PI / 2; } }
    this.box(1.15, .06, 1.5, y, 0, 2.32, .05, F); this.solid(-7.6, 16.6, 1.8, 2.8);
  }

  pile() {
    const g = this.pileG = new THREE.Group(); g.position.set(0, 0, -9); this.scene.add(g);
    const N = 34, M = 64, pos = [], uv = [], idx = [];
    this.hAt = (r, a) => { const k = Math.max(0, 1 - r); return (Math.pow(k, .92) * .97 + .045 * Math.sin(a * 5 + r * 9) * k + .03 * Math.sin(a * 11 - r * 17) * k) * 5.4; };
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const r = i / N, a = j / M * Math.PI * 2, R = r * 8.3 * (1 + .05 * Math.sin(a * 3 + 1)); pos.push(Math.cos(a) * R, this.hAt(r, a), Math.sin(a) * R);
 uv.push(Math.cos(a) * R * .5, Math.sin(a) * R * .5);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    this.pileMesh = this.add(geo, this.mat('#c3cfb0', { map: weedTex(1, 1), roughness: 1 }), 0, 0, 0, g);
    this.budGeo = budGeometry(); this.budMat = this.mat('#ffffff', { map: weedTex(2, 1), roughness: 1 });
    const n = this.budN = 1700; this.buds = new THREE.InstancedMesh(this.budGeo, this.budMat, n); this.buds.castShadow = this.buds.receiveShadow = true; this.buds.frustumCulled = false; g.add(this.buds);
    this.budSeed = Array.from({ length: n }, () => [Math.sqrt(this.rnd()), this.rnd() * 6.283, .14 + this.rnd() * .2, this.rnd() * 6, this.rnd() * 6]);
    const t = new THREE.Color(); this.budSeed.forEach((_, i) => this.buds.setColorAt(i, t.setHSL(.2 + this.rnd() * .1, .35, .6 + this.rnd() * .32)));
    this.setPile(1, true);
  }
  setPile(f, force) {
    const s = f <= 0 ? 0 : Math.max(.07, Math.cbrt(f)); if (!force && Math.abs(s - this.ps) < .006 && s > 0) return; this.ps = s; this.pileR = 8.4 * s;
    this.pileG.visible = s > 0; if (!s) return; this.pileMesh.scale.setScalar(s);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), v = new THREE.Vector3(), count = Math.max(40, Math.round(this.budN * s * s));
    for (let i = 0; i < count; i++) {
      const [r, a, z, x1, x2] = this.budSeed[i], rr = r * 1.02, R = rr * 8.3 * (1 + .05 * Math.sin(a * 3 + 1)) * s, size = z * Math.min(1, .45 + s * .8);
      p.set(Math.cos(a) * R, this.hAt(Math.min(1, rr), a) * s + size * .35, Math.sin(a) * R); m.compose(p, q.setFromEuler(e.set(x1, x2, x1)), v.setScalar(size)); this.buds.setMatrixAt(i, m);
    }
    this.buds.count = count; this.buds.instanceMatrix.needsUpdate = true; this.shadowDirty = true;
  }

  fridge() {
    const g = this.fridgeG = new THREE.Group(); g.position.set(-12.35, 0, 4); this.scene.add(g); this.fridgePos = new THREE.Vector3(-11.6, 0, 4);
    const w = this.mat('#e9e4d2', { roughness: .35 }), inn = this.mat('#f8fbf8', { emissive: '#dff4ff', emissiveIntensity: .35 }), chrome = this.mat('#c9ced2', { metalness: .9, roughness: .2 });
    this.box(.08, 2.3, 1.3, w, -.42, 1.15, 0, g); for (const s of [-1, 1]) this.box(.9, 2.3, .07, w, 0, 1.15, s * .63, g); this.box(.9, .08, 1.3, w, 0, 2.29, 0, g); this.box(.9, .15, 1.3, w, 0, .07, 0, g);
    this.box(.02, 2.1, 1.18, inn, -.36, 1.2, 0, g); for (const y of [.65, 1.15, 1.65]) this.box(.75, .03, 1.18, chrome, 0, y, 0, g);
    const food = ['#d8432f', '#f0b63a', '#6fae3f', '#e8e0c9', '#7a4a9c', '#e57f3a'];
    for (let i = 0; i < 12; i++) { const y = [.65, 1.15, 1.65][i % 3], z = -.45 + (i >> 2) * .42 + (i % 2) * .05; i % 2 ? this.add(new THREE.CylinderGeometry(.07, .07, .24, 14), this.mat(food[i % 6]), .1, y + .14, z, g) : this.box(.24, .16, .24, this.mat(food[i % 6]), .1, y + .1, z, g); }
    const d = this.fridgeDoor = new THREE.Group(); d.position.set(.45, 0, -.65); g.add(d);
    this.box(.1, 1.45, 1.3, w, .03, 1.58, .65, d); this.box(.1, .72, 1.3, w, .03, .47, .65, d); this.box(.06, .7, .05, chrome, .12, 1.4, 1.17, d); this.box(.06, .3, .05, chrome, .12, .6, 1.17, d);
    const mag = canvasTex(256, 256, (c) => { c.fillStyle = '#fff8dc'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#d8432f'; c.font = '900 84px Impact,sans-serif'; c.textAlign = 'center'; c.fillText('MUNCH', 128, 108, 230); c.fillText('IES', 128, 200); });
    const n = this.add(new THREE.PlaneGeometry(.42, .42), new THREE.MeshStandardMaterial({ map: mag }), .085, 1.85, .6, d, false); n.rotation.y = Math.PI / 2; n.rotation.x = .0;
    this.solid(-12.4, 4, 1.4, 1.5); this.fridgeOpen = 0; this.fridgeWant = 0;
  }

  // A floating two-line label. Returns the function that sets its text.
  sign(g, y) {
    const sign = document.createElement('canvas'); sign.width = 512; sign.height = 150; const ctx = sign.getContext('2d'), tex = new THREE.CanvasTexture(sign); tex.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); tag.scale.set(1.7, .5, 1); tag.position.set(0, y, 0); g.add(tag);
    const label = (a, b) => { if (label.k === a + b) return; label.k = a + b; ctx.clearRect(0, 0, 512, 150); ctx.fillStyle = 'rgba(16,30,23,.88)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(4, 4, 504, 142, 26) : ctx.rect(4, 4, 504, 142); ctx.fill(); ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd2'; ctx.font = '700 62px "Barlow Condensed",Arial'; ctx.fillText(a, 256, 66, 480); ctx.fillStyle = '#c6f432'; ctx.font = '600 48px "Barlow Condensed",Arial'; ctx.fillText(b, 256, 122, 480); tex.needsUpdate = true; };
    label.tag = tag; return label;
  }

  // The old office computer beside the fridge. All upgrades are bought here.
  computer() {
    const g = new THREE.Group(); g.position.set(-12.1, 0, .2); g.rotation.y = Math.PI / 2; this.scene.add(g); this.pcPos = new THREE.Vector3(-11, 0, .2); this.solid(-12.1, .2, 1.1, 2.3);
    const wood = this.mat('#8d6238'), beige = this.mat('#d9d0b4'), dark = this.mat('#2a2a27'), grey = this.mat('#b3aa8f');
    this.box(2.3, .07, 1.05, wood, 0, .8, 0, g); for (const s of [-1, 1]) this.box(.08, .78, .95, wood, s * 1.05, .39, 0, g); this.box(2.05, .4, .05, wood, 0, .56, -.42, g);
    this.box(.5, .06, .42, grey, -.12, .86, -.14, g); this.box(.2, .1, .2, grey, -.12, .92, -.14, g); this.box(1.02, .84, .16, beige, -.12, 1.38, .08, g); this.box(.86, .7, .45, beige, -.12, 1.38, -.2, g); this.box(.88, .68, .02, dark, -.12, 1.4, .165, g);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 400; this.pcCtx = cv.getContext('2d'); this.pcTex = new THREE.CanvasTexture(cv); this.pcTex.colorSpace = THREE.SRGBColorSpace;
    this.add(new THREE.PlaneGeometry(.84, .64), new THREE.MeshBasicMaterial({ map: this.pcTex }), -.12, 1.4, .18, g, false);
    this.box(.72, .035, .25, beige, -.12, .855, .34, g); for (let i = 0; i < 4; i++) this.box(.66, .02, .04, grey, -.12, .878, .255 + i * .055, g); this.box(.09, .035, .13, beige, .42, .855, .36, g);
    this.box(.26, .62, .6, beige, .82, 1.145, -.1, g); this.box(.18, .03, .01, dark, .82, 1.36, .205, g); this.box(.18, .03, .01, dark, .82, 1.28, .205, g); this.add(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#c6f432' }), .88, .95, .205, g, false);
    this.add(new THREE.CylinderGeometry(.05, .045, .12, 14), this.mat('#c8342c'), -.86, .895, .25, g);
    this.pcLabel = this.sign(g, 2.2); this.pcScreen(false);
  }
  pcScreen(ready) {
    if (this.pcReady === ready) return; this.pcReady = ready; const c = this.pcCtx; this.pcLabel('Computer', ready ? 'New bong ready' : 'All upgrades');
    c.fillStyle = '#17513f'; c.fillRect(0, 0, 512, 400); ['#c6f432', '#ff8b3d', '#b79bff'].forEach((k, i) => { c.fillStyle = k; c.fillRect(28, 30 + i * 100, 60, 60); c.fillStyle = '#f4ecd2'; c.fillRect(24, 98 + i * 100, 68, 8); });
    c.fillStyle = '#d9d3bd'; c.fillRect(130, 60, 350, 230); c.fillStyle = ready ? '#c4501a' : '#1f5a2c'; c.fillRect(136, 66, 338, 40); c.fillStyle = '#1c2c1d'; c.textAlign = 'center'; c.font = '900 50px Impact, sans-serif'; c.fillText(ready ? 'NEW BONG' : 'ConeOS', 305, 180, 320); c.fillText(ready ? 'READY' : '4.20', 305, 242, 320);
    c.fillStyle = '#d9d3bd'; c.fillRect(0, 352, 512, 48); c.fillStyle = '#1f5a2c'; c.fillRect(8, 360, 90, 32); this.pcTex.needsUpdate = true;
  }

  crew() {    const looks = [
      { skin: '#b9804f', hair: '#17120f', shirt: '#c8342c', pants: '#2a3244', fade: true, moustache: true } /* Ahmad */,
      { skin: '#d6a278', hair: '#5a3519', shirt: '#2f6fc4', pants: '#4a4438', curls: true, moustache: true } /* Gabriel */,
      { skin: '#eec19d', hair: '#dcae52', shirt: '#e9e2cf', pants: '#33483a', mullet: true } /* Jack */
    ];
    const rug = this.box(4.4, .02, 10.4, this.mat('#7c2f3a'), 9.8, .012, 4); this.box(4, .022, 10, this.mat('#c98b45'), 9.8, .014, 4); this.box(3.6, .024, 9.6, this.mat('#7c2f3a'), 9.8, .016, 4);
    this.workers = looks.map((L, i) => {
      const g = new THREE.Group(); g.position.set(10.4, 0, .7 + i * 3.3); g.rotation.y = -Math.PI / 2; this.scene.add(g); // faces the middle of the room
      const sofa = this.mat(['#4c6b57', '#5a4b6e', '#7a5638'][i]);
      this.box(1.5, .42, 1.1, sofa, 0, .25, -.1, g); this.box(1.5, 1, .3, sofa, 0, .75, -.62, g); for (const s of [-1, 1]) this.box(.26, .72, 1.15, sofa, s * .78, .4, -.1, g);
      this.solid(10.4, .7 + i * 3.3, 1.5, 1.9);
      const label = this.sign(g, 2.15);

      const man = this.person(L); man.g.visible = false; man.g.position.set(0, -.04, .2); man.g.scale.setScalar(1.12); g.add(man.g);
      return { g, man, label, pos: new THREE.Vector3(9.4, 0, .7 + i * 3.3), hired: false, t: i * 3.1, bong: null };
    });
  }
  person(L) {
    const g = new THREE.Group(), skin = this.mat(L.skin), hair = this.mat(L.hair), shirt = this.mat(L.shirt), pants = this.mat(L.pants), shoe = this.mat('#1d1b1a');
    const limb = (r, m) => { const c = this.add(new THREE.CapsuleGeometry(r, 1, 4, 10), m, 0, 0, 0, g); return c; }, up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    const span = (m, a, b) => { v.subVectors(b, a); const l = v.length(); m.position.copy(a).addScaledVector(v, .5); m.quaternion.setFromUnitVectors(up, v.normalize()); m.scale.y = l; };
    const torso = this.add(new THREE.CapsuleGeometry(.21, .34, 6, 16), shirt, 0, .82, -.28, g); torso.scale.set(1.12, 1, .8); torso.rotation.x = -.12;
    const head = new THREE.Group(); head.position.set(0, 1.3, -.28); g.add(head);
    this.add(new THREE.CylinderGeometry(.065, .075, .14, 12), skin, 0, -.02, 0, head);
    const face = this.add(new THREE.SphereGeometry(.15, 22, 18), skin, 0, .15, 0, head); face.scale.set(.92, 1.15, .98);
    const eye = this.mat('#fff4ee'), pu = this.mat('#2a1512'); for (const s of [-1, 1]) { this.add(new THREE.SphereGeometry(.026, 10, 8), eye, s * .055, .175, .125, head); this.add(new THREE.SphereGeometry(.013, 8, 6), pu, s * .055, .17, .148, head); const lid = this.add(new THREE.SphereGeometry(.029, 10, 8, 0, 6.3, 0, 1.35), skin, s * .055, .177, .126, head); this.box(.055, .012, .015, hair, s * .055, .222, .135, head); this.add(new THREE.SphereGeometry(.03, 8, 8), skin, s * .14, .15, 0, head); }
    this.add(new THREE.SphereGeometry(.026, 10, 8), skin, 0, .135, .15, head); this.box(.06, .01, .012, this.mat('#8a3c33'), 0, .075, .135, head);
    // Hair shaped from the head: thick(x, y, z) is how far it stands out, 0 where there is none.
    const ss = THREE.MathUtils.smoothstep, shell = thick => {
      const g = new THREE.SphereGeometry(.15, 72, 54), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .96 + thick(x / .15, y / .15, z / .15); p.setXYZ(i, x * k, y * k, z * k); }
      g.computeVertexNormals(); const m = this.add(g, hair, 0, .15, 0, head); m.scale.copy(face.scale); return m;
    };
    if (L.fade) {      // Skin fades into hair up the back and sides, full length on top.
      const g = new THREE.SphereGeometry(.15, 72, 54), p = g.attributes.position, col = [], a = new THREE.Color(L.skin), b = new THREE.Color(L.hair), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .15, z = p.getZ(i) / .15; c.copy(a).lerp(b, .95 * ss(y, -.3, .42) * (1 - ss(z, .4, .46))); col.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); face.geometry = g; face.material = this.mat('#ffffff', { vertexColors: true });
      shell((x, y, z) => .2 * ss(y - (.42 + .2 * ss(z, .1, .5)), 0, .16));
    } else if (!L.mullet) {
      const top = this.add(new THREE.SphereGeometry(.163, 20, 14, 0, 6.3, 0, 1.45), hair, 0, .175, -.018, head); top.scale.set(.96, 1.1, 1.02); if (L.curls) top.rotation.x = -.3;
    }
    if (L.curls) {
      const n = 95, r = seeded(31), c = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), hair, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), z = new THREE.Vector3(), ax = new THREE.Vector3(1, 0, 0);
      for (let i = 0; i < n; i++) { const y = 1 - i / n * 1.12, k = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; p.set(Math.cos(a) * k * .158, y * .185, Math.sin(a) * k * .162).applyAxisAngle(ax, -.42); p.y += .175; p.z -= .018; m.compose(p, q, z.setScalar(.026 + r() * .014)); c.setMatrixAt(i, m); }
      c.castShadow = true; head.add(c);
    }
    // Goatee joined to the moustache at the corners of the mouth.
    if (L.moustache) { const chin = this.add(new THREE.SphereGeometry(.05, 16, 12), hair, 0, .012, .088, head); chin.scale.set(1.05, .85, .72); this.add(new THREE.SphereGeometry(.016, 10, 8), hair, 0, .05, .118, head); }
    if (L.moustache) for (const s of [-1, 1]) {
      const m = this.add(new THREE.CapsuleGeometry(.0115, .042, 4, 8), hair, s * .027, .098, .138, head); m.rotation.z = Math.PI / 2 - s * .28; m.rotation.y = s * .3;
      const j = this.add(new THREE.CapsuleGeometry(.009, .05, 4, 8), hair, s * .051, .058, .116, head); j.rotation.x = .35; j.rotation.z = s * -.1;
    }
    if (L.mullet) {
      // Short on top and at the sides, long down the back.
      shell((x, y, z) => (.17 + .035 * Math.sin(x * 16 + z * 5) * ss(y, .4, .8)) * ss(y - (z > .1 ? .12 + .5 * ss(z, .1, .55) : .12 - 1.3 * ss(-z, -.1, .3)), 0, .14));
      for (let i = -3; i <= 3; i++) { const b = Math.abs(i) / 3, m = this.add(new THREE.CapsuleGeometry(.037, .24 - b * .04, 4, 10), hair, i * .036, .025, -.128 + b * .05, head); m.rotation.x = .14; m.rotation.z = i * .06; }
    }
    for (const s of [-1, 1]) {
      const hip = new THREE.Vector3(s * .12, .55, -.2), knee = new THREE.Vector3(s * .2, .56, .3), foot = new THREE.Vector3(s * .2, .1, .4);
      span(limb(.085, pants), hip, knee); span(limb(.07, pants), knee, foot); this.box(.12, .1, .28, shoe, s * .2, .05, .47, g);
    }
    // Capsules are 1 long plus round ends, so arms are set by joint positions each frame.
    const arms = [-1, 1].map(s => ({ s, u: limb(.052, shirt), l: limb(.042, skin), h: this.add(new THREE.SphereGeometry(.055, 12, 10), skin, 0, 0, 0, g) }));
    const sh = new THREE.Vector3(), el = new THREE.Vector3();
    const reach = (a, hand) => { sh.set(a.s * .25, 1.06, -.28); el.addVectors(sh, hand).multiplyScalar(.5); el.x += a.s * .11; el.y -= .12; span(a.u, sh, el); span(a.l, el, hand); a.h.position.copy(hand); };
    const holder = new THREE.Group(); g.add(holder);
    return { g, head, torso, arms, reach, holder };
  }
  setTier(i) {
    for (const w of this.workers) { if (w.bong) { w.man.holder.remove(w.bong); BONGS.dispose(w.bong); } w.bong = BONGS.build(i); w.bong.scale.setScalar(.95); w.bong.rotation.y = -.2; w.man.holder.add(w.bong); }
  }
  updateCrew(dt, time) {
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const w of this.workers) {
      w.man.g.visible = w.hired; if (!w.hired || !w.bong) continue;
      w.t += dt; const T = w.t % 8.5, ss = THREE.MathUtils.smoothstep, up = ss(T, .8, 1.8) * (1 - ss(T, 4.4, 5.2)), H = w.bong.userData.H * .95, burn = T > 1.9 && T < 4.1 ? 1 : 0, ex = T > 5 && T < 6.7;
      // Lean the bong from the lap to the mouth.
      const tilt = .05 + up * .5, mx = 0, my = .98 + up * .34, mz = .22 - up * .28;
      w.man.holder.rotation.x = -tilt; w.man.holder.position.set(mx, Math.max(.64, my - Math.cos(tilt) * H), mz + Math.sin(tilt) * H);
      w.bong.userData.set(T < 1.9 ? 1 : T < 4.1 ? 1 - (T - 1.9) / 2.2 : T > 7 ? (T - 7) / 1.5 : 0, burn, ss(T, 2, 3.8) * (1 - ss(T, 4, 4.5)), time);
      w.man.head.rotation.x = up * .16 - (ex ? .34 : 0); w.man.torso.rotation.x = -.12 + up * .1; w.man.head.rotation.y = (1 - up) * Math.sin(time * .5 + w.pos.z) * .3;
      const h = w.man.holder; h.updateMatrix(); a.set(-.1, H * .45, 0).applyMatrix4(h.matrix); w.man.reach(w.man.arms[0], a); b.set(.12, H * .22, .05).applyMatrix4(h.matrix); if (burn) b.set(.2, H * .5, .1).applyMatrix4(h.matrix); w.man.reach(w.man.arms[1], b);
      if (ex && Math.random() < dt * 11) { a.set(0, 1.42, -.05); w.g.localToWorld(a); this.puffs.emit(a.x, a.y, a.z, -1.1 + Math.random() * .3, .35, (Math.random() - .5) * .4, .12, 1.2, 3.4, .75); }
    }
  }
  collide(p) {
    const r = .38; p.x = Math.max(-ROOM.x + .8, Math.min(ROOM.x - .8, p.x)); p.z = Math.max(-ROOM.z + .8, Math.min(ROOM.z - .7, p.z));
    for (const [a, b, c, d] of this.boxes) {
      if (p.x > a - r && p.x < b + r && p.z > c - r && p.z < d + r) { const o = [p.x - a + r, b + r - p.x, p.z - c + r, d + r - p.z], m = o.indexOf(Math.min(...o)); m === 0 ? p.x = a - r : m === 1 ? p.x = b + r : m === 2 ? p.z = c - r : p.z = d + r; }
    }
    const dx = p.x, dz = p.z + 9, D = Math.hypot(dx, dz) || .001, R = this.ps ? this.pileR * .94 + .35 : 0; if (D < R) { p.x = dx / D * R; p.z = -9 + dz / D * R; }
  }
  update(dt, time) {
    this.fridgeOpen += (this.fridgeWant - this.fridgeOpen) * Math.min(1, dt * 6); this.fridgeDoor.rotation.y = this.fridgeOpen * 1.9;
    this.updateCrew(dt, time); this.puffs.update(dt); this.arrow.position.y = (this.arrow.userData.y || 3) + Math.sin(time * 4) * .15; this.arrow.rotation.y = time * 2;
  }
}
