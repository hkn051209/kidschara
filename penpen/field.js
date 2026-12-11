/* おでかけの原っぱ: 木・りんごの木・きのみのしげみ・きのこ・おはな・きらきらいし・池・たからばこ・ふわっこ(にげる生き物)。
   見つけたものは時間がたつとまた生える。 */
(function (g) {
  const R = 18.5;                       // 歩ける広さ(半径)
  const HOUSE = [0, 15];
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function build(T, chara) {
    const grp = new T.Group();
    const fav = new T.Color(chara.color || '#7fcfb4');
    const std = (c, r = .85, e) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0, emissive: e || '#000000'});
    const M = {grass: std('#a9d68b'), grass2: std('#9ccd7d'), dirt: std('#e2c99b'), trunk: std('#9a6b45'), leaf: std('#6dbb6f'), leaf2: std('#58a860'),
               bush: std('#4f9d5a'), berry: std('#e2465b', .4), apple: std('#e8503e', .35), rock: std('#b9b4ac', .9), water: std('#86cdee', .2),
               cap: std('#e8584a', .5), dot: std('#ffffff'), stem: std('#f6ead6')};
    const add = (geo, mat, x, y, z, p = grp) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const flat = (m) => { m.rotation.x = -Math.PI / 2; return m; };
    const rnd = rng(7);
    flat(add(new T.CircleGeometry(34, 64), M.grass, 0, 0, 0));
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rnd() * 20; flat(add(new T.CircleGeometry(1 + rnd() * 2.4, 20), M.grass2, Math.cos(a) * d, .004, Math.sin(a) * d)); }
    // 道(おうちから真ん中へ)
    for (let i = 0; i <= 14; i++) { const z = HOUSE[1] - 1.5 - i; flat(add(new T.CircleGeometry(.55 + (i % 2) * .1, 14), M.dirt, Math.sin(i * .5) * 1.4, .008, z)); }
    // Short paths branch toward the flower patch and pond.
    for (const [from, to] of [[[.3, 10], [-4.8, 4.5]], [[.3, 10], [8.4, -1.25]]]) {
      for (let i = 1; i <= 11; i++) {
        const t = i / 11, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t;
        flat(add(new T.CircleGeometry(.47, 14), M.dirt, x, .01, z));
      }
    }
    // 草
    const tuft = new T.InstancedMesh(new T.ConeGeometry(.05, .26, 4), std('#7cc36f'), 420);
    const mtx = new T.Matrix4();
    for (let i = 0; i < 420; i++) { const a = rnd() * 6.28, d = 2 + rnd() * 24; mtx.makeTranslation(Math.cos(a) * d, .12, Math.sin(a) * d); tuft.setMatrixAt(i, mtx); }
    grp.add(tuft);
    const colliders = [];
    const pick = [];   // {kind,id,obj,pos,r}
    const tree = (x, z, s = 1, apples) => {
      const t = new T.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); grp.add(t);
      add(new T.CylinderGeometry(.18, .26, 1.6, 10), M.trunk, 0, .8, 0, t);
      add(new T.SphereGeometry(1.05, 18, 14), M.leaf, 0, 2.05, 0, t);
      add(new T.SphereGeometry(.75, 16, 12), M.leaf2, .55, 1.75, .25, t);
      add(new T.SphereGeometry(.7, 16, 12), M.leaf, -.5, 1.8, -.2, t);
      colliders.push({x, z, r: .55 * s});
      if (apples) { const ap = new T.Group(); t.add(ap); [[.5, 1.7, .75], [-.55, 2.1, .6], [.2, 2.55, .7], [-.3, 1.55, .8]].forEach(p => add(new T.SphereGeometry(.12, 12, 10), M.apple, ...p, ap)); t.userData.fruit = ap; }
      return t;
    };
    // まわりの森(ここから外へは行かない)
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28 + rnd() * .1, d = 21 + rnd() * 3; if (Math.abs(Math.cos(a) * d) < 3 && Math.sin(a) > 0) continue; tree(Math.cos(a) * d, Math.sin(a) * d, 1.1 + rnd() * .5); }
    [[-6, 4], [5, 8], [-10, -3], [12, 4], [-3, -12], [4, -14], [-15, 6], [14, -12]].forEach(([x, z]) => tree(x, z, .9 + rnd() * .3));
    // 池
    flat(add(new T.CircleGeometry(3.3, 36), std('#cde9c0'), 9, .01, -5));
    const pond = flat(add(new T.CircleGeometry(3, 36), M.water, 9, .02, -5));
    [[8, -4], [10.2, -6], [9.3, -3.4]].forEach(([x, z]) => flat(add(new T.CircleGeometry(.32, 14, .4, 5.6), std('#6fbf73'), x, .03, z)));
    colliders.push({x: 9, z: -5, r: 3.1});
    // Labels and props sit beside the paths, outside the walking line.
    const scenery = new T.Group(); grp.add(scenery);
    let sceneryLoaded = false;
    function showScenery() {
      if (sceneryLoaded || !g.Scenery) return;
      sceneryLoaded = true;
      const place = (name, options) => g.Scenery.place(T, name, scenery, options);
      function sign(x, z, yaw, text, color) {
        place('sign', {height: 1.6, x, z, yaw});
        const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
        const pen = canvas.getContext('2d');
        pen.fillStyle = '#fff4d5'; pen.fillRect(0, 0, 256, 64);
        pen.fillStyle = color; pen.font = 'bold 28px sans-serif'; pen.textAlign = 'center';
        pen.textBaseline = 'middle'; pen.fillText(text, 128, 32);
        const map = new T.CanvasTexture(canvas); map.encoding = T.sRGBEncoding;
        const label = new T.Sprite(new T.SpriteMaterial({map, depthWrite: false}));
        label.position.set(x, 1.88, z); label.scale.set(2, .5, 1); scenery.add(label);
      }
      sign(-1.85, 10.9, -.35, 'はなの こみち', '#963c54');
      sign(1.85, 10.9, .45, 'いけの ほとり', '#24636d');
      const bench = {width: 1.65, x: 7.6, z: -1.45, yaw: .22};
      place('bench', bench).then(model => {
        if (!model) return;
        const at = offset => new T.Vector3(
          bench.x + Math.sin(bench.yaw) * offset, 0, bench.z + Math.cos(bench.yaw) * offset);
        const seat = at(.045).setY(new T.Box3().setFromObject(model).max.y);
        colliders.push({x: bench.x, z: bench.z, r: .58});
        pick.push({kind: 'bench', obj: model, pos: at(1.1), seat, yaw: bench.yaw});
      });
      place('reeds', {height: .55, x: 10.7, z: -2.8});
      place('lily_small', {width: .65, x: 8.5, y: .045, z: -4.6});
      place('lily_small', {width: .48, x: 10.1, y: .045, z: -5.7, yaw: 1});
    }
    // 岩
    [[-12, 10], [6, -9], [13, 1], [-8, -9], [-16, -2], [2, 4]].forEach(([x, z]) => { const r = add(new T.DodecahedronGeometry(.6 + rnd() * .4, 0), M.rock, x, .3, z); r.scale.y = .7; r.rotation.y = rnd() * 3; colliders.push({x, z, r: .75}); });
    // おうち(タップでかえる)
    const house = new T.Group(); house.position.set(HOUSE[0], 0, HOUSE[1] + 1.6); grp.add(house);
    add(new T.BoxGeometry(3, 2, 2), std('#fbf3e6'), 0, 1, 0, house);
    const roof = add(new T.ConeGeometry(2.4, 1.5, 4), std(fav.clone().multiplyScalar(.9)), 0, 2.75, 0, house); roof.rotation.y = Math.PI / 4;
    const hd = add(new T.BoxGeometry(.8, 1.3, .1), std('#b98552'), 0, .65, -1.02, house);
    colliders.push({x: HOUSE[0], z: HOUSE[1] + 1.6, r: 1.9});
    pick.push({kind: 'house', id: 'house', obj: house, pos: new T.Vector3(HOUSE[0], 0, HOUSE[1] - .9), r: 1});

    // 見つけられるもの
    const spots = [];
    const spot = (kind, id, x, z, obj, r = .6) => { const s = {kind: 'spot', item: kind, id, obj, pos: new T.Vector3(x, 0, z), r}; spots.push(s); pick.push(s); return s; };
    [[-4, -4], [7, 12], [-13, -8]].forEach(([x, z], i) => { const t = tree(x, z, 1.1, true); spot('apple', 'apple' + i, x, z, t, 1.1); });
    [[-7, 9], [3, -6], [11, -12], [-15, 2], [15, 7]].forEach(([x, z], i) => {
      const b = new T.Group(); b.position.set(x, 0, z); grp.add(b);
      add(new T.SphereGeometry(.55, 14, 10), M.bush, 0, .42, 0, b); add(new T.SphereGeometry(.42, 14, 10), M.bush, .45, .32, .1, b); add(new T.SphereGeometry(.4, 14, 10), M.leaf2, -.4, .3, .15, b);
      const fr = new T.Group(); b.add(fr); [[.2, .7, .38], [-.25, .55, .45], [.55, .45, .35], [-.5, .35, .45], [0, .4, .55]].forEach(p => add(new T.SphereGeometry(.07, 10, 8), M.berry, ...p, fr));
      b.userData.fruit = fr; colliders.push({x, z, r: .55}); spot('berry', 'berry' + i, x, z, b, .9);
    });
    [[-5.6, 3.2], [4.2, 7.1], [-9.2, -2.2], [-2.4, -10.6], [12.8, 3]].forEach(([x, z], i) => {
      const m = new T.Group(); m.position.set(x, 0, z); grp.add(m);
      add(new T.CylinderGeometry(.06, .08, .22, 10), M.stem, 0, .11, 0, m);
      const cap = add(new T.SphereGeometry(.2, 16, 10, 0, 6.29, 0, 1.6), M.cap, 0, .2, 0, m); cap.scale.y = .8;
      [[.08, .3, .1], [-.1, .32, .04], [0, .35, -.1]].forEach(p => add(new T.SphereGeometry(.03, 8, 6), M.dot, ...p, m));
      spot('mushroom', 'mush' + i, x, z, m, .5);
    });
    [[-2, 8], [6, 2], [-11, 4], [1, -3], [-6, -14], [16, -4]].forEach(([x, z], i) => {
      const f = new T.Group(); f.position.set(x, 0, z); grp.add(f);
      const cols = ['#ff8fb1', '#ffd166', '#a78bfa', '#ffffff'];
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26, d = .18 + (k % 2) * .12;
        add(new T.CylinderGeometry(.015, .015, .3, 5), std('#5fae57'), Math.cos(a) * d, .15, Math.sin(a) * d, f);
        const h = add(new T.SphereGeometry(.07, 10, 8), std(cols[(i + k) % 4]), Math.cos(a) * d, .32, Math.sin(a) * d, f); h.scale.y = .55;
      }
      spot('flower', 'flower' + i, x, z, f, .6);
      if (g.Scenery) {
        const stem = f.children.slice();
        const color = ['red', 'yellow', 'purple'][i % 3];
        const cluster = new T.Group();
        // The existing pick group still hides and respawns the collectible.
        Promise.all([[-.24, -.13], [.21, .08], [0, .23]].map(([dx, dz], j) =>
          g.Scenery.place(T, 'flower_' + color + 'A', cluster, {height: .38 + j * .06, x: dx, z: dz, yaw: j * 1.7})
        )).then(models => {
          if (!models.every(Boolean)) return;
          f.remove(...stem);
          f.add(cluster);
        });
      }
    });
    [[5.6, -8.4], [-16, -4.5], [12, 1.2]].forEach(([x, z], i) => {
      const s = new T.Group(); s.position.set(x, 0, z); grp.add(s);
      const c = add(new T.OctahedronGeometry(.2, 0), new T.MeshStandardMaterial({color: '#9be7ff', roughness: .1, emissive: '#7fd8ff', emissiveIntensity: .45}), 0, .3, 0, s); c.scale.y = 1.4;
      s.userData.spin = c; spot('stone', 'stone' + i, x, z, s, .5);
    });
    // たからばこ(1日1回)
    const chest = new T.Group(); chest.position.set(-13, 0, -12.5); grp.add(chest);
    flat(add(new T.CircleGeometry(1.4, 24), std('#b8dd9c'), 0, .01, 0, chest));
    add(new T.BoxGeometry(1, .55, .7), std('#a66a3c', .6), 0, .28, 0, chest);
    const lid = new T.Group(); lid.position.set(0, .55, -.35); chest.add(lid);
    const lidm = add(new T.CylinderGeometry(.35, .35, 1, 16, 1, false, 0, Math.PI), std('#b8774a', .6), 0, 0, .35, lid); lidm.rotation.z = Math.PI / 2;
    add(new T.BoxGeometry(1.04, .1, .74), std('#f2c14e', .3), 0, .3, 0, chest);
    const glow = add(new T.SphereGeometry(.25, 12, 10), new T.MeshBasicMaterial({color: '#fff3b0', transparent: true, opacity: 0}), 0, .7, 0, chest);
    colliders.push({x: -13, z: -12.5, r: .7});
    const chestPick = {kind: 'chest', id: 'chest', obj: chest, pos: new T.Vector3(-13, 0, -11.5), r: .9, lid, glow};
    pick.push(chestPick);

    // ふわっこ
    const critters = [];
    const fcols = ['#fffaf0', '#ffe3ef', '#e6f4ff'];
    for (let i = 0; i < 3; i++) {
      const c = new T.Group(); grp.add(c);
      const body = add(new T.SphereGeometry(.26, 18, 14), std(fcols[i], 1), 0, .28, 0, c);
      [-1, 1].forEach(s => { add(new T.SphereGeometry(.035, 8, 6), std('#2a1d18', .3), s * .09, .33, .23, c); });
      [-1, 1].forEach(s => { const a = add(new T.CylinderGeometry(.012, .012, .22, 5), std('#c9a77e'), s * .1, .58, 0, c); a.rotation.z = -s * .4; add(new T.SphereGeometry(.04, 8, 6), std('#ffd166'), s * .16, .69, 0, c); });
      const a0 = i * 2.1;
      c.position.set(Math.cos(a0) * 8, 0, Math.sin(a0) * 8 - 2);
      const cr = {kind: 'critter', id: 'fluff' + i, obj: c, pos: c.position, r: .5, body, goal: c.position.clone(), wait: 0, tired: 0, flee: 0, t: rnd() * 10, gone: false};
      critters.push(cr); pick.push(cr);
    }
    return {group: grp, showScenery, pick, spots, critters, chest: chestPick, colliders, house, R, start: new T.Vector3(HOUSE[0], 0, HOUSE[1] - .2), pond};
  }

  // 円のじゃまものから押し出す
  function push(p, colliders, r = .35) {
    for (const c of colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m) { const k = d < 1e-4 ? 1 : m / d; p.x = c.x + (d < 1e-4 ? m : dx * k); p.z = c.z + dz * (d < 1e-4 ? 0 : k); }
    }
    const d = Math.hypot(p.x, p.z);
    if (d > R) { p.x *= R / d; p.z *= R / d; }
  }

  // 生える・にげるなど毎フレームの動き
  function update(F, dt, ctx) {
    const {now, avail, me, chasing} = ctx;
    for (const s of F.spots) {
      const on = avail(s.id);
      if (s.obj.userData.fruit) s.obj.userData.fruit.visible = on; else s.obj.visible = on;
      if (s.obj.userData.spin) s.obj.userData.spin.rotation.y += dt * 1.5;
    }
    const ch = F.chest, ready = ctx.chestReady;
    ch.glow.material.opacity = ready ? .35 + .25 * Math.sin(now / 300) : 0;
    ch.lid.rotation.x += ((ch.open ? -1.6 : 0) - ch.lid.rotation.x) * Math.min(1, dt * 6);
    for (const c of F.critters) {
      c.obj.visible = avail(c.id); c.gone = !c.obj.visible;
      if (c.gone) continue;
      c.t += dt;
      const dx = c.pos.x - me.x, dz = c.pos.z - me.z, dist = Math.hypot(dx, dz);
      let speed = 0;
      if (chasing === c || dist < 2.6) {
        if (c.flee <= 0) c.tired = 0;
        c.flee = 1.5; c.tired += dt;
        speed = Math.max(1.1, 3.2 - c.tired * .9);  // はじめは速いけど、すぐ つかれる
        const a = Math.atan2(dz, dx) + Math.sin(c.t * 2) * .5;
        c.goal.set(c.pos.x + Math.cos(a) * 2, 0, c.pos.z + Math.sin(a) * 2);
      } else {
        c.flee -= dt; c.wait -= dt;
        if (c.wait <= 0) { const a = Math.random() * 6.28; c.goal.set(c.pos.x + Math.cos(a) * 3, 0, c.pos.z + Math.sin(a) * 3); c.wait = 2 + Math.random() * 3; }
        speed = c.pos.distanceTo(c.goal) > .2 ? .9 : 0;
      }
      if (speed > 0) {
        const vx = c.goal.x - c.pos.x, vz = c.goal.z - c.pos.z, l = Math.hypot(vx, vz) || 1;
        c.pos.x += vx / l * speed * dt; c.pos.z += vz / l * speed * dt;
        push(c.pos, F.colliders, .3);
        c.obj.rotation.y = Math.atan2(vx, vz);
      }
      c.body.position.y = .28 + (speed > 0 ? .18 * Math.abs(Math.sin(c.t * (speed > 1.5 ? 12 : 7))) : .02 * Math.sin(c.t * 3));
    }
  }
  g.Field = {build, update, push, R};
})(typeof window !== 'undefined' ? window : globalThis);
