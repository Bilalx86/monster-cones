// What you see in your own hands: grinder, bong, lighter, food.
class Hands {
  constructor(env, budGeo, budMat) {
    const S = this.scene = new THREE.Scene(); S.environment = env;
    this.cam = new THREE.PerspectiveCamera(50, 1, .02, 10); S.add(new THREE.HemisphereLight('#f2fff6', '#6a5236', 1.1));
    const l = new THREE.DirectionalLight('#fff0cf', 2); l.position.set(1.2, 2.4, 1.4); S.add(l);
    this.glow = new THREE.PointLight('#ff9a3c', 0, 1.4, 1.6); S.add(this.glow);
    const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...o });
    this.skin = std('#c98f63'); this.sleeve = std('#3a4b63'); this.std = std;

    // Right hand does the work. Each thing it can hold is a child that is shown when needed.
    this.right = this.hand(1); S.add(this.right);
    this.bud = new THREE.Group(); [[0, 0, 0, .04], [.035, .012, .01, .03], [-.03, .01, .012, .031], [.005, .03, -.01, .03]].forEach(([x, y, z, s], i) => { const m = new THREE.Mesh(budGeo, budMat); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(i, i * 2, i); this.bud.add(m); });
    this.bud.position.set(-.012, .035, -.07); this.right.add(this.bud);
    this.pinch = new THREE.Mesh(new THREE.IcosahedronGeometry(.017, 1), BONGS.weedMat); this.pinch.position.set(-.03, -.012, -.1); this.right.add(this.pinch);
    this.lighter = new THREE.Group(); this.lighter.position.set(-.028, .03, -.08); this.right.add(this.lighter);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(.026, .075, .016), std('#ff3e7f', { roughness: .25 })), lt = new THREE.Mesh(new THREE.BoxGeometry(.026, .018, .017), std('#cfd4d8', { metalness: .9, roughness: .2 })); lt.position.y = .046; this.lighter.add(lb, lt);
    this.flame = new THREE.Group(); this.flame.position.y = .078; this.lighter.add(this.flame);
    [['#ff8a1f', .013, .056], ['#ffe27a', .008, .036]].forEach(([c, r, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); this.flame.add(m); });
    this.foods = this.food(); this.foods.forEach(f => { f.position.set(-.02, .03, -.09); this.right.add(f); }); this.foodI = 0;

    // Grinder: base, lid, teeth, and the ground weed inside.
    const G = this.grinder = new THREE.Group(); S.add(G); const met = std('#aeb6bd', { metalness: .9, roughness: .25 }), grn = std('#58b947', { metalness: .55, roughness: .3 });
    const cyl = (r, h, y, m, p) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1), m); c.position.y = y; p.add(c); return c; };
    const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, -.03], [.075, -.03], [.075, .03], [.066, .03], [.066, -.016], [0, -.016]].map(p => new THREE.Vector2(...p)), 36), met); G.add(cup);
    const notch = (p, y, h, m) => { for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, b = new THREE.Mesh(new THREE.BoxGeometry(.006, h, .006), m); b.position.set(Math.cos(a) * .076, y, Math.sin(a) * .076); b.rotation.y = -a; p.add(b); } }; notch(G, 0, .04, met);
    this.lid = new THREE.Group(); G.add(this.lid); cyl(.077, .034, 0, grn, this.lid); notch(this.lid, 0, .026, grn);
    const leaf = new THREE.Group(); leaf.position.y = .019; this.lid.add(leaf); for (let i = -3; i <= 3; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.008, .055 - Math.abs(i) * .008, 4), std('#e9ffd0')); m.scale.z = .15; m.rotation.set(-Math.PI / 2, 0, -i * .5); m.rotation.order = 'YXZ'; m.position.set(Math.sin(i * .5) * .025, 0, -Math.cos(i * .5) * .025 + .012); m.rotation.set(-Math.PI / 2, -i * .5, 0); leaf.add(m); }
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.005, .018, 4), met); t.position.set(Math.cos(i * .785) * .045, -.024, Math.sin(i * .785) * .045); t.rotation.x = Math.PI; this.lid.add(t); }
    this.inBud = this.bud.clone(); this.inBud.position.set(0, .012, 0); G.add(this.inBud);
    this.ground = new THREE.Group(); G.add(this.ground); const gm = new THREE.IcosahedronGeometry(.008, 0); this.ground.add(new THREE.Mesh(new THREE.CylinderGeometry(.064, .064, .02, 24), BONGS.weedMat));
    const rn = seeded(5); for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(gm, BONGS.weedMat), a = rn() * 6.28, r = Math.sqrt(rn()) * .057; m.position.set(Math.cos(a) * r, .01, Math.sin(a) * r); m.rotation.set(i, i, i); this.ground.add(m); }
    this.left = this.hand(-1); this.left.position.set(-.06, -.092, .05); this.left.rotation.set(.25, -.7, .1); G.add(this.left);

    // Crumbs that fly while grinding and packing.
    this.crumbs = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(gm, BONGS.weedMat); m.visible = false; m.userData = { v: new THREE.Vector3(), t: 9 }; S.add(m); return m; }); this.ci = 0;

    this.holder = new THREE.Group(); S.add(this.holder); this.gripHand = this.hand(-1); this.holder.add(this.gripHand);
    this.puffs = new Puffs(S, 40); this.tmp = new THREE.Vector3(); this.kx = 1;
    const p = (x, y, z, a = 0, b = 0, c = 0) => ({ p: new THREE.Vector3(x, y, z), r: new THREE.Vector3(a, b, c) });
    this.want = { bong: p(-.2, -.6, -.95), right: p(.3, -.8, -.6), grinder: p(0, -.9, -.8) };
    this.holder.position.set(-.2, -1.2, -.9); this.right.position.set(.3, -.9, -.6); this.grinder.position.set(0, -.9, -.8);
  }
  hand(side) {
    const g = new THREE.Group(), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); g.add(k); return k; };
    const palm = add(new THREE.SphereGeometry(.047, 18, 14), this.skin, 0, 0, 0); palm.scale.set(1, .55, 1.15);
    for (let i = 0; i < 4; i++) { const x = (-.032 + i * .021) * side, L = [.03, .036, .034, .026][i]; add(new THREE.CapsuleGeometry(.0115, L, 4, 10), this.skin, x, .004, -.058, Math.PI / 2 + .25); add(new THREE.CapsuleGeometry(.0105, L * .75, 4, 10), this.skin, x, .006 + L * .47, -.06 - L * .37, .3); }
    add(new THREE.CapsuleGeometry(.0135, .035, 4, 10), this.skin, -.048 * side, .014, -.03, 1.1, 0, .55 * side);
    add(new THREE.CylinderGeometry(.029, .035, .1, 14), this.skin, 0, -.008, .075, Math.PI / 2); add(new THREE.CylinderGeometry(.046, .062, .34, 16), this.sleeve, 0, -.018, .27, Math.PI / 2 - .05); add(new THREE.TorusGeometry(.044, .009, 8, 20), this.sleeve, 0, -.01, .105);
    return g;
  }
  food() {
    const s = this.std, mk = f => { const g = new THREE.Group(); f((geo, c, y, x = 0, z = 0) => { const m = new THREE.Mesh(geo, s(c)); m.position.set(x, y, z); g.add(m); return m; }); return g; };
    return [
      mk(a => { a(new THREE.CylinderGeometry(.06, .056, .025, 24), '#d99a4a', -.025); a(new THREE.CylinderGeometry(.066, .066, .008, 9), '#6fbf3c', -.008); a(new THREE.CylinderGeometry(.061, .061, .018, 24), '#5d3118', .005); a(new THREE.BoxGeometry(.105, .005, .105), '#ffc233', .017); a(new THREE.SphereGeometry(.062, 24, 12, 0, 6.3, 0, 1.57), '#e0a452', .02).scale.y = .7; for (let i = 0; i < 9; i++) a(new THREE.SphereGeometry(.004, 6, 5), '#fff0cf', .052, Math.cos(i * 2.4) * .034, Math.sin(i * 2.4) * .034); }),
      mk(a => { const c = a(new THREE.CylinderGeometry(.13, .13, .012, 12, 1, false, 0, .8), '#f6b93b', 0, -.05, -.05); const k = a(new THREE.TorusGeometry(.13, .012, 8, 12, .8), '#c98238', 0, -.05, -.05); k.rotation.set(Math.PI / 2, 0, Math.PI / 2 - .8 - Math.PI / 2 + .77); k.rotation.z = Math.PI / 2 - .8; [[.0, .03], [.02, .0], [-.01, -.005]].forEach(([x, z]) => a(new THREE.CylinderGeometry(.013, .013, .008, 14), '#c3301f', .008, x, z)); }),
      mk(a => { const t = a(new THREE.TorusGeometry(.045, .024, 14, 28), '#d99a4a', 0); t.rotation.x = Math.PI / 2; const i = a(new THREE.TorusGeometry(.045, .0235, 14, 28), '#ff7fb6', .006); i.rotation.x = Math.PI / 2; for (let k = 0; k < 14; k++) a(new THREE.CapsuleGeometry(.002, .008, 2, 5), ['#fff', '#ffe14d', '#59c3ff'][k % 3], .03, Math.cos(k * .45) * .045, Math.sin(k * .45) * .045).rotation.z = k; })
    ];
  }
  setBong(i) {
    if (this.bong) { this.holder.remove(this.bong); BONGS.dispose(this.bong); }
    this.tier = i / 49; const b = this.bong = BONGS.build(i); this.scale = i === 49 ? .72 : .82 + .1 * this.tier; b.scale.setScalar(this.scale); this.holder.add(b);
    const u = b.userData; this.H = u.H * this.scale; this.gripHand.position.set(-u.R(.42) * this.scale - .012, this.H * .42, .035); this.gripHand.rotation.set(.15, -1.0, -1.2);
  }
  resize(aspect, h) { this.portrait = aspect < 1; this.cam.aspect = aspect; this.cam.fov = this.portrait ? 62 : 48; this.cam.rotation.x = this.portrait ? -.24 : -.05; this.cam.updateProjectionMatrix(); this.kx = Math.min(1, .5 + aspect * .3); this.puffs.m.uniforms.k.value = h / (2 * Math.tan(this.cam.fov * Math.PI / 360)); }
  crumb(p, n) { while (n--) { const m = this.crumbs[this.ci = (this.ci + 1) % this.crumbs.length]; m.position.copy(p); m.visible = true; m.userData.t = 0; m.userData.v.set((Math.random() - .5) * .5, .15 + Math.random() * .35, (Math.random() - .5) * .4); } }

  // phase: what the player is doing. t: 0..1 through it. held: empty, bud, ground, packed.
  update(phase, t, held, time, dt, walk) {
    const w = this.want, ss = THREE.MathUtils.smoothstep, k = this.kx, set = (o, x, y, z, a = 0, b = 0, c = 0) => { o.p.set(x * k, y, z); o.r.set(a, b, c); };
    const pi = Math.PI, show = { bud: false, pinch: false, lighter: false, food: false };
    let fill = held === 'packed' ? 1 : 0, burn = 0, milk = 0, lidUp = 0, twist = 0, speed = 11;
    const sway = Math.sin(time * 1.6) * .006, bob = Math.sin(walk * 2) * .012, bx = Math.cos(walk) * .01;
    set(w.bong, -.2 + bx, -.5 - this.tier * .06 + sway + bob, -.92, .12, .25, .1); set(w.right, .32, -1.2, -.6); set(w.grinder, .05, -1.4, -.75);
    this.ground.visible = false; this.inBud.visible = false; this.lid.visible = true;

    if (phase === 'grab') { const o = Math.sin(Math.min(1, t * 1.15) * pi); set(w.right, .24 - o * .2, -.42 + o * .2, -.6 - o * .55, .25 - o * .5); show.bud = t > .5; }
    else if (phase === 'crush') {
      set(w.bong, -.3, -1.8, -.9); set(w.grinder, 0, -.17, -.62, .62, 0, 0);
      this.inBud.visible = t > .16 && t < .3; show.bud = t < .16; this.ground.visible = t > .3;
      if (t < .16) { lidUp = 1; set(w.right, .05, -.02, -.58, .5, .4); }
      else if (t < .84) { twist = Math.sin((t - .24) * 34) * 1.15; set(w.right, .085 / k, -.125, -.57, .75, .75 + twist * .3, .35); if (t > .28 && Math.random() < dt * 22) this.crumb(this.grinder.position, 1); }
      else { lidUp = 1; set(w.right, .2, -.1, -.56, .5, .6); }
      speed = 16;
    } else if (phase === 'pack') {
      const c = (t * 3) % 1, down = Math.sin(c * pi); fill = Math.min(1, Math.floor(t * 3 + .5) / 3);
      set(w.bong, -.12, -.46 - this.tier * .05, -.72, .3, .1, 0); set(w.grinder, .22, -.4, -.66, .5); this.ground.visible = true; this.lid.visible = false; show.pinch = c < .5;
      const b = this.bowlPos(); w.right.p.set(b.x + .055 + (1 - down) * .1 * k, b.y + .05 + (1 - down) * .05 + this.bong.userData.bh * this.scale, b.z + .1); w.right.r.set(.5, .55, 0);
      if (c > .45 && c < .6 && Math.random() < dt * 40) this.crumb(b, 1); speed = 18;
    } else if (phase === 'smoke') {
      const th = this.portrait ? .6 : .92, my = -.16, mz = -.42; w.bong.p.set(0, my - Math.cos(th) * this.H, mz - Math.sin(th) * this.H); w.bong.r.set(th, .5 * this.tier, 0);
      const lit = t > .14 && t < .8; burn = ss(t, .16, .26) * (1 - ss(t, .78, .86)); fill = 1 - ss(t, .2, .82); milk = ss(t, .2, .72) * (1 - ss(t, .82, 1)); show.lighter = true;
      const b = this.bowlPos(); if (t < .86) { w.right.p.set(b.x + .05, b.y + .02, b.z + .1); w.right.r.set(.45, .5, .5); }
      this.flame.visible = lit; this.flame.scale.set(1, .85 + Math.random() * .4, 1); this.flame.rotation.z = -.5 + Math.sin(time * 30) * .08; this.glow.position.copy(b); this.glow.position.y += .05;
      if (burn > .3 && Math.random() < dt * 14) this.puffs.emit(b.x, b.y + .03, b.z, (Math.random() - .5) * .08, .16, 0, .04, .16, 1.3, .35); speed = 10;
    } else if (phase === 'eat') {
      const c = (t * 3) % 1, bite = Math.sin(c * pi); set(w.bong, -.3, -1.8, -.9); set(w.right, .16 - bite * .14, -.32 + bite * .12, -.52 + bite * .16, .2, .1); show.food = t < .95; this.foods[this.foodI].scale.setScalar(1.25 - Math.floor(t * 3) * .3); this.foods[this.foodI].rotation.y = time * .2;
    } else if (held === 'bud') { set(w.right, .2, -.36 + sway + bob, -.62, .25, .1); show.bud = true; }
    else if (held === 'ground') { set(w.grinder, .17, -.36 + sway + bob, -.66, .55); this.ground.visible = true; this.lid.visible = false; }

    this.glow.intensity = burn * (1.3 + Math.random() * .7); this.bud.visible = show.bud; this.pinch.visible = show.pinch; this.lighter.visible = show.lighter;
    this.foods.forEach((f, i) => f.visible = show.food && i === this.foodI);
    const e = 1 - Math.exp(-dt * speed), go = (o, q) => { o.position.lerp(q.p, e); o.rotation.x += (q.r.x - o.rotation.x) * e; o.rotation.y += (q.r.y - o.rotation.y) * e; o.rotation.z += (q.r.z - o.rotation.z) * e; };
    go(this.holder, w.bong); go(this.right, w.right); go(this.grinder, w.grinder);
    this.lid.position.y += ((lidUp ? .14 : .036) - this.lid.position.y) * e; this.lid.position.x += ((lidUp ? .13 : 0) - this.lid.position.x) * e; this.lid.rotation.y = twist;
    this.bong.userData.set(fill, burn, milk, time);
    for (const m of this.crumbs) { const q = m.userData; if (!m.visible) continue; q.t += dt; q.v.y -= dt * 2.2; m.position.addScaledVector(q.v, dt); m.rotation.x += dt * 9; if (q.t > .8) m.visible = false; }
    this.puffs.update(dt);
  }
  bowlPos() { this.holder.updateMatrixWorld(true); const u = this.bong.userData; return u.bowl.localToWorld(this.tmp.set(0, u.bh, 0)).clone(); }
}
