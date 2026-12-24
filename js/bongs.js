// The 50 bongs. Each is a lathe shape plus colour plus decorations.
const BONGS = (() => {
  // Profiles are [radius, height], height 0..1 of the bong.
  const SHAPES = {
    bottle: [[.075, 0], [.085, .03], [.085, .2], [.078, .24], [.085, .28], [.085, .58], [.07, .7], [.034, .82], [.03, .86], [.034, .87], [.034, 1]],
    can: [[.06, 0], [.075, .04], [.075, .9], [.062, .97], [.062, 1]],
    jar: [[.09, 0], [.1, .04], [.1, .62], [.075, .72], [.08, .74], [.08, .84], [.035, .86], [.035, 1]],
    beaker: [[.13, 0], [.135, .03], [.045, .45], [.042, .94], [.055, .97], [.055, 1]],
    tube: [[.1, 0], [.1, .025], [.05, .04], [.05, .95], [.06, .98], [.06, 1]],
    bubble: [[.07, 0], [.075, .02], [.05, .04], [.1, .1], [.125, .2], [.1, .32], [.045, .4], [.042, .95], [.055, .98], [.055, 1]],
    gourd: [[.08, 0], [.12, .08], [.125, .18], [.09, .29], [.05, .35], [.08, .44], [.085, .52], [.05, .61], [.038, .66], [.038, .96], [.052, 1]],
    cone: [[.17, 0], [.17, .035], [.125, .04], [.04, .97], [.045, 1]],
    hourglass: [[.11, 0], [.115, .03], [.09, .2], [.045, .38], [.045, .44], [.09, .6], [.075, .72], [.045, .8], [.05, 1]],
    barrel: [[.1, 0], [.12, .15], [.13, .32], [.12, .5], [.1, .64], [.045, .68], [.045, .96], [.056, 1]],
    egg: [[.05, 0], [.11, .07], [.14, .2], [.135, .33], [.09, .48], [.05, .56], [.042, .62], [.042, .96], [.055, 1]],
    rocket: [[.07, 0], [.1, .1], [.115, .3], [.1, .52], [.06, .7], [.04, .78], [.04, 1]],
    tank: [[.1, 0], [.11, .02], [.11, .6], [.095, .68], [.06, .73], [.045, .76], [.045, 1]],
    monster: [[.12, 0], [.17, .05], [.19, .2], [.18, .36], [.12, .5], [.075, .58], [.07, .68], [.085, .72], [.07, .76], [.066, .95], [.09, 1]]
  };

  // name, shape, colour, accent, decorations, solid (not see-through)
  const LIST = [
    ['Water Bottle Billy', 'bottle', '#cfe8f5', '#2f7fd6', 'label cap'],
    ['Orange Juice Billy', 'bottle', '#ffc46b', '#f2801d', 'label'],
    ['Crushed Can', 'can', '#c9ced4', '#d8322b', 'band', 1],
    ['Jam Jar', 'jar', '#dcefe8', '#c43a4f', 'lid'],
    ['Garden Hose Special', 'bottle', '#bfe6b4', '#2f8f3a', 'hose'],
    ['Milk Bottle', 'bottle', '#f7f5ee', '#3b6fd1', 'band', 1],
    ['Lemon Cordial', 'jar', '#f6ee72', '#6ea52c', 'label lid'],
    ['Bamboo Stick', 'tube', '#b99a52', '#7a5f26', 'rings', 1],
    ['Traffic Cone', 'cone', '#ff6a1f', '#ffffff', 'band', 1],
    ['Science Class Beaker', 'beaker', '#d6eef2', '#5d6b73', 'rings'],
    ['First Real Glass', 'tube', '#d9f2ff', '#4fa7d9', 'rings'],
    ['Blue Beaker', 'beaker', '#4d9dff', '#1b4fb8', 'rings'],
    ['Green Goblin', 'bubble', '#57d66a', '#1f7a35', 'eyes'],
    ['Bubble Bottom', 'bubble', '#a7e3ff', '#ff86c3', 'rings'],
    ['Pink Flamingo', 'gourd', '#ff8ebf', '#ff4b8f', 'rings'],
    ['Lava Lamp', 'rocket', '#ff7a3c', '#c8cdd4', 'blobs base'],
    ['Pineapple Express Lane', 'egg', '#f5b92e', '#3f9e3c', 'studs leaves', 1],
    ['Fire Extinguisher', 'tank', '#dd2b23', '#22252a', 'band handle', 1],
    ['Double Bubble', 'gourd', '#8bd7ff', '#7a5cff', 'perc'],
    ['Beer Barrel', 'barrel', '#8e5a2b', '#c7a24a', 'hoops', 1],
    ['Purple Haze', 'beaker', '#a56bff', '#5a24c4', 'perc rings'],
    ['Hourglass', 'hourglass', '#e5f4ec', '#c99a3c', 'base rings'],
    ['Scuba Tank', 'tank', '#ffd21f', '#20262c', 'band handle', 1],
    ['Ice Catcher', 'tube', '#c8f4ff', '#58c6ea', 'ice rings'],
    ['The Percolator', 'bubble', '#d2ffe9', '#22b07d', 'perc rings'],
    ['Cactus Jack', 'egg', '#4aa553', '#f4e3b0', 'spikes', 1],
    ['Disco Ball', 'bubble', '#d6dbe4', '#ff5fd2', 'gems', 1],
    ['Space Rocket', 'rocket', '#eef1f5', '#e2362f', 'fins band', 1],
    ['Smoking Volcano', 'cone', '#4a3a38', '#ff5a1f', 'lava', 1],
    ['Octopus Arms', 'gourd', '#ff7d6b', '#b52d5b', 'tentacles eyes'],
    ['Triple Perc Tower', 'tube', '#bfe4ff', '#2766d8', 'perc rings'],
    ['Frosty Beaker', 'beaker', '#eaf9ff', '#8fd3ee', 'ice perc'],
    ['Toxic Waste', 'barrel', '#c6e32a', '#22262a', 'hoops blobs'],
    ['Viking Horns', 'barrel', '#7d5a3c', '#ece2c8', 'horns hoops', 1],
    ['Black Widow', 'gourd', '#1d1b22', '#e02434', 'tentacles eyes', 1],
    ['Golden Trophy', 'hourglass', '#f2be3c', '#fff1b8', 'ears base', 1],
    ['Crystal Cave', 'beaker', '#d8b8ff', '#8f4dff', 'gems perc'],
    ['Shark Bite', 'rocket', '#6f8ea6', '#ffffff', 'teeth eyes fins', 1],
    ['Dragon Egg', 'egg', '#b3202c', '#ffb13b', 'studs horns', 1],
    ['Deep Freeze', 'tank', '#a4ecff', '#ffffff', 'ice spikes'],
    ['Neon Reactor', 'tube', '#5bff9d', '#ff3ea5', 'perc fins'],
    ['Royal Sceptre', 'hourglass', '#5b2bd6', '#ffd15c', 'gems rings crown'],
    ['Kraken', 'bubble', '#167a86', '#7ff0d0', 'tentacles eyes teeth'],
    ['Skull Crusher', 'egg', '#efe8d6', '#2a2426', 'sockets teeth', 1],
    ['Meteor', 'barrel', '#3b3440', '#ff7b2e', 'lava studs', 1],
    ['Diamond Dan', 'beaker', '#eafcff', '#9be8ff', 'gems ice rings'],
    ['Twin Horned Beast', 'gourd', '#6a1f2f', '#f0d9a8', 'horns eyes teeth', 1],
    ['Solid Gold Tower', 'tube', '#ffc93a', '#fff0b0', 'perc gems rings', 1],
    ['Warehouse Wrecker', 'barrel', '#ff8a1f', '#1c1f24', 'spikes hoops ears', 1],
    ['Monster Cone Ripper', 'monster', '#6fe03a', '#8a35ff', 'monster', 1]
  ].map(([name, shape, color, accent, deco, solid]) => ({ name, shape, color, accent, deco: deco.split(' '), solid: !!solid }));

  const V2 = (a, b) => new THREE.Vector2(a, b);
  const radiusAt = (p, y) => {
    for (let i = 1; i < p.length; i++) if (y <= p[i][1]) {
      const [r0, y0] = p[i - 1], [r1, y1] = p[i], k = y1 === y0 ? 1 : (y - y0) / (y1 - y0);
      return r0 + (r1 - r0) * k;
    }
    return p[p.length - 1][0];
  };
  const slice = (p, a, b) => [[radiusAt(p, a), a], ...p.filter(q => q[1] > a && q[1] < b), [radiusAt(p, b), b]];
  const lathe = (p, H, k, seg = 28, cap) => {
    const pts = p.map(([r, y]) => V2(r * k, y * H));
    if (cap) { pts.unshift(V2(0, p[0][1] * H)); pts.push(V2(0, p[p.length - 1][1] * H)); }
    return new THREE.LatheGeometry(pts, seg);
  };

  const weedMat = new THREE.MeshStandardMaterial({ color: '#5f9a35', roughness: 1, flatShading: true });
  const ashMat = new THREE.MeshStandardMaterial({ color: '#3a3733', roughness: 1, flatShading: true });

  // Returns a group standing on y = 0. userData holds the moving parts.
  function build(i) {
    const d = LIST[i], tier = i / (LIST.length - 1), P = SHAPES[d.shape];
    const H = d.shape === 'can' ? .3 : d.shape === 'jar' ? .36 : d.shape === 'monster' ? .62 : .42 + .14 * tier;
    const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m;
    };
    const metal = /Gold|Can$|Disco|Trophy/.test(d.name);
    const body = new THREE.MeshStandardMaterial({
      color: d.color, roughness: metal ? .22 : d.solid ? .45 : .08, metalness: metal ? .85 : 0, side: THREE.DoubleSide,
      transparent: !d.solid, opacity: d.solid ? 1 : .36, depthWrite: d.solid
    });
    const acc = new THREE.MeshStandardMaterial({ color: d.accent, roughness: .35, metalness: metal ? .5 : .05 });
    const dark = new THREE.MeshStandardMaterial({ color: '#14121a', roughness: .3 });
    const white = new THREE.MeshStandardMaterial({ color: '#fbf6e6', roughness: .4 });
    const R = y => radiusAt(P, y);

    // Water and milk sit inside the glass.
    const water = add(lathe(slice(P, .015, .24), H, .92, 24, true), new THREE.MeshStandardMaterial({ color: '#6fa7a0', transparent: true, opacity: .55, roughness: .1, depthWrite: false }));
    const milkMat = new THREE.MeshBasicMaterial({ color: '#f1efe6', transparent: true, opacity: 0, depthWrite: false });
    const milk = add(lathe(slice(P, .24, .985), H, .9, 24, true), milkMat);
    const shell = add(lathe(P, H, 1, 32), body);
    water.renderOrder = 1; milk.renderOrder = 2; shell.renderOrder = 3;
    if (d.solid) water.visible = false;
    const lip = add(new THREE.TorusGeometry(R(1), .006, 8, 28), acc, 0, H, 0); lip.rotation.x = Math.PI / 2;

    const ring = (y, t = .007, mat = acc) => { const m = add(new THREE.TorusGeometry(R(y) + .001, t, 8, 30), mat, 0, y * H, 0); m.rotation.x = Math.PI / 2; return m; };
    const around = (n, y, fn, off = 0) => { for (let k = 0; k < n; k++) { const a = off + k / n * Math.PI * 2; fn(a, Math.cos(a) * R(y), Math.sin(a) * R(y), k); } };
    const outward = (m, a, up = 0) => m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize());
    // The side facing the player when the bong is held.
    const FACE = Math.PI / 2;
    const at = (a, y, k = 1) => [Math.cos(a) * R(y) * k, y * H, Math.sin(a) * R(y) * k];

    const DECO = {
      label: () => add(new THREE.CylinderGeometry(R(.42) + .002, R(.42) + .002, H * .2, 28, 1, true), acc, 0, H * .42, 0),
      band: () => add(new THREE.CylinderGeometry(R(.52) + .003, R(.4) + .003, H * .13, 28, 1, true), acc, 0, H * .46, 0),
      cap: () => { ring(.9, .005); ring(.94, .005); },
      lid: () => add(new THREE.CylinderGeometry(R(.8) + .005, R(.8) + .005, .035, 28), acc, 0, H * .8, 0),
      hose: () => { ring(.3); ring(.33); ring(.36); },
      rings: () => [.36, .55, .8].forEach(y => ring(y)),
      hoops: () => [.12, .32, .52].forEach(y => ring(y, .009)),
      base: () => add(new THREE.CylinderGeometry(R(0) + .015, R(0) + .03, .03, 28), acc, 0, .012, 0),
      perc: () => [.42, .54, .66].forEach(y => {
        add(new THREE.CylinderGeometry(R(y) * .85, R(y) * .85, .006, 20), acc, 0, y * H, 0);
        for (let k = 0; k < 5; k++) add(new THREE.CylinderGeometry(.004, .004, .04, 6), acc, Math.cos(k * 1.257) * R(y) * .55, y * H - .02, Math.sin(k * 1.257) * R(y) * .55);
      }),
      ice: () => { for (let k = 0; k < 6; k++) { const m = add(new THREE.BoxGeometry(.032, .032, .032), new THREE.MeshStandardMaterial({ color: '#f4fdff', transparent: true, opacity: .75, roughness: .05 }), (k % 2 - .5) * .022, H * (.6 + k * .045), ((k >> 1) % 2 - .5) * .022); m.rotation.set(k, k * 2, k); } },
      eyes: () => [-.38, .38].forEach(o => { const y = .3, [x, yy, z] = at(FACE + o, y); add(new THREE.SphereGeometry(.026, 16, 12), white, x, yy, z); add(new THREE.SphereGeometry(.014, 12, 10), dark, x * 1.17, yy, z * 1.17); }),
      sockets: () => [-.4, .4].forEach(o => { const [x, y, z] = at(FACE + o, .3, .95); add(new THREE.SphereGeometry(.036, 16, 12), dark, x, y, z); }),
      teeth: () => { for (let k = -3; k <= 3; k++) { const [x, y, z] = at(FACE + k * .17, .17, 1.02), m = add(new THREE.ConeGeometry(.012, .035, 6), white, x, y, z); m.rotation.x = Math.PI; } },
      blobs: () => { for (let k = 0; k < 6; k++) add(new THREE.SphereGeometry(.018 + (k % 3) * .009, 14, 10), new THREE.MeshStandardMaterial({ color: d.accent === '#c8cdd4' ? '#ffd23c' : '#b7ff2a', emissive: '#ff5a00', emissiveIntensity: .35 }), Math.sin(k * 2) * .03, H * (.28 + k * .06), Math.cos(k * 2) * .03); },
      studs: () => [.12, .22, .32, .42].forEach((y, r) => around(10, y, (a, x, z) => add(new THREE.OctahedronGeometry(.013), acc, x, y * H, z), r * .31)),
      gems: () => [.14, .27, .5, .68].forEach((y, r) => around(8, y, (a, x, z) => add(new THREE.OctahedronGeometry(.016), new THREE.MeshStandardMaterial({ color: d.accent, roughness: .02, metalness: .3, emissive: d.accent, emissiveIntensity: .25 }), x, y * H, z), r * .4)),
      leaves: () => around(8, .6, (a, x, z) => { const m = add(new THREE.ConeGeometry(.014, .1, 5), acc, x, .6 * H, z); outward(m, a, 1.1); }),
      spikes: () => [.12, .26, .4].forEach((y, r) => around(9, y, (a, x, z) => outward(add(new THREE.ConeGeometry(.008, .045, 6), acc, x * 1.1, y * H, z * 1.1), a), r * .35)),
      fins: () => around(4, .08, (a, x, z) => { const m = add(new THREE.BoxGeometry(.07, .13, .008), acc, x * 1.35, .1 * H, z * 1.35); m.rotation.y = -a; }, .4),
      handle: () => { const m = add(new THREE.TorusGeometry(.045, .009, 8, 20, Math.PI * 1.2), acc, -.055, H * .8, 0); m.rotation.z = Math.PI * .45; },
      ears: () => [-1, 1].forEach(s => { const m = add(new THREE.TorusGeometry(.055, .01, 8, 22), acc, s * (R(.55) + .035), H * .55, 0); }),
      crown: () => around(7, 1, (a, x, z) => add(new THREE.ConeGeometry(.011, .045, 5), acc, x, H + .015, z)),
      lava: () => around(6, .5, (a, x, z, k) => { const m = add(new THREE.CylinderGeometry(.007, .012, H * (.3 + (k % 3) * .12), 6), new THREE.MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a00', emissiveIntensity: 1 }), x, H * .45, z); m.rotation.z = Math.cos(a) * .22; m.rotation.x = -Math.sin(a) * .22; }),
      horns: () => [-1, 1].forEach(s => curl(s, R(.4) * s, H * .42, 0, .17, .022, white)),
      tentacles: () => around(6, .12, (a, x, z) => {
        const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, .1 * H, z), new THREE.Vector3(x * 2.1, -.01, z * 2.1), new THREE.Vector3(x * 2, .075, z * 2));
        add(new THREE.TubeGeometry(c, 10, .011, 7), acc);
      }, .5),
      monster: () => {
        [-.42, .42].forEach(o => {
          const [x, y, z] = at(FACE + o, .33, .95);
          add(new THREE.SphereGeometry(.052, 20, 16), white, x, y, z);
          add(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshStandardMaterial({ color: '#ff3b1f', emissive: '#ff2a00', emissiveIntensity: .8 }), x * 1.13, y, z * 1.2);
          add(new THREE.SphereGeometry(.014, 12, 10), dark, x * 1.18, y, z * 1.33);
        });
        for (let k = -5; k <= 5; k++) {
          const [x, y, z] = at(FACE + k * .15, .17, 1.02);
          add(new THREE.ConeGeometry(.016, .055, 6), white, x, y + .02, z).rotation.x = Math.PI;
          add(new THREE.ConeGeometry(.013, .04, 6), white, x, y - .03, z);
        }
        [-1, 1].forEach(s => { curl(s, .13 * s, H * .46, 0, .26, .034, white); curl(s, .165 * s, H * .22, .04, .2, .026, acc); });
        [.08, .24, .4].forEach((y, r) => around(7, y, (a, x, z) => { if (Math.sin(a) < .3) outward(add(new THREE.ConeGeometry(.017, .07, 6), acc, x * 1.1, y * H, z * 1.1), a, .3); }, r * .4));
        [.6, .74, .9].forEach(y => ring(y, .013));
        around(9, 1, (a, x, z) => add(new THREE.ConeGeometry(.013, .055, 5), white, x, H + .01, z));
      }
    };
    function curl(s, x, y, z, len, thick, mat) {
      const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(x + s * len * .7, y + len * .05, z), c = new THREE.Vector3(x + s * len * .65, y + len * .85, z);
      const q = new THREE.QuadraticBezierCurve3(a, b, c);
      for (let k = 0; k < 9; k++) { const p = q.getPoint(k / 9), m = add(new THREE.SphereGeometry(thick * (1 - k / 10), 10, 8), mat, p.x, p.y, p.z); m.scale.y = 1.4; }
    }
    d.deco.forEach(k => DECO[k]());

    // Stem and cone piece. The cone gets bigger with every bong.
    const stem = new THREE.Group(), r0 = R(.2), bowlR = .02 + .062 * Math.pow(tier, .85), out = .075 + bowlR * .9;
    stem.position.set(0, H * .2, 0); stem.rotation.y = .72; g.add(stem);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.009 + tier * .005, .009 + tier * .005, 1, 10), d.name === 'Garden Hose Special' || i === 0 ? new THREE.MeshStandardMaterial({ color: '#3f9a45', roughness: .6 }) : acc);
    const A = new THREE.Vector3(r0 * .75, -.01, 0), B = new THREE.Vector3(r0 + out, .1, 0), dir = B.clone().sub(A);
    pipe.position.copy(A).addScaledVector(dir, .5); pipe.scale.y = dir.length();
    pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); stem.add(pipe);
    const bowl = new THREE.Group(); bowl.position.copy(B); stem.add(bowl);
    const bh = bowlR * 1.75;
    bowl.add(new THREE.Mesh(new THREE.LatheGeometry([V2(.008, -.012), V2(.011, 0), V2(bowlR * .55, bh * .35), V2(bowlR, bh), V2(bowlR * .9, bh), V2(bowlR * .45, bh * .35), V2(.004, .01)], 20),
      new THREE.MeshStandardMaterial({ color: i < 9 ? '#c99b3f' : d.accent, metalness: .75, roughness: .28, side: THREE.DoubleSide })));
    const heap = new THREE.IcosahedronGeometry(bowlR * .9, 2), hp = heap.attributes.position;
    for (let k = 0; k < hp.count; k++) { const n = 1 + Math.sin(hp.getX(k) * 900 + hp.getZ(k) * 700) * .09; hp.setXYZ(k, hp.getX(k) * n, hp.getY(k) * .55 * n, hp.getZ(k) * n); }
    heap.computeVertexNormals();
    const fill = new THREE.Mesh(heap, weedMat), ash = new THREE.Mesh(heap, ashMat);
    const ember = new THREE.Mesh(heap, new THREE.MeshBasicMaterial({ color: '#ff6a1c', transparent: true, opacity: 0 }));
    ember.scale.setScalar(1.03); bowl.add(fill, ash, ember);

    const bubbles = [];
    if (!d.solid) for (let k = 0; k < 14; k++) {
      const m = add(new THREE.SphereGeometry(.005 + (k % 4) * .0025, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 }));
      m.userData = { a: k * 2.4, r: .2 + (k % 5) * .13, s: .7 + (k % 3) * .35, o: k / 14 }; m.visible = false; bubbles.push(m);
    }

    const u = g.userData = { H, bowl, bh, fill, ash, ember, milkMat, bubbles, R };
    // f: how full the cone is. burn: 0..1 glow. smoke: 0..1 milk in the chamber.
    u.set = (f, burn, smoke, time) => {
      fill.visible = f > .02; fill.position.y = ash.position.y = ember.position.y = bh * (.35 + .62 * Math.max(f, .05));
      const s = .5 + .5 * f; fill.scale.setScalar(s); ash.scale.setScalar(s * 1.01); ember.scale.setScalar(s * 1.03);
      ash.visible = burn > 0 && f < .75; if (ash.visible) fill.visible = false;
      ember.visible = burn > 0; ember.material.opacity = burn * (.65 + .35 * Math.sin(time * 23));
      milkMat.opacity = smoke * .82;
      for (const b of bubbles) {
        b.visible = burn > .1; if (!b.visible) continue;
        const q = b.userData, y = (time * q.s + q.o) % 1;
        b.position.set(Math.cos(q.a + time * 3) * R(.12) * q.r, H * (.03 + y * .23), Math.sin(q.a + time * 3) * R(.12) * q.r);
      }
    };
    u.set(0, 0, 0, 0);
    return g;
  }

  const dispose = g => g.traverse(o => { if (o.geometry) { o.geometry.dispose(); if (o.material !== weedMat && o.material !== ashMat) o.material.dispose(); } });
  return { LIST, build, dispose, weedMat };
})();
