/* おとも(お供): 森で 好きな食べものを あげて なかよくなる 小さな子。
   なかよし が NEED に なったら なかまになり、ぼうけんに ついてきて てつだう。おうちでも いっしょ。1ぴきずつ つれていく。
   名前は まだ 仮(本人が 名前を きめたら DEFS の name を かえる)。
   保存: s.otomo = {fr: {kind: なかよしの数}, with: いっしょにいる kind か null} */
(function (g) {
  const NEED = 3;
  const DEFS = {
    // ひつじの子(クリーム色の もこもこ、黄色い お花の かんむり、ねむそうな目)
    sheep: {name: 'もこひつじ', likes: 'flower', help: 'heal', mon: 'sheep', col: '#fff3d6', chance: .35,
            helpTxt: 'ときどき ハートを 1つ もどしてくれる'},
    // 水の しずくの子(水いろの しずく、上に はすの葉)
    drop:  {name: 'みずしずく', likes: 'berry', help: 'shot', mon: 'drop', col: '#8fd8f6', chance: .35,
            helpTxt: 'ちかくの あいてに 水の たまを とばす'},
    // 森の あいてから なかまに なる子(12-11 本人「敵から仲間に」)。mon = adventure.js の MONS の id。
    // よわらせて「へとへと」の時に すきな たべものを あげると、たまに なかまに なる(chance)。キラの すがたは もっと まれ
    risu:   {name: 'どんぐりリス', likes: 'berry', help: 'acorn', mon: 'risu', col: '#c98a4a', h: .85, chance: .35,
             helpTxt: 'ちかくの あいてに どんぐりを なげる'},
    kinoko: {name: 'きのこのこ', likes: 'apple', help: 'slow', mon: 'kinoko', col: '#e8584a', h: .8, chance: .35,
             helpTxt: 'ときどき ねばねばの こなで あいてを ゆっくりにする'},
    chibimoko: {name: 'ちびもこ', likes: 'mushroom', help: 'cheer', mon: 'chibimoko', col: '#a8774a', h: .7, chance: .4,
             helpTxt: 'ときどき おうえんして こうげきを つよくする'},
    mokodon: {name: 'モコドン', likes: 'bigberry', help: 'bump', mon: 'mokodon', col: '#c8955f', h: 1.1, chance: .25,
             helpTxt: 'ときどき つのの たまで ドーンと こうげきする'}
  };
  // もこひつじ と みずしずく は 自分の 形(この ファイルの build)。ほかの mon の 子は adventure.js の モデル(protos)
  const protos = {};   // mon の モデル(adventure.js が よみおわったら 入れる)

  function data(s) { s.otomo = s.otomo || {fr: {}, with: null}; s.otomo.fr = s.otomo.fr || {}; s.otomo.kira = s.otomo.kira || {}; return s.otomo; }
  function friends(s) { const d = data(s); return Object.keys(DEFS).filter(k => (d.fr[k] || 0) >= NEED); }

  // ---- 形 ----
  function std(T, c, r = .8) { return new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0}); }
  function add(T, parent, geo, mat, x, y, z) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }

  function buildSheep(T) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const wool = std(T, '#fff3d6', .95), dark = std(T, '#6b3f1f', .6), cheek = std(T, '#f6a2a6', .7), leg = std(T, '#fbe9c6', .9);
    // まるい もこもこの からだ(ふちに 小さな玉。前は かおなので 玉を少なく)
    add(T, body, new T.SphereGeometry(.46, 22, 16), wool, 0, .55, 0).scale.set(1, .96, .92);
    const bump = new T.SphereGeometry(.13, 10, 8), N = 46;
    for (let i = 0; i < N; i++) {   // 球の上に まんべんなく ならべる(ふちが くもの形に なる)
      const y0 = 1 - (i + .5) / N * 2, rr = Math.sqrt(1 - y0 * y0), a = i * 2.39996, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (z > .55 && Math.abs(x) < .62 && y0 > -.55 && y0 < .5) continue;   // かおの ところは あける
      add(T, body, bump, wool, x * .41, .55 + y0 * .4, z * .38);
    }
    // みじかい 足 2本
    const legs = [-1, 1].map(s => { const l = add(T, body, new T.CapsuleGeometry(.075, .1, 4, 10), leg, s * .14, .1, .02); return l; });
    // かお: ねむそうな はんぶんの目、にっこり口、ピンクの ほっぺ
    const face = new T.Group(); face.position.set(0, .56, .4); body.add(face);
    const eyes = [-1, 1].map(s => { const e = add(T, face, new T.CircleGeometry(.07, 16, Math.PI, Math.PI), dark, s * .17, .05, .03); e.scale.set(1.15, 1, 1); return e; });
    const sm = add(T, face, new T.TorusGeometry(.045, .012, 4, 12, Math.PI), dark, 0, -.04, .04); sm.rotation.z = Math.PI;
    [-1, 1].forEach(s => add(T, face, new T.SphereGeometry(.06, 10, 8), cheek, s * .27, -.05, .0).scale.set(1, .85, .3));
    // 黄色い お花の かんむり
    const petal = std(T, '#ffd95a', .6), mid = std(T, '#f6a531', .6), pg = new T.SphereGeometry(.06, 8, 6), mg = new T.SphereGeometry(.045, 8, 6);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + .35, f = new T.Group(); f.position.set(Math.cos(a) * .4, .9 + (Math.sin(a) > 0 ? -.05 : .04), Math.sin(a) * .38); f.lookAt(Math.cos(a) * 2, 1.5, Math.sin(a) * 2); body.add(f);
      for (let k = 0; k < 5; k++) { const b = k / 5 * Math.PI * 2; add(T, f, pg, petal, Math.cos(b) * .07, Math.sin(b) * .07, 0).scale.set(1, 1, .5); }
      add(T, f, mg, mid, 0, 0, .012).scale.set(1, 1, .5);
    }
    return {root, body, eyes, legs, kind: 'sheep', h: 1.02};
  }

  function buildDrop(T) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    // しずくの形(下が まるく、上が とがる)
    const R = .42, pts = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI / 2; pts.push(new T.Vector2(Math.max(.001, R * Math.cos(a)), .42 + R * Math.sin(a))); }
    for (let i = 1; i <= 14; i++) { const u = i / 14; pts.push(new T.Vector2(Math.max(.02, R * Math.pow(1 - u, 1.3) * (1 + .4 * u * (1 - u)) + .02 * u), .42 + u * .56)); }
    const water = new T.MeshStandardMaterial({color: '#8fd8f6', roughness: .15, metalness: 0});
    add(T, body, new T.LatheGeometry(pts, 28), water, 0, 0, 0);
    // つやの ひかり
    const shine = new T.MeshBasicMaterial({color: '#e8f8ff'});
    const s1 = add(T, body, new T.SphereGeometry(.06, 10, 8), shine, -.2, .62, .28); s1.scale.set(.55, 1.5, .3); s1.rotation.z = -.5; s1.userData.noLine = true;
    const s2 = add(T, body, new T.SphereGeometry(.025, 8, 6), shine, -.27, .45, .31); s2.userData.noLine = true;
    // 目と口
    const dark = std(T, '#2a1a12', .25), face = new T.Group(); face.position.set(0, .36, .38); body.add(face);
    const eyes = [-1, 1].map(s => {
      const e = add(T, face, new T.SphereGeometry(.075, 14, 10), dark, s * .17, .02, 0); e.scale.z = .5;
      const h = add(T, e, new T.SphereGeometry(.026, 8, 6), new T.MeshBasicMaterial({color: '#ffffff'}), .025, .03, .06); h.userData.noLine = true;
      return e; });
    const sm = add(T, face, new T.TorusGeometry(.05, .011, 4, 12, Math.PI), dark, 0, -.08, .03); sm.rotation.z = Math.PI;
    // はすの葉(切れこみ つき)
    const pad = new T.Group(); pad.position.set(0, 1.0, 0); pad.rotation.set(.12, .6, -.08); body.add(pad);
    add(T, pad, new T.CylinderGeometry(.27, .27, .05, 28, 1, false, .35, Math.PI * 2 - .7), std(T, '#78cf6a', .7), 0, 0, 0);
    add(T, pad, new T.CylinderGeometry(.025, .03, .08, 8), std(T, '#5aa84f', .7), 0, -.05, 0);
    return {root, body, eyes, legs: [], kind: 'drop', h: 1.05};
  }

  // 森の あいての モデルから つくる子。モデルが まだ ない時は まるい かりの すがた(あとで つくりなおす)
  function buildMon(T, kind) {
    const D = DEFS[kind], root = new T.Group(), body = new T.Group(); root.add(body);
    const P = protos[D.mon], H = D.h || .9;
    if (P) {
      const sc = P.clone(true), hid = []; sc.traverse(o => { if (o.visible === false) hid.push(o); else if (o.isMesh) { o.frustumCulled = false; o.material = o.material.clone(); } });
      hid.forEach(o => o.parent && o.parent.remove(o));   // めを まわした わ や ほし は いらない
      const hold = new T.Group(); hold.add(sc); hold.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(hold), c = new T.Vector3(), sz = new T.Vector3(); box.getCenter(c); box.getSize(sz);
      const k = H / Math.max(sz.y, 1e-6); sc.position.set(-c.x, -box.min.y, -c.z); hold.scale.setScalar(k); body.add(hold);
    } else add(T, body, new T.SphereGeometry(H * .42, 16, 12), std(T, D.col || '#c9a77e'), 0, H * .42, 0);
    return {root, body, eyes: [], legs: [], kind, h: H, placeholder: !P};
  }
  // キラの すがた: きんいろに ひかって、ほしが まわる
  function kiraize(T, B) {
    B.root.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.set('#ffcf4a'); o.material.emissiveIntensity = .35; } });
    const st = new T.Group(); st.position.y = B.h * 1.05; B.body.add(st);
    for (let i = 0; i < 4; i++) { const m = add(T, st, new T.OctahedronGeometry(.07, 0), new T.MeshBasicMaterial({color: '#ffe066'}), Math.cos(i * 1.57) * .3, 0, Math.sin(i * 1.57) * .3); m.userData.noLine = true; }
    B.kiraStars = st; B.kira = true;
  }
  // 1ぴきぶん。update(dt, t, moving) で ぴょこぴょこ うごく。hop() で よろこぶ
  function make(T, kind, kira) {
    const B = kind === 'drop' ? buildDrop(T) : kind === 'sheep' ? buildSheep(T) : buildMon(T, kind);
    if (kira) kiraize(T, B);
    B.hit = []; B.root.traverse(o => { if (o.isMesh) B.hit.push(o); });
    let hopT = 0, blinkT = 2;
    B.hop = () => { hopT = .7; };
    B.update = (dt, t, moving) => {
      const b = B.body;
      if (hopT > 0) hopT -= dt;
      const hop = hopT > 0 ? Math.abs(Math.sin((.7 - hopT) / .7 * Math.PI * 2)) * .35 : 0;
      const step = moving ? Math.abs(Math.sin(t * 9)) * .12 : 0;
      b.position.y = hop + step;
      const sq = kind === 'drop' ? .06 * Math.sin(t * (moving ? 9 : 3)) : .03 * Math.sin(t * 2.4);
      b.scale.set(1 + sq, 1 - sq, 1 + sq);
      b.rotation.z = moving ? .1 * Math.sin(t * 9) : .04 * Math.sin(t * 1.3);
      B.legs.forEach((l, i) => { l.position.y = .1 + (moving ? .04 * Math.max(0, Math.sin(t * 9 + i * Math.PI)) : 0); });
      if (B.kiraStars) B.kiraStars.rotation.y = t * 2.5;
      if (kind === 'drop') { blinkT -= dt; const bl = blinkT < 0 ? .15 : 1; if (blinkT < -.12) blinkT = 2 + Math.random() * 3; B.eyes.forEach(e => { e.scale.y = bl; }); }
    };
    return B;
  }

  g.Otomo = {NEED, DEFS, data, friends, make, protos};
})(typeof window !== 'undefined' ? window : globalThis);
