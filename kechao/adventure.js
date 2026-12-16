/* ぼうけん: じぶんで動かして、つながった森を あるきまわる(半分ひらけた世界)。
   - 場所: キャンプ → はらっぱ → きのこのもり / かわべり → (いばらの とびら) → おくのもり。AREAS と PATHS で形がきまる
   - 森にすむもの: ちびもこ(あちこち)・モコドン(きのこのもり)・キリカブン(おくのもり、ちゅうボス)。近づくと気づいて向かってくる。
     はなれると あきらめて もどる。やっつけると 少したって また出てくる(respawn)
   - モコドンに かつと おくのもりへの とびらが ひらく。たき火の そばで ハートが もどる。光っている所を通ると さがしものが ひろえる
   - たたかいかた(キャラごと): chara.fight = 'float_weapon'(うかぶけん) | 'magic'(まほう) | 'both'(けんで たたいて、わざは まほう)
   - もちもの(出発前にえらぶ): わざボタンの中身が変わる。こうげき / かいふく / じゃま。ROLES に足せば増やせる
   操作: 画面の左でスティック、右に こうげき(おしっぱなしで連続)・よける・わざ・ねらう。右のあいている所をなぞると視点。
   キーボード WASD/矢印・J・K・U・L・Q/E、ゲームパッド(左スティック/右スティック/A・B・Y・R1)でも動く。 */
(function (g) {
  const AR = 12.5;  // ひろばの半径

  // ---- たたかいかた ----
  const STYLES = {
    float_weapon: {label: 'うかぶけん', shot: false, dmg: [10, 10, 18], dur: [.36, .36, .55], reach: [1.35, 1.35, 1.9]},
    magic:        {label: 'まほう',     shot: true,  dmg: [8, 8, 15],   dur: [.32, .32, .5],  speed: 13, size: [.2, .2, .34]},
    // りょうほう: こうげきボタンは うかぶけん、わざボタンは まほう(中身は もちもので かわる)
    both:         {label: 'けん＋まほう', shot: false, skillShot: true, dmg: [10, 10, 18], dur: [.36, .36, .55], reach: [1.35, 1.35, 1.9], speed: 13, size: [.2, .2, .36]}
  };
  // ---- もちもの(わざ) ----
  const ROLES = {
    power: {label: 'ちからのほし',   role: 'こうげき', desc: 'わざ: つよい いちげき',          cd: 8,  col: '#f2b33d'},
    heal:  {label: 'いやしのはっぱ', role: 'かいふく', desc: 'わざ: ハートが 2つ もどる',      cd: 12, col: '#6cc46f'},
    slow:  {label: 'ねばねばのたね', role: 'じゃま',   desc: 'わざ: あいてが ゆっくり・よわく', cd: 12, col: '#a77be0'},
    // need: この もちものを もっている時だけ えらべる(もちもの作りで つくる)
    guard: {label: 'まもりのこうら', role: 'まもり',   desc: 'わざ: しばらく こうげきを ぜんぶ ふせぐ', cd: 14, col: '#5aa9e6', need: 'kora'}
  };
  // そだつと おぼえる わざ(stage: 1=こども 2=おとな)
  const WAZA = [
    {stage: 1, id: 'star', name: 'きらりスター',  desc: 'わざの あとに ほしが 3つ とんでいく'},
    {stage: 2, id: 'ring', name: 'ひかりの わ',   desc: 'こうげきの 3かいめで まわりに ひかりの わが ひろがる。ぶきも おおきく なる'}
  ];

  // ---- あいて ----
  function monParts(T) {
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const std = (c, r = .9, e) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const add = (geo, mat, x, y, z, p = body) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    return {root, body, std, add, eyes: [], brows: [], dizzy: [], legs: [], mats: [], stars: null};
  }
  // 動かない部分を 色ごとに 1つに まとめる(タブレットで かるくするため)
  function mergeStatic(T, P) {
    const keep = new Set(), mark = o => o.traverse(c => keep.add(c));
    [...P.legs, ...(P.arms || []), ...P.eyes, ...(P.cheeks||[]), ...P.brows, ...P.dizzy].forEach(mark); if (P.stars) mark(P.stars);
    P.body.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(P.body.matrixWorld).invert(), groups = new Map(), dead = [];
    P.body.traverse(o => {
      if (!o.isMesh || keep.has(o) || !o.material.isMeshStandardMaterial) return;
      for (let q = o.parent; q && q !== P.body; q = q.parent) if (keep.has(q)) return;
      const k = o.material.color.getHexString() + '|' + o.material.roughness;
      if (!groups.has(k)) groups.set(k, {mat: o.material, list: []});
      groups.get(k).list.push(o); dead.push(o);
    });
    groups.forEach(({mat, list}) => {
      let n = 0; const parts = list.map(o => { const gm = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
        gm.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); n += gm.attributes.position.count; return gm; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
      parts.forEach(gm => { pos.set(gm.attributes.position.array, off * 3); nor.set(gm.attributes.normal.array, off * 3); off += gm.attributes.position.count; gm.dispose(); });
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
      geo.computeBoundingSphere(); P.body.add(new T.Mesh(geo, mat));
    });
    dead.forEach(o => o.parent.remove(o));
  }
  function finishParts(T, P, face, eyeX, eyeY, eyeZ, eyeR, top) {
    P.dizzy = [-1, 1].map(s => { const r = P.add(new T.TorusGeometry(eyeR * .9, eyeR * .25, 6, 14), P.std('#1e1410'), s * eyeX, eyeY, eyeZ + .02, face); r.visible = false; return r; });
    if(!P.cheeks)P.cheeks=[-1,1].map(side=>{
      const c=P.add(new T.SphereGeometry(eyeR*1.3,10,7),P.std('#ff9585'),side*eyeX*1.35,eyeY-eyeR*1.51,eyeZ-.04,face);
      c.scale.set(1.1,.75,.3);return c;
    });
    P.stars = new T.Group(); P.stars.position.y = top; P.body.add(P.stars); P.stars.visible = false;
    for (let i = 0; i < 4; i++) P.add(new T.OctahedronGeometry(.1, 0), new T.MeshBasicMaterial({color: '#ffd84d'}), Math.cos(i * 1.57) * .55, 0, Math.sin(i * 1.57) * .55, P.stars);
    mergeStatic(T, P);
    P.body.traverse(o => { if (o.isMesh && o.material.emissive && P.mats.indexOf(o.material) < 0) P.mats.push(o.material); });
    return P;
  }
  // ---- 形の小道具 ----
  // p1→p2 に、太さが r1→r2 に細くなる つつ(つの・えだ用)
  function seg(T, P, a, b, r1, r2, mat, parent) {
    const d = new T.Vector3().subVectors(b, a), L = d.length();
    const m = P.add(new T.CylinderGeometry(r2, r1, L, 10), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, parent);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m;
  }
  // 葉っぱの かんむり(つるに 葉っぱが ならぶ)
  function leafRing(T, P, parent, y, r, n, size, cols) {
    const vine = P.add(new T.TorusGeometry(r, size * .12, 6, 28), P.std('#4f8f45'), 0, y, 0, parent); vine.rotation.x = Math.PI / 2;
    const mats = cols.map(c => P.std(c)), geo = new T.SphereGeometry(size, 7, 5);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, l = P.add(geo, mats[i % mats.length], Math.cos(a) * r, y + (i % 2 ? .03 : -.02), Math.sin(a) * r, parent);
      l.scale.set(.6, .3, 1); l.rotation.set(0, -a + (i % 2 ? .5 : -.5), .35 * (i % 2 ? 1 : -1));
    }
  }
  // もこもこの かたまり(まわりに 小さい玉を つけて、くものような ふちにする)
  // open: 前(+z)に 玉を つけない(かおを かくさない)、top: 上半分だけ
  function fluff(T, P, mat, cx, cy, cz, sx, sy, sz, n, pr, parent, open, top) {
    P.add(new T.SphereGeometry(1, 18, 12), mat, cx, cy, cz, parent).scale.set(sx, sy, sz);
    const geo = new T.SphereGeometry(pr, 9, 7);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, v = top ? (i % 2) * .8 + .1 : (i % 3) - 1, c = Math.sqrt(1 - .28 * v * v);
      if (open && Math.sin(a) > .35 && !(top && v > .7)) continue;
      P.add(geo, mat, cx + Math.cos(a) * sx * .92 * c, cy + v * sy * .55, cz + Math.sin(a) * sz * .92 * c, parent);
    }
  }
  // 目(黒目に 白い光)
  function eye(T, P, face, x, y, z, r) {
    const e = P.add(new T.SphereGeometry(r, 14, 10), P.std('#2a1a12', .25), x, y, z, face); e.scale.z = .55;
    const h = new T.Mesh(new T.SphereGeometry(r * .32, 8, 6), new T.MeshBasicMaterial({color: '#ffffff'})); h.position.set(r * .3, r * .35, r * .8); e.add(h);
    return e;
  }

  // ちびもこ(本人のデザイン): 茶色の もこもこ、クリーム色の かおと むね、小さな つの、たれ耳、葉っぱの かんむり、こげ茶の ひづめ
  const CHIBI_COL = {fur: '#b75629', cream: '#ffe5bc', horn: '#ffc969', hoof: '#553439', brow: '#683122', cheek: '#ff807c', leaf: ['#148574', '#97c941']};
  function buildChibi(T, col = CHIBI_COL) {
    const P = monParts(T), {add, std} = P, fur = std(col.fur), cream = std(col.cream), hoof = std(col.hoof, .6);
    // からだ(あたまより すこし小さい たまご形、前に クリーム色の むね)
    fluff(T, P, fur, 0, .98, -.22, .6, .52, .78, 22, .2, undefined, true);
    add(new T.SphereGeometry(.5, 16, 12), cream, 0, .9, .42).scale.set(.72, .78, .4);
    [-1, 1].forEach(s2 => add(new T.SphereGeometry(.2, 9, 7), fur, s2 * .42, 1.12, .38));   // むねの まわりの もこもこ
    add(new T.SphereGeometry(.5, 14, 10), cream, 0, .6, -.2).scale.set(.8, .28, 1.2);   // おなか
    // あし(みじかい 4本、ひづめは こげ茶)
    P.legs = [[-.27, .3], [.27, .3], [-.27, -.62], [.27, -.62]].map(([x, z]) => {
      const l = add(new T.CylinderGeometry(.15, .16, .56, 12), fur, x, .34, z);
      add(new T.CylinderGeometry(.17, .18, .16, 12), hoof, 0, -.24, 0, l); return l; });
    // あたま(大きめ、かおは クリーム色で 下 2/3)
    const head = new T.Group(); head.position.set(0, 1.74, .36); head.scale.setScalar(1.18); P.body.add(head);
    fluff(T, P, fur, 0, .05, -.06, .66, .62, .58, 20, .2, head, true);
    [[-.32, .5, 0], [-.1, .62, -.04], [.14, .62, .02], [.34, .5, -.02], [-.18, .52, .22], [.2, .54, .2]].forEach(([x, y, z]) => add(new T.SphereGeometry(.22, 10, 8), fur, x, y, z, head));
    [-1, 1].forEach(s => {   // たれ耳(外が茶色、内がわ クリーム)
      const ear = new T.Group(); ear.position.set(s * .6, -.02, .08); ear.rotation.set(0, s * .25, s * -.28); head.add(ear);
      add(new T.SphereGeometry(.34, 12, 10), fur, s * .22, -.04, 0, ear).scale.set(1, .52, .55);
      add(new T.SphereGeometry(.25, 10, 8), cream, s * .27, -.05, .13, ear).scale.set(.95, .44, .25);
      const h = add(new T.ConeGeometry(.12, .3, 10), std(col.horn, .5), s * .3, .82, -.04, head); h.rotation.z = -s * .2; });
    leafRing(T, P, head, .5, .62, 15, .21, col.leaf);
    // 双葉の耳飾り・木の実の首飾り。おとものモデルは別のまま。
    const jewel=std('#e44b29'), sprout=std('#3b9553');
    for(const x of [-1,1]){
      const l=add(new T.SphereGeometry(.23,10,7),sprout,x*.14,.91,0,head);l.scale.set(1,.42,.47);l.rotation.z=x*.54;
      add(new T.SphereGeometry(.095,9,7),jewel,x*.57,.4,.38,head);
      add(new T.SphereGeometry(.065,9,7),std('#ffb640'),x*.47,.32,.41,head);
      add(new T.SphereGeometry(.15,10,8),cream,x*.41,-.16,.42,head).scale.set(1.05,.8,.72);
    }
    add(new T.SphereGeometry(.14,12,9),std('#ffc33c'),0,.78,.61);
    add(new T.SphereGeometry(.24,12,8),cream,0,1.25,-.95).scale.set(1,1.2,1);
    const face = new T.Group(); face.position.set(0, -.12, .42); head.add(face);
    add(new T.SphereGeometry(.5, 20, 14), cream, 0, -.02, -.08, face).scale.set(1.1, .92, .5);
    P.eyes = [-1, 1].map(s => eye(T, P, face, s * .209, .068, .15, .111));
    P.brows = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * .2, .27, .12); face.add(w); const b = add(new T.CapsuleGeometry(.026, .13, 3, 6), std(col.brow), 0, 0, 0, w); b.rotation.z = Math.PI / 2; return w; });
    P.cheeks=[-1,1].map(s=>{
      const cheek=add(new T.SphereGeometry(.085,10,8),std(col.cheek),s*.32,-.1,.1,face);
      cheek.scale.set(1.1,.75,.3);return cheek;
    });
    const sm = add(new T.TorusGeometry(.065, .015, 4, 12, Math.PI), std(col.brow), 0, -.12, .15, face); sm.rotation.z = Math.PI;
    P.browBase = -.08;
    return finishParts(T, P, face, .19, .07, .12, .09, 2.8);
  }
  // モコドン(本人のデザイン): 大きな もこもこ、まがった 太い つの、葉っぱの かんむり、むすっと まゆ、茶色の はな、ふさの しっぽ
  function buildMoko(T) {
    const P = monParts(T), {add, std} = P, fur = std('#764137'), cream = std('#ffd898'), hoof = std('#3a2831', .6), snout = std('#7b3930', .6), dark = std('#4a2c1c');
    fluff(T, P, fur, 0, 1.2, -.3, 1.1, .9, 1.2, 24, .4, undefined, true);
    [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) add(new T.SphereGeometry(.36, 10, 8), fur, s * (.55 + i * .15), .6 + (i % 2) * .08, .7 - i * .5); });   // すその もこもこ
    add(new T.SphereGeometry(1, 16, 12), cream, 0, .62, -.2).scale.set(.75, .28, 1.05);   // おなか
    P.legs = [[-.6, .55], [.6, .55], [-.6, -.85], [.6, -.85]].map(([x, z]) => {
      const l = add(new T.CylinderGeometry(.27, .3, .55, 12), fur, x, .33, z);
      add(new T.CylinderGeometry(.32, .34, .2, 12), hoof, 0, -.24, .02, l); return l; });
    const tail = new T.Group(); tail.position.set(0, 1.35, -1.42); P.body.add(tail);   // ふさの しっぽ(おしりから 下に たれる)
    seg(T, P, new T.Vector3(0, 0, 0), new T.Vector3(0, -.42, -.12), .12, .1, fur, tail);
    add(new T.SphereGeometry(.2, 12, 10), fur, 0, -.58, -.14, tail).scale.set(1, 1.5, .85);
    const head = new T.Group(); head.position.set(0, 1.82, .74); head.scale.setScalar(1.12); P.body.add(head);
    fluff(T, P, fur, 0, .15, -.32, .6, .56, .46, 10, .22, head, true, true);
    const hornM = std('#f5e3c4', .5);
    [-1, 1].forEach(s => {   // まがった 太い つの(よこに出て 上に まがる)
      const pts = [[.34, .52, -.08], [.6, .66, -.08], [.78, .92, -.1], [.79, 1.18, -.1], [.66, 1.4, -.08]].map(([x, y, z]) => new T.Vector3(s * x, y, z)), rs = [.22, .21, .18, .14, .09, .03];
      for (let i = 0; i < pts.length - 1; i++) { seg(T, P, pts[i], pts[i + 1], rs[i], rs[i + 1], hornM, head); add(new T.SphereGeometry(rs[i + 1], 10, 8), hornM, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z, head); }
      const ear = add(new T.SphereGeometry(.3, 12, 10), fur, s * .7, .12, .1, head); ear.scale.set(1, .62, .62); ear.rotation.z = s * -.2; });
    leafRing(T, P, head, .52, .6, 15, .19, ['#348763', '#91ba34']);
    const pine=std('#12534b'), moss=std('#2d8863'), sun=std('#ffb126');
    for(let i=0;i<13;i++){
      const a=i*6.283/13;
      const q=add(new T.OctahedronGeometry(1),i%2?pine:moss,Math.sin(a)*.92,
        1.77+Math.cos(a)*.92,.78);
      q.rotation.z=-a;q.scale.set(.36,.58,.26);
    }
    for(const side of [-1,1]){
      const l=add(new T.TorusGeometry(.17,.036,6,16),sun,side*.76,.94,-.1,head);l.rotation.x=1.57;
      for(let j=0;j<3;j++)add(new T.SphereGeometry(.07,9,6),j===2?sun:std('#e64529'),side*(.42+.09*j),.54+.05*(j%2),.39,head);
    }
    add(new T.OctahedronGeometry(.25),sun,0,.62,.63,head).scale.set(.75,1.3,.7);
    add(new T.OctahedronGeometry(.15),pine,0,.62,.74,head).scale.set(.75,1.3,.7);
    const face = new T.Group(); face.position.set(0, -.04, .48); head.add(face);
    fluff(T, P, cream, 0, -.04, 0, .7, .66, .32, 16, .17, face, true);
    [-.34, -.12, .12, .34].forEach((x, i) => add(new T.SphereGeometry(.17, 9, 7), cream, x, -.64 - (i % 3 ? .06 : 0), .02, face));   // あごひげの もこもこ   // もこもこの クリーム色の かお
    add(new T.SphereGeometry(.17, 14, 10), snout, 0, -.1, .34, face).scale.set(1.4, 1, .8);
    [-1, 1].forEach(s => add(new T.SphereGeometry(.035, 8, 6), dark, s * .09, -.09, .47, face));
    P.eyes = [-1, 1].map(s => eye(T, P, face, s * .25, .15, .31, .103));
    P.brows = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * .26, .3, .31); face.add(w); add(new T.BoxGeometry(.2, .06, .05), dark, 0, 0, 0, w); return w; });
    const fr = add(new T.TorusGeometry(.06, .016, 4, 12, Math.PI), dark, 0, -.32, .32, face);   // へのじ口
    P.browBase = .3;
    return finishParts(T, P, face, .25, .15, .31, .07, 3.4);
  }
  // キリカブン。大樹のこぶし・鹿角のような枝・木の実をつけた葉のたてがみ。
  // もとの手足・目・被弾の仕組みを残し、背中から見ても前後が分かる形に。
  function buildKiri(T) {
    const P=monParts(T), {std,add}=P;
    const oak=std('#76432d'), grain=std('#a65a34'), bark=std('#492f32'), faceInk=std('#2d2430');
    const moss=std('#216255'),pine=std('#103e40'),lime=std('#86bd49'),jade=std('#409052');
    const amber=std('#f19a36'), ivory=std('#ffdfa6'), berry=std('#e84c32');
    const glint=new T.MeshBasicMaterial({color:'#ffdf72',toneMapped:false});
    const v=(x,y,z)=>new T.Vector3(x,y,z);
    const pebble=(m,x,y,z,a,b,c,parent=P.body)=>{
      const q=add(new T.DodecahedronGeometry(1),m,x,y,z,parent);
      q.scale.set(a,b,c);return q;
    };
    const blade=(m,x,y,z,a,b,c,turn,parent=P.body)=>{
      const q=add(new T.OctahedronGeometry(1),m,x,y,z,parent);
      q.rotation.z=turn;q.scale.set(a,b,c);return q;
    };
    // 幹と、上へ向かって広がる樹皮のよろい
    add(new T.CylinderGeometry(1.05,.78,1.98,11),oak,0,1.65,0);
    for(let i=0;i<13;i++){
      const a=i*6.283/13;
      const l=pebble([grain,bark,oak][i%3],.92*Math.sin(a),1.55,.92*Math.cos(a),.27,1.04,.2);
      l.rotation.set(.12,a,.05,'YXZ');
    }
    for(let i=0;i<17;i++){
      const a=i*6.283/17;
      const q=blade([pine,jade,moss][i%3],1.04*Math.sin(a),1.67+.16*Math.cos(a*3),1.04*Math.cos(a),.35,.64,.22,.16);
      q.rotation.set(-.58,a,.16,'YXZ');
    }
    pebble(pine,0,2.33,0,1.52,1.02,1.24);
    pebble(bark,0,2.28,.69,1.22,.94,.64);
    pebble(faceInk,0,2.26,.93,.96,.68,.48);
    const face=new T.Group();face.position.set(0,2.27,1.35);P.body.add(face);
    P.eyes=[];P.brows=[];P.legs=[];P.arms=[];
    for(const side of [-1,1]){
      const x=side;
      const iris=add(new T.SphereGeometry(.153,12,9),glint,x*.34,.02,.008,face);
      iris.scale.x=.82;iris.scale.z=.47;
      add(new T.SphereGeometry(.069,10,8),faceInk,0,0,.14,iris);
      add(new T.SphereGeometry(.04,8,5),new T.MeshBasicMaterial({color:0xffffff}),-.032,.055,.19,iris);
      P.eyes.push(iris);
      const brow=new T.Group();brow.position.set(x*.4,.215,.04); face.add(brow);
      blade(moss,0,0,0,.43,.16,.17,0,brow);P.brows.push(brow);
      blade(amber,x*.65,-.1,-.065,.07,.15,.05,-x*.4,face);
      const points=[v(x*.72,2.75,.17),v(x*1.19,3.24,.15),v(x*1.45,3.85,.02)];
      seg(T,P,points[0],points[1],.27,.17,oak);
      seg(T,P,points[1],points[2],.17,.02,grain);
      seg(T,P,points[1],v(x*1.71,3.52,.18),.14,.01,amber);
      seg(T,P,v(x*.96,2.89,.14),v(x*.84,3.53,.16),.16,.02,grain);
      for(let i=0;i<4;i++) {
        const u=.27+.26*i;
        blade([jade,lime,moss,jade][i],x*u,2.98-i*.12,.88-i*.07,.27,.51,.22,-x*(.54+i*.28));
        pebble(i===1?amber:berry,x*(.56+i*.17),2.77-i*.068,1.02-i*.048,.11,.12,.115);
      }
      const arm=new T.Group();arm.position.set(x*1.23,2.21,0);P.body.add(arm);P.arms.push(arm);
      seg(T,P,v(0,0,0),v(x*.55,-1.18,.33),.36,.47,grain,arm);
      pebble(moss,0,-.06,0,.66,.56,.68,arm);
      blade(lime,x*.15,.26,.05,.33,.56,.27,-x*.95,arm);
      pebble(oak,x*.54,-1.06,.35,.62,.64,.68,arm);
      for(let j=0;j<3;j++){
        const k=pebble(j%2?oak:grain,x*(.29+.25*j),-1.18,.84,.17,.32,.24,arm);k.rotation.z=-.1*x;
        blade(ivory,x*(.29+.25*j),-1.42,.91,.105,.19,.12,0,arm);
      }
      const leg=new T.Group();leg.position.set(x*.63,.42,.07);P.body.add(leg);P.legs.push(leg);
      pebble(bark,0,.09,0,.54,.62,.55,leg);
      pebble(oak,0,-.1,.26,.65,.39,.74,leg);
      for(let i=-1;i<=1;i++)pebble(grain,i*.26,-.18,.83,.17,.2,.28,leg);
    }
    P.browBase=.15;
    const smile=add(new T.TorusGeometry(.135,.026,5,12,Math.PI),ivory,0,-.16,.035,face);smile.rotation.z=Math.PI;
    blade(amber,0,2.81,1.12,.19,.35,.14,0);blade(glint,0,2.82,1.22,.105,.22,.09,0);
    blade(pine,0,1.21,1.22,.39,.55,.16,0);blade(amber,0,1.25,1.34,.26,.37,.115,0);
    blade(glint,0,1.25,1.44,.15,.22,.07,0);
    for(let i=0;i<10;i++){
      const a=i*6.283/10;
      pebble(i%2?moss:jade,Math.sin(a)*.72,2.99,Math.cos(a)*.6,.51,.31,.39);
    }
    add(new T.CylinderGeometry(.59,.65,.16,15),grain,0,3.18,0);
    add(new T.CylinderGeometry(.52,.52,.025,15),ivory,0,3.275,0);
    seg(T,P,v(0,3.26,0),v(0,3.73,0),.06,.045,moss);
    for(const x of [-1,1])pebble(x<0?lime:jade,x*.23,3.78,0,.33,.13,.16).rotation.z=x*.55;
    return finishParts(T,P,face,.34,.02,.06,.15,4.2);
  }
  // キラもこ: きんいろの ちびもこ。たまにしか いない。にげあしが はやい
  function buildKira(T) {
    const P = buildChibi(T, {fur: '#f2c95a', cream: '#fff1bd', horn: '#fff8e0', hoof: '#b9853a', brow: '#8a5a1a', cheek: '#ffb0a0', leaf: ['#9fdc6a', '#7cc65a']});
    if (typeof g !== 'undefined' && g.Look) { const gl = g.Look.glow(T, '#ffe98a', 3.2, .55); gl.position.y = 1.2; P.root.add(gl); }
    return P;
  }
  // ---- 森にすむもの ----
  const MONS = {
    // 独立の野生生物。元の敵ID、ボスの進み方、おともは差し替えない。
    mugitsuno:{name:'ムギツノ', sub:'はらっぱの おおもの', beast:true,height:1.94,length:3.55,centerZ:.04,
      hp:246,r:.96,cy:.94,speed:1.42,aggro:5.25,moves:['charge'],roar:'ふしゅっ',drops:[['fur',1],['horn',1,.44]],respawn:[60,8*60]},
    chibimoko: {name: 'ちびもこ',   sub: 'もりの こども',        hp: 50,  r: .7,  cy: .55, scale: .5, build: buildChibi, speed: 2.1, moves: ['tackle'], aggro: 5.5, shy: true, recruit: 'chibimoko',
                roar: 'もこっ', drops: [['fur', 1, .6], ['berry', 1]], respawn: [40, 8 * 60]},
    mokodon:   {name: 'モコドン',   sub: 'もりの ぬし',          hp: 360, r: 1.25, cy: 1.1, build: buildMoko, speed: 1.6, moves: ['charge', 'jump'], jumpR: 2.6, aggro: 8, recruit: 'mokodon',
                roar: 'モコーッ！', drops: [['fur', 2], ['bigberry', 2], ['horn', 1, .6]], respawn: [120, 30 * 60]},
    kirikabu:  {name: 'キリカブン', sub: 'ちゅうボス',           hp: 900, r: 1.6, cy: 1.4, build: buildKiri, speed: 1.15, moves: ['jump', 'throw', 'spin'], jumpR: 3.2, spinR: 3.3, aggro: 9,
                roar: 'カブーン！', angry: 'カブカブーッ！！', drops: [['goldleaf', 1], ['bigberry', 3], ['kiwood', 2]], respawn: [240, 60 * 60], boss: true,
                mat: 'kiwood', weak: 'back', part: {name: 'あたまの はっぱ', side: 'front'}},
    kiramoko:  {name: 'キラもこ',   sub: 'めずらしい こ',        hp: 70,  r: .7,  cy: .55, scale: .5, build: buildKira, speed: 3, moves: ['tackle'], aggro: 7, shy: true, flee: true, rare: true,
                roar: 'キラッ！', drops: [['goldleaf', 1], ['bigberry', 1], ['fur', 1]], respawn: [60, 60 * 60]},
    // 本人の 絵から 作った モデル(bosses/ の model.json)。とどくまでは まるい かりの すがた
    // recruit: よわらせて すきな たべものを あげると たまに なかまに なる(otomo.js の DEFS の id)
    risu:      {name: 'どんぐりリス', sub: 'もりの こ',          hp: 60,  r: .5,  cy: .55, speed: 2.4, moves: ['tackle', 'throw'], aggro: 6, shy: true, recruit: 'risu',
                model: {src: 'bosses/risu.model.json', height: 1.05}, color: '#c98a4a',
                roar: 'キキッ', drops: [['donguri', 1], ['berry', 1], ['bigberry', 1, .3]], respawn: [45, 8 * 60]},
    kinoko:    {name: 'きのこのこ',   sub: 'もりの こ',          hp: 70,  r: .55, cy: .5,  speed: 1.7, moves: ['tackle'], aggro: 5, shy: true, recruit: 'kinoko',
                model: {src: 'bosses/kinoko.model.json', height: 1}, color: '#e8584a',
                roar: 'ぽこっ', drops: [['kasa', 1], ['mushroom', 1], ['fluff', 1, .3]], respawn: [45, 8 * 60]},
    // もとは 森で 好物を 3かい あげる子だった 2ひき。12-11 から ほかの子と おなじく 森の あいて(otomo.js の 形を つかう)
    sheep:     {name: 'もこひつじ',   sub: 'もりの こ',          hp: 60,  r: .55, cy: .5,  scale: .8, build: (T) => otoParts(T, 'sheep'), speed: 1.6, moves: ['tackle'], aggro: 5, shy: true, recruit: 'sheep',
                roar: 'めぇ〜', drops: [['fluff', 1], ['flower', 1], ['berry', 1, .3]], respawn: [45, 8 * 60]},
    drop:      {name: 'みずしずく',   sub: 'もりの こ',          hp: 55,  r: .5,  cy: .45, scale: .8, build: (T) => otoParts(T, 'drop'), speed: 2,   moves: ['tackle'], aggro: 5.5, shy: true, recruit: 'drop',
                roar: 'ぷるん', drops: [['berry', 1], ['stone', 1, .5], ['fluff', 1, .3]], respawn: [45, 8 * 60]},
    // Polyfork の モデル(CC BY 4.0)。tools/polyfork_slim.py で 色を やわらかく + かるく したもの。表記は メニューの「つかった そざい」と LICENSES.md
    // anim: モデルに ある Idle/Walk/Run の うごきを つかう。shot: 「なげる」で とばす たまの 色
    ookami:    {name: 'もりオオカミ', recruit:'ookami', sub: 'もりの かりうど',    hp: 300, r: .75, cy: .6,  speed: 2.5, moves: ['tackle', 'charge'], aggro: 7.5,
                model: {src: 'polyfork/wolf-base.model.json', height: 1.15, anim: true}, color: '#c9c2b8',
                roar: 'ワオーン！', drops: [['kiba', 1], ['fur', 2], ['horn', 1, .3]], respawn: [90, 20 * 60]},
    shika:     {name: 'ひかりじか',   sub: 'いずみの まもり',    hp: 520, r: 1,   cy: 1.1, speed: 2.1, moves: ['charge', 'jump'], jumpR: 2.8, aggro: 6,
                model: {src: 'polyfork/spectral-stag-base.model.json', height: 2.3, anim: true}, color: '#cfeaf0',
                roar: 'キュイーン', drops: [['horn', 2], ['goldleaf', 1], ['rainbow', 1, .35]], respawn: [180, 60 * 60]},
    hidora:    {name: 'ひのこドラ',   sub: 'ちびドラゴン',       hp: 170, r: .55, cy: .45, speed: 1.9, moves: ['tackle', 'throw'], aggro: 6.5, shot: '#ffa07a',
                model: {src: 'polyfork/red-fire-dragonling-base.model.json', height: .95, anim: true}, color: '#eaa58f',
                roar: 'ぴぎゃっ', drops: [['uroko', 1], ['stone', 1, .5]], respawn: [60, 15 * 60]},
    yamidora:  {name: 'ゆらゆらドラ', sub: 'ちびドラゴン',       hp: 170, r: .55, cy: .45, speed: 1.9, moves: ['tackle', 'throw'], aggro: 6.5, shot: '#cfa8ff',
                model: {src: 'polyfork/purple-flame-dragonling-base.model.json', height: .95, anim: true}, color: '#c4a6e0',
                roar: 'ぴゅるっ', drops: [['uroko', 1], ['petal', 1, .3]], respawn: [60, 15 * 60]},
    kiradora:  {name: 'きらきらドラ', sub: 'ちびドラゴン',       hp: 190, r: .55, cy: .45, speed: 1.8, moves: ['tackle', 'throw'], aggro: 6.5, shot: '#b6ecff',
                model: {src: 'polyfork/crystal-dragonling-base.model.json', height: .95, anim: true}, color: '#b9dff0',
                roar: 'きゅぴっ', drops: [['uroko', 1], ['stone', 1], ['rainbow', 1, .12]], respawn: [60, 15 * 60]},
    moyadora:  {name: 'もくもくドラ', sub: 'ちびドラゴン',       hp: 170, r: .55, cy: .45, speed: 1.7, moves: ['tackle', 'throw'], aggro: 6.5, shot: '#c4ecaa',
                model: {src: 'polyfork/green-gas-dragonling-base.model.json', height: .95, anim: true}, color: '#b8dca0',
                roar: 'もふぁっ', drops: [['uroko', 1], ['kasa', 1, .5]], respawn: [60, 15 * 60]}
  };
  function otoParts(T, k) {   // otomo.js の 形を あいてとして つかう
    const P = monParts(T), B = g.Otomo ? g.Otomo.make(T, k) : null;
    if (B) {P.body.add(B.root);P.eyes=B.eyes||[];} else P.add(new T.SphereGeometry(.45, 16, 12), P.std('#cfe8f0'), 0, .45, 0);
    P.stars = new T.Group(); P.stars.position.y = 1.1; P.body.add(P.stars); P.stars.visible = false;
    for (let i = 0; i < 5; i++) P.add(new T.OctahedronGeometry(.08, 0), new T.MeshBasicMaterial({color: '#ffd84d'}), Math.cos(i * 1.26) * .4, 0, Math.sin(i * 1.26) * .4, P.stars);
    mergeStatic(T, P);   // ひつじの もこもこ玉は 数が おおいので 1つに まとめる(タブレットで かるく)
    P.body.traverse(o => { if (o.isMesh && o.material.emissive && P.mats.indexOf(o.material) < 0) P.mats.push(o.material); });
    return P;
  }
  // ---- 大ボス(何体でも 足せる。1体ずつ 自分の ひろば arena を もつ) ----
  // 足す時: ここに 1つ + AREAS に ひろば(arena: そのid) + PATHS に みち(さいごに ひろばの id) + SPAWNS に 1行。
  // model: Tripo で作った モデル。kids-chara/bosses/ に おくと tools/make.js が ページに コピーする。
  //   まだ ない時は ためし版だけ「かりの すがた」で たたかえる(ほんばんでは ひろばが ひらかない)。
  // after: この子に かつと ひろばへの みちが ひらく。hpPer: みんなで あそぶ時 1人ふえるごとに ふえる HP(Net.count)
  // わざ: stomp(まわりを ドーン) / quake(足もとから ねっこ) / call(子分を よぶ) / shell(かたくなる。こうげきが ほぼ きかない)
  const BIGS = {
    kame: {name: 'ぬしがめ', sub: 'だいボス', hp: 2200, hpPer: .7, r: 3, cy: 1.8, speed: .8, aggro: 15, after: 'kirikabu',   // なまえは 本人が きめた(12-11)
           model: {src: 'bosses/kame.model.json', height: 4.2}, top: 5,
           moves: ['stomp', 'quake', 'call', 'shell'], stompR: 7.5, quakeN: [3, 5], call: 'chibimoko',
           roar: 'ゴゴゴゴ…', angry: 'ゴゴゴゴ！！', friend: 'また あそぼうね', drops: [['goldleaf', 2], ['bigberry', 4], ['moss', 3]], respawn: [300, 6 * 60 * 60],
           mat: 'moss', weak: 'front', part: {name: 'せなかの こけ', side: 'back'}},
    suiren: {name: 'スイレンガエル', sub: 'だいボス', hp: 2400, hpPer: .7, r: 3, cy: 1.6, speed: .9, aggro: 15, after: 'kame',
           model: {src: 'bosses/suiren.model.json', height: 3.6}, top: 4.4,
           moves: ['jump', 'stomp', 'call', 'shell'], jumpR: 3.4, stompR: 7, call: 'kinoko',
           roar: 'ゲロロ…', angry: 'ゲロロッ！！', friend: 'また いずみで あおうね', drops: [['goldleaf', 2], ['flower', 3], ['lotus', 3]], respawn: [300, 6 * 60 * 60],
           mat: 'lotus', weak: 'back', part: {name: 'あたまの はっぱ', side: 'front'}},
    hanabira: {name: 'ハナビラチョウ', sub: 'だいボス', hp: 2600, hpPer: .7, r: 3.2, cy: 2.2, speed: 1.1, aggro: 15, after: 'suiren', fly: 1.2,
           model: {src: 'bosses/hanabira.model.json', height: 3.4}, top: 4.8,
           moves: ['charge', 'spin', 'quake', 'call'], spinR: 4.5, quakeN: [3, 5], call: 'risu',
           roar: 'ふわわ…', angry: 'ふわわーっ！！', friend: 'はなばたけで まってるね', drops: [['goldleaf', 2], ['flower', 3], ['petal', 3]], respawn: [300, 6 * 60 * 60],
           mat: 'petal', weak: 'front', part: {name: 'はねの こな', side: 'back'}},
    kumofuwa: {name: 'クモフワドリ', sub: 'だいボス', hp: 2800, hpPer: .7, r: 3, cy: 2, speed: 1.2, aggro: 15, after: 'hanabira', fly: .5,
           model: {src: 'bosses/kumofuwa.model.json', height: 3.8}, top: 5,
           moves: ['charge', 'jump', 'stomp', 'shell'], jumpR: 3.6, stompR: 7.5,
           roar: 'ピュルル…', angry: 'ピュルルーッ！！', friend: 'また くもの うえで あそぼ', drops: [['goldleaf', 3], ['fluff', 3], ['cloud', 3]], respawn: [300, 6 * 60 * 60],
           mat: 'cloud', weak: 'back', part: {name: 'しっぽの わた', side: 'front'}},
    // 後半の 大ボス: 00GameDevs の 炎のドラゴン(MIT。web/boss/fire-dragon.js、tools/dragonkit.js で r147 用に した)。kit: BossKit の なまえ
    honoo: {name: 'ほのおドラゴン', sub: 'さいごの だいボス', hp: 3400, hpPer: .7, r: 3.4, cy: 2.6, speed: 1.3, aggro: 16, after: 'kumofuwa',
           kit: 'fire-dragon', height: 6, top: 6.6, shot: '#ffb070', shotY: 4.2,
           moves: ['throw', 'charge', 'stomp', 'call'], stompR: 7.5, call: 'hidora',
           roar: 'ガオオォ…', angry: 'ガオオオッ！！', friend: 'また そらで あおうね', drops: [['goldleaf', 3], ['ryuuroko', 3], ['rainbow', 2]], respawn: [300, 6 * 60 * 60],
           mat: 'ryuuroko', weak: 'front', part: {name: 'つばさの ほのお', side: 'back'}}
  };
  Object.keys(BIGS).forEach(k => { MONS[k] = Object.assign({big: true, boss: true, build: null}, BIGS[k]); });
  const R = g.ForestRoster;
  for(const [k,B] of Object.entries(R.entries)){
    const D=MONS[k];
    Object.assign(D,{name:B.name,sub:D.big?'だいボス':B.sub,beast:true,beastId:B.asset,
      height:B.height,length:B.length,moves:B.moves,scale:1,recruit:null,fly:0,
      drops:R.loot[B.asset],roar:R.places[B.asset],angry:D.boss?'もっと つよい わざが くるよ！':null});
    if(R.parts[k])D.part={name:R.parts[k],side:D.part?.side||'back'};
    if(D.moves.includes('spin')&&!D.spinR)D.spinR=Math.max(2.4,D.r*2.05);
    if(D.moves.includes('jump')&&!D.jumpR)D.jumpR=Math.max(2.4,D.r*1.55);
    if(D.beastId==='tobariwani')D.centerZ=.14;
    if(D.beastId==='yorunui')D.spinR=5.7;
    if(!D.big&&k!=='mokodon')D.r=Math.max(D.r, Math.min(1.22,D.length*.32));
  }

  // ---- ぼうけんの森(半分ひらけた世界) ----
  // 場所(まる)と道(はば付きの線)をつないだ形。歩けるのは この中だけ。
  // 大きな場所はいつも同じ。小さな広場は歩けて、そのうち2つにお宝が出る。
  const AREAS = [
    {id: 'camp',   name: 'キャンプ',         x: 0,   z: 32,  r: 8,    col: '#ecca93'},
    {id: 'field',  name: 'はらっぱ',         x: 0,   z: 12,  r: 12,   col: '#a8d46c'},
    {id: 'shroom', name: 'きのこのもり',     x: -20, z: -2,  r: 11,   col: '#93c262'},
    {id: 'river',  name: 'かわべり',         x: 19,  z: -3,  r: 10.5, col: '#a6d06a'},
    {id: 'deep',   name: 'おくのもり',       x: 0,   z: -27, r: 11,   col: '#86b45c'},
    {id: 'hana',   name: 'はなばたけ',       x: 22,  z: 26,  r: 9,    col: '#b4da72'},
    {id: 'lake',   name: 'みずうみのほとり', x: 41,  z: -6,  r: 9.5,  col: '#a8d36e'},
    {id: 'spring', name: 'ひみつのいずみ',   x: -38, z: -13, r: 7,    col: '#94c76a'},
    {id: 'hill',   name: 'おかのひろば',     x: -22, z: 27,  r: 8,    col: '#b2d872'},
    // 道を外れても歩ける原っぱ。二つの入口があり、ボスの門とは独立。
    {id:'windmeadow', name:'かぜの のはら', x:-11, z:18, r:7.4, col:'#c5d987'},
    {id:'sunnybank', name:'ひだまりの おか', x:12, z:24, r:6.7, col:'#d5db8a'},
    // 大ボスの ひろば(ひらくまで はいれない)
    {id: 'kamearena', name: 'こけの だいち', x: 0, z: -56, r: 13, col: '#8fbd62', arena: 'kame', closed: true},
    {id: 'suirenarena', name: 'すいれんの いけ', x: 64, z: 14, r: 12, col: '#9fd07a', arena: 'suiren', closed: true},
    {id: 'hanabiraarena', name: 'はなびらの おか', x: 40, z: 40, r: 12, col: '#c2dc78', arena: 'hanabira', closed: true},
    {id: 'kumofuwaarena', name: 'くもの はらっぱ', x: -46, z: 42, r: 12, col: '#b8dc86', arena: 'kumofuwa', closed: true},
    {id: 'honooarena', name: 'ほのおの たに', x: -46, z: -38, r: 13, col: '#c9b27a', arena: 'honoo', closed: true},
    // 小さな広場(たからばこ)。行くたびに どれが ひらくか かわる
    {id: 'nook1', name: 'ちいさな あきち', x: 29,  z: 11,  r: 4, col: '#b4da72', side: true},
    {id: 'nook2', name: 'ちいさな あきち', x: -17, z: -25, r: 4, col: '#9ccc66', side: true},
    {id: 'nook3', name: 'ちいさな あきち', x: 7,   z: 45,  r: 4, col: '#b4da72', side: true},
    {id: 'nook4', name: 'ちいさな あきち', x: -27, z: -20, r: 4, col: '#9ccc66', side: true},
    {id: 'nook5', name: 'ちいさな あきち', x: 41,  z: -22, r: 4, col: '#a8d36e', side: true}
  ];
  // [ax, az, bx, bz, はば, (小さな広場の id)]
  const PATHS = [[0, 26.4, 0, 20.0, 3.75], [-9, 8, -14, 3, 2.6], [9, 8, 13, 2, 2.6], [0, 0.5, 0, -16.5, 2.4],
    [5.0, 31, 15.7, 27.5, 3.5], [20.5, 18, 19.6, 6.5, 2.2], [28, -3.6, 33, -5, 2.2], [-28, -7, -33, -10.5, 1.8], [-5.4, 30.5, -15.7, 28, 3.45],
    // ボスを倒さなくてもぐるっと探索できる、草むら側の道と花畑の外周。
    [-21.5, 21.5, -20, 6.2, 3.25], [28, 22, 35, 15, 3.0], [35, 15, 39, 1, 3.1],
    [-5.2,28.1,-9.4,23.4,2.9],[-16.3,22.3,-19,23.5,3.0],[-15.5,14,-17,10,2.8],
    [7.3,19,5.2,16.6,3.0],[10,28,8.3,30.2,2.7],[16.8,22.2,18.9,22.6,2.4],
    [21.5, 11.5, 25.5, 11.2, 1.6, 'nook1'], [-10.5, -25.5, -13.5, -25, 1.6, 'nook2'], [3.5, 39.2, 5.2, 41.6, 1.6, 'nook3'],
    [-23.2, -11.8, -25, -16.4, 1.6, 'nook4'], [40.8, -14.9, 41, -18.5, 1.6, 'nook5'],
    [0, -36.5, 0, -44, 2.6, 'kamearena'], [47, -.5, 55.5, 6.5, 2.4, 'suirenarena'], [28, 30.8, 32, 33.8, 2.4, 'hanabiraarena'], [-28, 30.8, -36.5, 36, 2.4, 'kumofuwaarena'], [-40, -19.4, -42.1, -26, 2.4, 'honooarena']];
  const SIDES = AREAS.filter(a => a.side), ARENAS = AREAS.filter(a => a.arena);
  const ROUTE_MARKS = ['camp','field','hill','windmeadow','sunnybank','hana','shroom','river','lake','spring'];
  const BEAST_GUIDE=R.guide;
  const WATER = [{x: 55, z: -6, r: 6.5}];   // みずうみ(はいれない、木も生えない)
  const SPRING = {x: -38, z: -13};
  // Bridge art and footing share a single profile; Three.js's Y yaw maps U to
  // (cos,-sin) and V to (sin,cos) in world XZ.
  const BRIDGE = {x:27.81,z:-3.75,yaw:Math.atan2(5,-1.4),halfWidth:1.30,rail:1.22,flat:2.40,ramp:.76,top:.18};
  const RIVER = {x:28,z:-3,yaw:.25,halfWidth:1.6,halfLength:15};
  const BC=Math.cos(BRIDGE.yaw),BS=Math.sin(BRIDGE.yaw), RC=Math.cos(RIVER.yaw),RS=Math.sin(RIVER.yaw);
  function bridgePoint(u,v) { return [BRIDGE.x + BC*u + BS*v, BRIDGE.z - BS*u + BC*v]; }
  function bridgeUV(x,z) { return [(x-BRIDGE.x)*BC-(z-BRIDGE.z)*BS,(x-BRIDGE.x)*BS+(z-BRIDGE.z)*BC]; }
  function bridgeTop(v) { return BRIDGE.top * Math.max(0,Math.min(1,(BRIDGE.flat+BRIDGE.ramp-Math.abs(v))/BRIDGE.ramp)); }
  function bridgeFoot(x,z) {
    const [u,v]=bridgeUV(x,z);
    return Math.abs(u)<BRIDGE.halfWidth?bridgeTop(v):0;
  }
  function constrainBridge(p,r) {
    const [u,v]=bridgeUV(p.x,p.z), bound=Math.abs(v);
    const dx=p.x-RIVER.x,dz=p.z-RIVER.z,across=dx*RC-dz*RS,along=-dx*RS-dz*RC;
    const pad=Math.min(.36,r), lim=RIVER.halfWidth+pad;
    const atWater=Math.abs(across)<lim&&Math.abs(along)<RIVER.halfLength;
    if(bound<BRIDGE.flat+BRIDGE.ramp&&Math.abs(u)<BRIDGE.halfWidth+pad+.13){
      const inside=BRIDGE.rail-Math.min(r,.62)-.04;
      if(Math.abs(u)<=inside)return false;
      [p.x,p.z]=bridgePoint(Math.sign(u)*inside,v);return true;
    }
    if(atWater){
      const du=(across<0?-lim:lim)-across;
      p.x+=du*RC;p.z-=du*RS;return true;
    }
    return false;
  }
  const GATE = {x: 0, z: -11, w: 2.4};   // おくのもりへの いばらの とびら(モコドンに かつと ひらく)
  const SPAWNS = R.spawns;
  // さがせるもの: x,z が ある物は いつも同じ場所(木)。ないものは 行くたびに その場所の どこかに出る
  const SPOTS = [
    ['apple', 'river', 22, 1], ['apple', 'river', 16, -8], ['apple', 'lake', 37, -1], ['apple', 'hill', -26, 30],
    ['berry', 'field'], ['berry', 'field'], ['flower', 'field'], ['flower', 'field'], ['flower', 'field'],
    ['mushroom', 'shroom'], ['mushroom', 'shroom'], ['mushroom', 'shroom'], ['berry', 'shroom'],
    ['stone', 'river'], ['stone', 'river'], ['stone', 'deep'], ['mushroom', 'deep'],
    ['flower', 'camp'], ['berry', 'camp', 2.14, 26.12],
    ['flower', 'hana'], ['flower', 'hana'], ['flower', 'hana'], ['flower', 'hana'], ['berry', 'hana'],
    ['stone', 'lake'], ['stone', 'lake'], ['flower', 'lake'],
    ['stone', 'spring'], ['stone', 'spring'], ['mushroom', 'spring'],
    ['flower', 'hill'], ['flower', 'hill'], ['berry', 'hill'],
    ['flower','windmeadow',-12,15],['berry','sunnybank',12,20],
    ['berry','camp',-2.35,25.35] // カラポッケの好物。既存の採取IDが変わらないよう末尾に。
  ];
  const WEATHER = [{id: 'sun', name: 'はれ', w: 55}, {id: 'cloud', name: 'くもり', w: 20}, {id: 'rain', name: 'あめ', w: 15}, {id: 'mist', name: 'きり', w: 10}];
  function segInfo(px, pz, s) {
    const [ax, az, bx, bz, w] = s, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    let t = ((px - ax) * dx + (pz - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
    const cx = ax + dx * t, cz = az + dz * t; return {cx, cz, d: Math.hypot(px - cx, pz - cz), w};
  }
  const isOpen = (a) => !a.closed;
  const pathOpen = (s) => !s[5] || !AREAS.find(a => a.id === s[5]).closed;
  // いちばん近い「歩ける形」までの はみだし量と、そこへ もどす点(all: しまっている広場も ふくめる)
  function inside(px, pz, pr, all) {
    let best = {out: 1e9, x: px, z: pz};
    for (const a of AREAS) {
      if (!all && !isOpen(a)) continue;
      const d = Math.hypot(px - a.x, pz - a.z), lim = a.r - pr, out = d - lim;
      if (out < best.out) best = {out, x: d > 1e-4 ? a.x + (px - a.x) / d * Math.max(0, lim) : px, z: d > 1e-4 ? a.z + (pz - a.z) / d * Math.max(0, lim) : pz};
    }
    for (const s of PATHS) {
      if (!all && !pathOpen(s)) continue;
      const g = segInfo(px, pz, s), lim = s[4] - pr, out = g.d - lim;
      if (out < best.out) best = {out, x: g.d > 1e-4 ? g.cx + (px - g.cx) / g.d * Math.max(0, lim) : px, z: g.d > 1e-4 ? g.cz + (pz - g.cz) / g.d * Math.max(0, lim) : pz};
    }
    for (const w of WATER) { const d = Math.hypot(px - w.x, pz - w.z), m = w.r + pr; if (d < m && m - d > -best.out) best = {out: m - d, x: w.x + (px - w.x) / (d || 1) * m, z: w.z + (pz - w.z) / (d || 1) * m}; }
    return best;
  }
  const areaAt = (x, z) => { let b = null, bd = 1e9; for (const a of AREAS) { if (!isOpen(a)) continue; const d = Math.hypot(x - a.x, z - a.z) - a.r; if (d < bd) { bd = d; b = a; } } return bd < 1 ? b : null; };

  function buildWorld(T, lite) {
    const grp = new T.Group(), Look = g.Look;
    const std = (c, r = .85) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const add = (geo, mat, x, y, z, p = grp) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const flat = (m) => { m.rotation.x = -Math.PI / 2; m.userData.noLine = true; return m; };
    const glowAt = (p, col, size, op, x, y, z) => { if (!Look) return null; const s = Look.glow(T, col, size, op); s.position.set(x, y, z); p.add(s); return s; };
    // 地面: 緑の まだら(1色に しない)。広場は ふちを ぼかして 地面に なじませる。道は ふちを ぼかした 土の おび
    const mot = Look && Look.mottle;
    const gm = std(mot ? '#ffffff' : '#79ad57', 1); if (mot) { gm.map = Look.mottle(T, ['#6fa94f', '#84bb5e', '#9ccb74'], 256, 5); gm.map.repeat.set(26, 26); }
    flat(add(new T.CircleGeometry(95, 48), gm, 0, 0, 0));
    const rim = mot ? (() => { const N = 64, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.hypot(x - N / 2 + .5, y - N / 2 + .5) / (N / 2), a = Math.max(0, Math.min(1, (1 - r) / .22)), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * a * a * (3 - 2 * a); } const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })() : null;
    AREAS.forEach((a, i) => {
      const m = std(a.col); if (rim) Object.assign(m, {alphaMap: rim, transparent: true, opacity: .8, depthWrite: false});
      const o = flat(add(new T.CircleGeometry(a.r + (rim ? 2 : .5), 40), m, a.x, .004 + i * .0005, a.z)); if (rim) o.renderOrder = 1;
    });
    PATHS.forEach(([ax, az, bx, bz, w], i) => {
      const L = Math.hypot(bx - ax, bz - az), pm = std('#dcbb88', 1);
      if (mot) { Object.assign(pm, {map: Look.edgeTex(T).clone(), transparent: true, depthWrite: false}); pm.map.needsUpdate = true; pm.map.repeat.set(1, L / 2); }
      const m = flat(add(new T.PlaneGeometry(w * 2 + (mot ? 1.4 : .8), L + (mot ? 1 : 0)), pm, (ax + bx) / 2, .007 + i * .0003, (az + bz) / 2));
      m.rotation.z = Math.atan2(bx - ax, bz - az); if (mot) m.renderOrder = 2;
    });
    const fallback = grp.children.slice();
    const waterMat = () => new T.MeshStandardMaterial({color: '#7cc6fe', roughness: .2, metalness: .1, emissive: '#4aa3df', emissiveIntensity: .15});
    // かわ と はし
    const river = flat(add(new T.PlaneGeometry(RIVER.halfWidth*2, RIVER.halfLength*2), waterMat(), RIVER.x, .02, RIVER.z)); river.rotation.z = RIVER.yaw;
    // 水の底は道もうっすら見える。光の線は1枚の平面で流す。
    river.material=new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{clock:{value:0},sun:{value:1}},
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`
        varying vec2 st;uniform float clock,sun;
        void main(){
          float x=st.x,y=st.y*9.;
          float v=sin(31.*y+5.*x+clock*1.8)*sin(15.*x+cos(13.*y+clock)+clock*.7);
          float bank=smoothstep(.22,.53,abs(x-.5)+.028*sin(9.*y+clock));
          vec3 water=mix(vec3(.075,.624,.777),vec3(.56,.944,.866),bank);
          // 岸の映りこみと、すれ違うさざ波の短いきらめき。反射用の別カメラは使わない。
          float meander=.06*sin(7.*y+clock*.55)+.021*v;
          float leaf=bank*smoothstep(.02,.59,cos(6.5*y+x*4.+meander*9.));
          water=mix(water,vec3(.12,.53,.52),leaf*.44);
          float glint=sin(67.*y-2.*clock+sin(7.*x+clock)+v*.86);
          float ribbon=1.-smoothstep(.018,.21,abs(x-.45+meander));
          water+=vec3(.26,.24,.16)*smoothstep(.71,.91,v)
                +vec3(.63,.51,.33)*ribbon*smoothstep(.84,.995,glint);
          gl_FragColor=vec4(water*sun,.81+bank*.1);
        }`});
    river.renderOrder=2;
    // はしは かわの まんなかに おいて、かわの はばより ながく(りょうがわの きしに のる)
    const bridge = new T.Group(); bridge.name='KechaoBridge'; bridge.position.set(BRIDGE.x,0,BRIDGE.z); bridge.rotation.y=BRIDGE.yaw;grp.add(bridge);
    const plankMats=['#bd9062','#d3a77a','#cb996f','#c59d71'].map(c=>std(c,.97)), railMat=std('#8b624a',.95), cap=std('#b28762',.94);
    const row=BRIDGE.flat*2/10, depth=.10;
    for(let i=0;i<10;i++)add(new T.BoxGeometry(BRIDGE.halfWidth*2,depth,row-.018),plankMats[i%4],0,BRIDGE.top-depth/2,-BRIDGE.flat+(i+.5)*row,bridge);
    for(const s of [-1,1]){
      const slope=Math.atan2(BRIDGE.top,BRIDGE.ramp);
      const ramp=add(new T.BoxGeometry(BRIDGE.halfWidth*2,.08,Math.hypot(BRIDGE.top,BRIDGE.ramp)),plankMats[1],0,BRIDGE.top/2-.04*Math.cos(slope),s*(BRIDGE.flat+BRIDGE.ramp/2)-s*.04*Math.sin(slope),bridge);
      ramp.rotation.x=s*slope;
      add(new T.BoxGeometry(.115,.105,BRIDGE.flat*2+.18),railMat,s*BRIDGE.rail,.61,0,bridge);
      for(const v of [-2.35,-1.20,0,1.20,2.35]){
        add(new T.BoxGeometry(.128,.49,.145),railMat,s*BRIDGE.rail,.391,v,bridge);
        add(new T.BoxGeometry(.175,.058,.19),cap,s*BRIDGE.rail,.64,v,bridge);
      }
      // Recessed muddy bank blends with the existing path, rather than a raised gray block.
      const m=std('#bca772',1);
      if(Look?.edgeTex)Object.assign(m,{map:Look.edgeTex(T).clone(),transparent:true,depthWrite:false});
      const bank=flat(add(new T.PlaneGeometry(3.07,1.01),m,0,.017,s*(BRIDGE.flat+BRIDGE.ramp+.22),bridge));
      bank.renderOrder=2;
    }
    // みずうみ
    WATER.forEach(w => { flat(add(new T.CircleGeometry(w.r+.44, 72), g.StarArt.pond(T,river.material.uniforms), w.x, .022, w.z)); });
    [[52, -11], [51.5, -1.5], [49.6, -7.5]].forEach(([x, z], i) => { const r = add(new T.CylinderGeometry(.04, .04, .9 + i * .2, 5), std('#7aa05a'), x, .45, z); r.userData.noLine = true; add(new T.CapsuleGeometry ? new T.CapsuleGeometry(.07, .25, 2, 6) : new T.CylinderGeometry(.07, .07, .3, 6), std('#8a5d3b'), x, .95 + i * .2, z); });
    // ひみつのいずみ: 光る小さな いずみ と まわりの いし
    flat(add(new T.CircleGeometry(1.7, 28), new T.MeshBasicMaterial({color: '#9ff3ff'}), SPRING.x, .03, SPRING.z));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; const r = add(new T.DodecahedronGeometry(.32, 0), std('#c7c2b8', .9), SPRING.x + Math.cos(a) * 2, .14, SPRING.z + Math.sin(a) * 2); r.scale.y = .6; }
    const springGlow = glowAt(grp, '#9ff3ff', 6, .45, SPRING.x, .8, SPRING.z);
    // 木のかべ: 歩けないところで、道や広場のそばだけ(まとめて描くので かるい)
    const oldTreeStart=grp.children.length;
    const pts = [];
    const step = lite ? 3.3 : 2.4;   // かるくする時は 木を へらす
    for (let x = -64; x <= 64; x += step) for (let z = -74; z <= 58; z += step) {
      const jx = x + Math.sin(x * 12.9 + z * 78.2) * .9, jz = z + Math.cos(x * 39.3 + z * 11.7) * .9;
      if (WATER.some(w => Math.hypot(jx - w.x, jz - w.z) < w.r + 1.6) || Math.hypot(jx - 28, jz + 3) < 3) continue;
      const o = inside(jx, jz, 0, true).out;
      if (o > .8 && o < 7.5) pts.push([jx, jz, 1 + ((x * 7 + z * 3) % 5 + 5) % 5 * .12, o]);
    }
    // きのこのもり・おくのもり は ふちの 木を こく(歩けない所だけ)
    ['shroom', 'deep'].forEach(id => { const a = AREAS.find(q => q.id === id), n = lite ? 8 : 18; for (let i = 0; i < n; i++) { const an = (i + .5) / n * 6.283, d = a.r + 1.5 + (i % 3) * .55; const x = a.x + Math.cos(an) * d, z = a.z + Math.sin(an) * d, o = inside(x, z, 0, true).out; if (o > 1.1 && o < 7.5) pts.push([x, z, 1.05 + (i % 4) * .1, o]); } });
    // もりの そざい(00GameDevs): 道に ちかい 木を 絵本みたいな 木に する。うしろの 木は かるい まるい木の まま
    const FG = g.ForestGlue, fk = new T.Group(); fk.userData.noLine = true;
    const paintedTrees=pts.slice(), camBlock = [fk];   // カメラが 木の 中に はいらないように(視点で つかう)
    const fkOn = !!(FG && FG.has(['round-tree', 'pine-tree']));
    if (fkOn) {
      const cand = pts.map((p, i) => i).filter(i => pts[i][3] < 2.6), want = Math.min(cand.length, lite ? 28 : 64), take = new Set();
      for (let k = 0; k < want; k++) take.add(cand[Math.floor(k * cand.length / want)]);   // 森ぜんたいに ちらばるように
      FG.stats.wall = {pts: pts.length, front: cand.length};
      const rt = [], pn = [];
      pts.forEach(([x, z, s], i) => { if (!take.has(i)) return; const h = Math.abs(Math.sin(x * 3.1 + z * 1.7)); const pine = AREAS.some(a => (a.id === 'deep' || a.id === 'spring' || a.id === 'kamearena') && Math.hypot(x - a.x, z - a.z) < a.r + 9) ? h > .3 : h > .78; (pine ? pn : rt).push([x, z, h * 6.28, (pine ? 1.55 : 1.45) * s]); });
      [['round-tree', rt], ['pine-tree', pn]].forEach(([id, L]) => { const o = FG.place(T, id, L); if (o) fk.add(o); });
      fallback.push(...fk.children);
      for (let i = pts.length - 1; i >= 0; i--) if (take.has(i)) pts.splice(i, 1);
    }
    const inst = (geo, mat, y, sy) => { const im = new T.InstancedMesh(geo, mat, pts.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(); pts.forEach(([x, z, s], i) => { S.set(s, s * (sy || 1), s); M4.compose(new T.Vector3(x, y * s, z), Q, S); im.setMatrixAt(i, M4); }); grp.add(im); return im; };
    // ふとい みきと まるい葉っぱの かたまり(お手本の絵)
    const UP = new T.Vector3(0, 1, 0);
    const instO = (geo, mat, ox, y, oz, sc) => { const im = new T.InstancedMesh(geo, mat, pts.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3();
      // 木ごとに 向き(ばらばら)と 大きさ(0.8〜1.3)を かえる(同じ 木は 同じ 値)
      pts.forEach(([x, z, s0], i) => { const hz = Math.abs(Math.sin(x * 12.99 + z * 78.23)) * 43758.5 % 1, yaw = hz * 6.283, s = s0 * (.8 + (Math.abs(Math.sin(x * 3.7 - z * 9.1)) * 9999 % 1) * .5), f = i % 2 ? 1 : -1, k = s * (sc || 1);
        Q.setFromAxisAngle(UP, yaw); S.set(k, k, k); const off = new T.Vector3(ox * f * s, 0, oz * f * s).applyAxisAngle(UP, yaw); M4.compose(new T.Vector3(x + off.x, y * s, z + off.z), Q, S); im.setMatrixAt(i, M4); }); im.frustumCulled = false; grp.add(im); camBlock.push(im); return im; };
    instO(new T.CylinderGeometry(.3, .46, 2.4, 8), std('#8a5a36', .9), 0, 1.2, 0);
    instO(new T.IcosahedronGeometry(1.5, 1), std('#86bf4c', .8), 0, 3.3, 0);
    instO(new T.IcosahedronGeometry(1.05, 1), std('#a3d35a', .8), .95, 3.9, .35);
    if (!lite) instO(new T.IcosahedronGeometry(1, 1), std('#73ad45', .8), -1, 2.9, -.4);
    fallback.push(...grp.children.slice(oldTreeStart));
    // くさ: 広場の中に 小さな草の たば(まとめて1回で描く)。かるくする時は なし
    if (!lite) {
      const gp = []; let sd = 7;
      const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      AREAS.forEach(a => { for (let i = 0; i < a.r * 9; i++) { const r = Math.sqrt(rnd()) * (a.r - .6), an = rnd() * 6.283, x = a.x + Math.cos(an) * r, z = a.z + Math.sin(an) * r; if (PATHS.some(sg => segInfo(x, z, sg).d < sg[4]) || Math.hypot(x - SPRING.x, z - SPRING.z) < 2.5 || WATER.some(w => Math.hypot(x - w.x, z - w.z) < w.r + .8)) continue; gp.push([x, z, .7 + rnd() * .6, rnd() * 6.28]); } });
      const gg = new T.ConeGeometry(.16, .5, 4); gg.translate(0, .25, 0);
      const im = new T.InstancedMesh(gg, std('#7fbf5f', .95), gp.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler();
      gp.forEach(([x, z, sc, ry], i) => { Q.setFromEuler(E.set(0, ry, 0)); S.set(sc, sc, sc); M4.compose(new T.Vector3(x, 0, z), Q, S); im.setMatrixAt(i, M4); });
      im.userData.noLine = true; grp.add(im); fallback.push(im);
      if (fkOn && FG.has(['grass-clump'])) {
        const L = [];
        gp.forEach(([x,z,sc,ry],i)=>{
          if(i%5===0 && Math.hypot(x,z-32)>8.6) L.push([x,z,ry,.30+sc*.19]);
        });
        const o=FG.place(T,'grass-clump',L.slice(0,130));
        if(o) {
          // 草の根元は森の青緑、日を受ける先端は黄緑。草専用の材質のみ。
          o.traverse(m=>{
            const u=m.material && m.material.uniforms;
            if(u && u.uPrimary && u.uSecondary && u.uAccent) {
              u.uPrimary.value.set('#4d8527'); u.uSecondary.value.set('#0d432c'); u.uAccent.value.set('#e5b833');
            }
          });
          fk.add(o);
        }
      }
      // はなばたけの 花(まとめて描く)
      const fp = []; for (let i = 0; i < 160; i++) { const r = Math.sqrt(rnd()) * 8.2, an = rnd() * 6.283; fp.push([22 + Math.cos(an) * r, 26 + Math.sin(an) * r, Math.floor(rnd() * 4)]); }
      const fcols = ['#ff8fb1', '#ffd166', '#a78bfa', '#ffffff'];
      fcols.forEach((c, ci) => { const L = fp.filter(f => f[2] === ci && !PATHS.some(sg => segInfo(f[0], f[1], sg).d < sg[4])); const fg = new T.SphereGeometry(.12, 6, 4); fg.translate(0, .32, 0);
        const fm = new T.InstancedMesh(fg, std(c, .6), L.length), M4b = new T.Matrix4(); L.forEach(([x, z], i) => { M4b.makeTranslation(x, 0, z); fm.setMatrixAt(i, M4b); }); fm.userData.noLine = true; grp.add(fm); });
      if (fkOn && FG.has(['flower-clump'])) { const L = []; for (let i = 0; i < 34; i++) { const r = Math.sqrt(rnd()) * 8, an = rnd() * 6.283, x = 22 + Math.cos(an) * r, z = 26 + Math.sin(an) * r; if (!PATHS.some(sg => segInfo(x, z, sg).d < sg[4] + .4)) L.push([x, z, rnd() * 6.28, .5 + rnd() * .2]); } const o = FG.place(T, 'flower-clump', L); if (o) fk.add(o); }
    }
    // いわ
    const rocks = [[-4, 14, .9], [7, 11, .7], [-22, -6, 1], [21, -6, .9], [-3, -24, 1.1], [5, -30, .9], [24, 30, .8], [-19, 30, 1], [44, -10, .9], [-41, -9, .8]].map(([x, z, r]) => {
      Wonders.moss(T,grp,x,z,r);
      const m = add(new T.IcosahedronGeometry(r, 1), std('#8d9080', .96), x, r * .325, z); m.scale.set(.98,.494,.887);m.userData.noLine=true; m.rotation.y = x; return {x, z, r: r * .95};
    });
    [[-4, 35.2, 1.3], [-7, 31.2, 1.3], [-1.6, 35.6, .35], [-1.2, 31.4, .5], [5.2, 31.4, .5]].forEach(([x, z, r]) => rocks.push({x, z, r}));   // テント・かご・ベンチに ぶつかる
    // きのこのもりの 大きな きのこ(赤に 白いぽつぽつ)
    [[-31.5, 2, 1.3], [-27.5, 8.5, 1], [-12.5, -9.5, 1.2], [-9.6, -6, .8], [-30, -8.5, .9]].forEach(([x, z, k]) => {
      const mg = new T.Group(); mg.position.set(x, 0, z); mg.scale.setScalar(k); grp.add(mg);
      add(new T.CylinderGeometry(.38, .5, 1.8, 12), std('#f3e4cc'), 0, .9, 0, mg);
      const cap = add(new T.SphereGeometry(1.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e46a5e', .6), 0, 1.6, 0, mg); cap.scale.y = .7;
      for (let j = 0; j < 7; j++) { const a = j * 2.4, r2 = .55 + (j % 3) * .3; add(new T.SphereGeometry(.17, 8, 6), std('#fff6ea', .6), Math.cos(a) * r2, 1.6 + Math.sqrt(Math.max(0, 1 - (r2 / 1.5) ** 2)) * 1.05 - .04, Math.sin(a) * r2, mg).scale.y = .45; }
    });
    // こもれび: 地面の 葉っぱの かげと 光の まだら(かるくする時は なし)
    let komorebi = null;
    if (!lite) {
      let sd = 31; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const sh = [], li = [];
      AREAS.forEach(a => { if (a.side) return; const n = Math.round(a.r * (a.id === 'camp' ? 7 : 3)); for (let i = 0; i < n; i++) { const r = Math.sqrt(rnd()) * (a.r + .3), an = rnd() * 6.283; (rnd() < .7 ? sh : li).push([a.x + Math.cos(an) * r, a.z + Math.sin(an) * r, .5 + rnd() * 1.1, .35 + rnd() * .6, rnd() * 3.14]); } });
      PATHS.forEach(sg => { if (sg[5]) return; const L = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]); for (let i = 0; i < L / 1.6; i++) { const t = rnd(), o = (rnd() - .5) * sg[4] * 2; const nx = -(sg[3] - sg[1]) / L, nz = (sg[2] - sg[0]) / L; sh.push([sg[0] + (sg[2] - sg[0]) * t + nx * o, sg[1] + (sg[3] - sg[1]) * t + nz * o, .5 + rnd(), .35 + rnd() * .5, rnd() * 3.14]); } });
      const blob = new T.CircleGeometry(1, 9); blob.rotateX(-Math.PI / 2);
      const mk = (L, col, op, y) => { const im = new T.InstancedMesh(blob, new T.MeshBasicMaterial({color: col, transparent: true, opacity: op, depthWrite: false}), L.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3();
        L.forEach(([x, z, sx, sz, ry], i) => { Q.setFromEuler(E.set(0, ry, 0)); S.set(sx, 1, sz); M4.compose(new T.Vector3(x, y, z), Q, S); im.setMatrixAt(i, M4); }); im.userData.noLine = true; im.renderOrder = 1; grp.add(im); return im; };
      komorebi = [mk(sh, '#7a5432', .13, .014), mk(li, '#fff4c4', .22, .016)];
    }
    // ---- キャンプ: テント・たき火・ベンチ・ランタン・さく・花 ----
    // 絵本のキャンプ。開いた帆布、木製の骨組み、縫い目のついた入口マット。
    const cloth = (col) => new T.MeshStandardMaterial({color:col, roughness:1, side:T.DoubleSide});
    const oak = std('#73503c'), honey = std('#c79658');
    const meshFaces = (pts,idx) => {
      const g0=new T.BufferGeometry();
      g0.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      g0.setIndex(idx);g0.computeVertexNormals();return g0;
    };
    [[-4.1,35,.09,'#e8a36f','#b4544b'],[-6.8,31.8,.62,'#91b997','#538b75']].forEach(([x,z,ry,c,seam])=>{
      const t=new T.Group();t.position.set(x,0,z);t.rotation.y=ry;grp.add(t);
      const h=1.94,L=1.67,W=1.25;
      for(const q of [-1,1]){
        add(meshFaces([q*W,.13,-L, 0,h,-L, 0,h,L, q*W,.13,L],[0,1,2,0,2,3]),cloth(c),0,0,0,t);
        add(meshFaces([q*W,.13,-L, 0,h,-L, q*.46,.13,-L],[0,1,2]),cloth(seam),0,0,-.009,t);
      }
      add(meshFaces([-W,.13,L,0,h,L,W,.13,L],[0,1,2]),cloth(seam),0,0,0,t);
      const beam=add(new T.CylinderGeometry(.062,.062,3.7,8),oak,0,h,-.02,t);beam.rotation.x=Math.PI/2;
      for(const b of [-1,1])for(const q of [-1,1]){
        const pole=add(new T.CylinderGeometry(.043,.048,2.18,7),honey,q*.62,1,b*L,t);pole.rotation.z=q*.59;
      }
      const rug=add(new T.BoxGeometry(.84,.06,1.12),std('#eac481'),0,.048,-1.57,t);
      rug.userData.noLine=true;
      for(const zi of [-1.92,-1.74,-1.48,-1.3])
        add(new T.BoxGeometry(.8,.014,.025),std(seam),0,.086,zi,t).userData.noLine=true;
    });
    // 見晴らしの目印：風車と野の花。道の外でも向きが分かる。
    const trailCloth=std('#f9d988'), trailMint=std('#76b8a0');
    const trailBloom=new T.SphereGeometry(.14,7,5);
    [[-11,16.8,trailCloth], [12,22,trailMint]].forEach(([x,z,blade],i)=>{
      const v=new T.Group();v.position.set(x,0,z);grp.add(v);
      add(new T.CylinderGeometry(.055,.11,2.2,7),oak,0,1.1,0,v);
      const hub=new T.Group();hub.position.set(0,2.05,-.1);v.add(hub);
      for(let j=0;j<4;j++){
        const wing=add(new T.BoxGeometry(.19,.44,.065),blade,.29*Math.sin(j*Math.PI/2),.29*Math.cos(j*Math.PI/2),0,hub);
        wing.rotation.z=-j*Math.PI/2+.3;
      }
      add(new T.SphereGeometry(.10,8,6),honey,0,0,-.045,hub);
      for(let j=0;j<7;j++){
        const a=j*2.4,b=.46+(j%3)*.36;
        const flower=add(trailBloom,std(j%3===0?'#f1ad97':j%3===1?'#f7e5a5':'#fff0d5'),Math.cos(a)*b,.15,Math.sin(a)*b,v);
        flower.scale.y=.82;
      }
    });
    // テント前の短いガーランド。カメラと歩く道をふさがない。
    { const v=new T.Group();v.position.set(-4.17,0,33.3);grp.add(v);
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(-1.4,1.43,0),new T.Vector3(0,.78,.04),new T.Vector3(1.4,1.43,0));
      add(new T.TubeGeometry(curve,10,.018,5,false),oak,0,0,0,v);
      for(let j=1;j<8;j++){
        const p=curve.getPoint(j/8);
        add(meshFaces([-.13,0,0,.13,0,0,.04,-.25,.03],[0,1,2]),cloth(['#f4cf7e','#e4a293','#83b99a'][j%3]),p.x,p.y,p.z,v);
      }
    }
    // 出発すると最初に見える、林の入口を示すあたたかい色の旗。
    { const v=new T.Group();v.position.set(0,0,23.2);v.name='entry-bunting';grp.add(v);
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(-3.15,2.68,0),new T.Vector3(0,1.93,-.08),new T.Vector3(3.15,2.68,0));
      add(new T.TubeGeometry(curve,16,.018,5,false),oak,0,0,0,v);
      for(const side of [-1,1]){
        add(new T.CylinderGeometry(.065,.11,2.75,8),oak,3.15*side,1.375,0,v);
        add(new T.SphereGeometry(.10,9,7),honey,3.15*side,2.75,0,v);
      }
      for(let j=1;j<11;j++){
        const f=curve.getPoint(j/11);
        add(meshFaces([-.16,0,0,.16,0,0,0,-.37,.035],[0,1,2]),cloth(['#f3c779','#e6a48f','#c9ded0','#99bba0'][j%4]),f.x,f.y,f.z,v);
      }
    }
    // どんぐりの かご
    { const bk = new T.Group(); bk.position.set(-1.6, 0, 35.6); grp.add(bk); add(new T.CylinderGeometry(.42, .32, .4, 14), std('#c99a5c', .9), 0, .2, 0, bk);
      const h = add(new T.TorusGeometry(.38, .035, 5, 16, Math.PI), std('#b98a55'), 0, .38, 0, bk); h.rotation.y = .4;
      for (let j = 0; j < 5; j++) add(new T.SphereGeometry(.1, 8, 6), std('#8a5a36', .6), Math.cos(j * 1.3) * .2, .42, Math.sin(j * 1.3) * .2, bk); }
    const fire = new T.Group(); fire.position.set(2, 0, 31); grp.add(fire);
    for (let i = 0; i < 5; i++) { const l = add(new T.CylinderGeometry(.09, .09, 1, 6), std('#7d5636'), 0, .12, 0, fire); l.rotation.set(Math.PI / 2, i * 1.26, 0); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28, r = add(new T.DodecahedronGeometry(.24, 0), std('#c4bdb2', .9), Math.cos(a) * .95, .13, Math.sin(a) * .95, fire); r.scale.y = .62; }
    const flame = add(new T.ConeGeometry(.35, .9, 10), new T.MeshBasicMaterial({color: '#ffb347'}), 0, .55, 0, fire);
    const flame2 = add(new T.ConeGeometry(.2, .55, 10), new T.MeshBasicMaterial({color: '#fff1a8'}), 0, .45, 0, fire);
    const fireGlow = glowAt(fire, '#ffb35c', 3.6, .55, 0, .7, 0);
    // まるたの ベンチ
    [[-1.2, 31.4, -1.1], [5.2, 31.4, 1.1]].forEach(([x, z, ry]) => { const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; grp.add(b);
      const lg = add(new T.CylinderGeometry(.36, .36, 2, 14), std('#c98f55', .9), 0, .5, 0, b); lg.rotation.z = Math.PI / 2;
      [-1, 1].forEach(e => { const c = add(new T.CircleGeometry(.34, 14), std('#ecc993', .9), e * 1.005, .5, 0, b); c.rotation.y = e * Math.PI / 2; });
      [-.6, .6].forEach(e => add(new T.BoxGeometry(.18, .22, .5), std('#9a6a3e'), e, .11, 0, b)); });
    // ランタン(夜に ひかる)
    const lanterns = [[-3.7, 27.8], [5.5, 34], [-6.5, 31.5], [3.1, 23.6]].map(([x, z]) => {
      const p = new T.Group(); p.position.set(x, 0, z); grp.add(p);
      const bronze=std('#714223'),gold=std('#d88e38');
      add(new T.CylinderGeometry(.048,.074,1.38,8),bronze,0,.69,0,p);
      add(new T.CylinderGeometry(.17,.085,.12,8),gold,0,1.35,0,p);
      const lampM = new T.MeshBasicMaterial({color:'#ffe3a1'});
      add(new T.CylinderGeometry(.145,.105,.29,8),lampM,0,1.555,0,p);
      add(new T.CylinderGeometry(.05,.22,.14,8),bronze,0,1.76,0,p);
      add(new T.SphereGeometry(.057,8,6),gold,0,1.86,0,p);
      const fallback = p.children.slice();
      const glow = glowAt(p, '#ffd27a', 2.2, .25, 0, 1.55, 0);
      if (g.Scenery && x === -3.7) {
        g.Scenery.place(T, 'lantern-post', p, {height: 2}).then(model => {
          if (model) p.remove(...fallback);
        });
      }
      return {lamp: lampM, glow};
    });
    // さく と 花と きのこ
    if (fkOn && FG.has(['wooden-fence'])) { const L = []; for (let k = 0; k < 4; k++) { const a = 2.04 + k * .28; L.push([Math.cos(a) * 7.3, 32 + Math.sin(a) * 7.3, -(a + Math.PI / 2), 1]); } const o = FG.place(T, 'wooden-fence', L); if (o) fk.add(o); }
    else for (let i = 0; i < 7; i++) { const a = 1.9 + i * .2, x = Math.cos(a) * 7.3, z = 32 + Math.sin(a) * 7.3; add(new T.CylinderGeometry(.07, .08, .8, 6), std('#9a6a3e'), x, .4, z); if (i) { const pa = 1.9 + (i - .5) * .2; const r = add(new T.BoxGeometry(.08, .08, 1.5), std('#b07a4a'), Math.cos(pa) * 7.3, .55, 32 + Math.sin(pa) * 7.3); r.rotation.y = -pa; } }
    [[-6, 36.5], [-5.2, 37.3], [-1.5, 37.6]].forEach(([x, z], i) => { add(new T.CylinderGeometry(.06, .08, .22, 7), std('#f6ead6'), x, .11, z); add(new T.SphereGeometry(.17, 10, 6, 0, 6.29, 0, 1.6), std(['#e8584a', '#f2a65a', '#e8584a'][i], .5), x, .2, z); });
    [[4.5, 36], [6.2, 28], [-5.5, 27.5]].forEach(([x, z], k) => { for (let j = 0; j < 4; j++) { const a = j * 1.6 + k; add(new T.CylinderGeometry(.015, .015, .3, 4), std('#6aa84f'), x + Math.cos(a) * .25, .15, z + Math.sin(a) * .25).userData.noLine = true; add(new T.SphereGeometry(.08, 7, 5), std(['#ff8fb1', '#ffd166', '#a78bfa', '#ffffff'][(j + k) % 4], .5), x + Math.cos(a) * .25, .32, z + Math.sin(a) * .25); } });
    // かんばん
    const sign = new T.Group(); sign.position.set(2.78, 0, 22); grp.add(sign);
    // 小さな道しるべ。板目・真鍮の留め具と明るい矢印を1枚の面に描く。
    add(new T.CylinderGeometry(.066,.09,1.31,8),std('#623c22'),0,.655,0,sign);
    const panel=document.createElement('canvas');panel.width=384;panel.height=192;
    const pen=panel.getContext('2d');
    const wood=pen.createLinearGradient(0,4,0,192);
    wood.addColorStop(0,'#eaad56');wood.addColorStop(.2,'#ac6125');wood.addColorStop(1,'#683218');
    pen.fillStyle=wood;pen.fillRect(0,0,384,192);
    pen.lineWidth=4;
    for(let j=0;j<12;j++){
      const h=j*16;
      pen.strokeStyle=j%2?'#ffce832b':'#52170449';
      pen.beginPath();pen.moveTo(0,h);pen.bezierCurveTo(140,h-27,220,h+28,384,h-8);pen.stroke();
    }
    pen.strokeStyle='#e6a554';pen.lineWidth=6;pen.strokeRect(9,9,366,174);
    for(const x of [36,348]) {
      for(const [r,y,color] of [[13,98,'#572613'],[10,94,'#df8620'],[5,90,'#fff5a4']]){
        pen.fillStyle=color;pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill();
      }
    }
    pen.strokeStyle='#fffadd';pen.lineWidth=26;pen.lineCap='round';pen.lineJoin='round';
    pen.shadowColor='#411e14';pen.shadowOffsetY=6;
    pen.beginPath();pen.moveTo(132,98);pen.lineTo(192,44);pen.lineTo(252,98);pen.moveTo(192,48);pen.lineTo(192,149);pen.stroke();
    const panelTex=new T.CanvasTexture(panel);panelTex.encoding=T.sRGBEncoding;
    const plank=add(new T.BoxGeometry(1.05,.525,.1),std('#673a20'),0,1.23,.06,sign);
    const mark=add(new T.PlaneGeometry(1.05,.525),new T.MeshBasicMaterial({map:panelTex,toneMapped:false}),0,0,.056,plank);
    mark.userData.noLine=true;sign.rotation.y=-.21;sign.rotation.z=-.041;
    const trailBoards = [[-5.2,32.4,'← おか','#386a53'],[5.9,30.2,'はな →','#a45066'],[2.16,24.48,'↑ はらっぱ','#245b73'],[-8.5,19.75,'← かぜのはら','#386a53'],[9.8,25.9,'ひだまり →','#7b572f']];
    for (const [x,z,label,col] of trailBoards){
      const g0=new T.Group();g0.position.set(x,0,z);grp.add(g0);
      add(new T.CylinderGeometry(.055,.08,1.16,7),std('#755032'),0,.58,0,g0);
      const t=document.createElement('canvas');t.width=256;t.height=96;
      const c=t.getContext('2d'); c.fillStyle='#ffe6b6';c.fillRect(0,0,256,96);
      c.strokeStyle=col;c.lineWidth=12;c.strokeRect(6,6,244,84);c.fillStyle=col;
      c.textAlign='center';c.textBaseline='middle';c.font='bold 35px sans-serif';c.fillText(label,128,49);
      const tx=new T.CanvasTexture(t);tx.encoding=T.sRGBEncoding;
      add(new T.BoxGeometry(1.31,.53,.096),std('#856047'),0,1.28,0,g0);
      const inkMat=new T.MeshBasicMaterial({map:tx,toneMapped:false});
      const front=add(new T.PlaneGeometry(1.24,.47),inkMat,0,1.28,.05,g0);
      front.userData.noLine=true;
      // 裏は文字を左右反転させず、小さな木目の札として残す。
      if(z>23&&label.includes('↑')){
        front.position.z=.052; // キャンプ側(+z)から読む
      }
    }
    // いばらの とびら
    const gate = new T.Group(); gate.position.set(GATE.x, 0, GATE.z); grp.add(gate);
    for (let i = 0; i < 7; i++) { const v = add(new T.TorusGeometry(.5, .08, 6, 14), std('#5b7d3a'), (i - 3) * .7, .6 + (i % 2) * .4, 0, gate); v.rotation.y = i; const th = add(new T.ConeGeometry(.08, .3, 5), std('#c96b6b'), (i - 3) * .7, 1.1 + (i % 2) * .4, .1, gate); th.rotation.x = 1; }
    // 大ボスの ひろばへの みち: ふとい 木の根の とびら(ひらくまで とおれない)
    const roots = {};
    ARENAS.forEach(a => {
      const sg = PATHS.find(q => q[5] === a.id), rg = new T.Group(); rg.position.set((sg[0] + sg[2]) / 2, 0, (sg[1] + sg[3]) / 2); rg.rotation.y = Math.atan2(sg[2] - sg[0], sg[3] - sg[1]); grp.add(rg);
      [[-1.5, 0, 1.4], [0, .5, 1.7], [1.5, 0, 1.4], [-.7, -.5, 1.1], [.8, -.6, 1.2]].forEach(([x, z, r]) => add(new T.TorusGeometry(r, .2, 6, 14, Math.PI), std('#7a5234', .95), x, 0, z, rg));
      [[-1.6, 1.5], [.1, 1.9], [1.5, 1.5], [-.6, 1.2], [.9, 1.3]].forEach(([x, y]) => add(new T.IcosahedronGeometry(.38, 0), std('#6fa652'), x, y, 0, rg));
      roots[a.id] = rg;
    });
    // 小さな広場: 入り口の しげみ(しまっている日) と たからばこ
    const nooks = {};
    SIDES.forEach(a => {
      const sg = PATHS.find(s => s[5] === a.id), bush = new T.Group(); bush.position.set(sg[0] + (sg[2] - sg[0]) * .35, 0, sg[1] + (sg[3] - sg[1]) * .35); bush.rotation.y = Math.atan2(sg[2] - sg[0], sg[3] - sg[1]); grp.add(bush);
      [[-1, .55, 1], [0, .7, 1.15], [1, .55, 1], [-.5, 1.15, .8], [.5, 1.15, .8]].forEach(([x, y, r]) => add(new T.IcosahedronGeometry(r, 0), std('#4f8f58'), x * 1.1, y, 0, bush));
      const chest = new T.Group(); chest.position.set(a.x, 0, a.z); chest.rotation.y = Math.atan2(sg[0] - a.x, sg[1] - a.z); grp.add(chest);
      add(new T.BoxGeometry(1, .55, .7), std('#b0703c', .8), 0, .28, 0, chest); add(new T.BoxGeometry(1.04, .1, .74), std('#e2b84a', .4), 0, .5, 0, chest);
      const lid = new T.Group(); lid.position.set(0, .56, -.35); chest.add(lid);
      add(new T.CylinderGeometry(.35, .35, 1, 12, 1, false, 0, Math.PI), std('#c07f45', .8), 0, 0, .35, lid).rotation.set(0, 0, Math.PI / 2);
      add(new T.BoxGeometry(.14, .18, .06), std('#e2b84a', .4), 0, .05, .72, lid);
      const shine = glowAt(chest, '#fff2a6', 2.6, .4, 0, .8, 0);
      nooks[a.id] = {a, bush, chest, lid, shine, x: a.x, z: a.z};
      rocks.push({x: a.x, z: a.z, r: .7});
    });
    // さがせるもの(場所は 行くたびに A.enter で きまる)
    const spots = SPOTS.map(([k, ar, fx, fz], i) => {
      const o = new T.Group(); o.position.set(fx || 0, 0, fz || 0); grp.add(o);
      const col = {berry: '#e2465b', apple: '#e8503e', mushroom: '#e8584a', flower: '#ff8fb1', stone: '#9be7ff'}[k];
      const crop=new T.Group();o.add(crop);
      if(k==='berry'||k==='apple'){
        if(k==='apple')add(new T.CylinderGeometry(.212,.323,2.42,9),std('#815039'),0,1.155,0,o);
        Wonders.berries(T,o,crop,k==='apple');
      }else if(k==='mushroom'){
        const rows=[];
        for(const [x,z,r] of [[0,0,1],[-.246,.164,.56],[.294,-.051,.65]]){
          rows.push(['#f6ead6',x,.194*r,z,.09*r,.211*r,.088*r],[col,x,.358*r,z,.246*r,.164*r,.244*r]);
          for(let j=0;j<5;j++)rows.push(['#fff2bd',x+.157*r*Math.sin(j*1.256),.473*r,z+.156*r*Math.cos(j*1.256),r*.047,r*.025,r*.042]);
        }
        Wonders.bunch(T,crop,rows);
      }else if(k==='flower'){
        const rows=[];
        for(let i=0;i<3;i++){
          const x=.261*(i-1),z=i===1?-.146:.037,y=i===1?.583:.402;
          rows.push(['#468345',x,y*.5,z,.029,y*.54,.028],['#ffbe37',x,y,z,.084,.07,.081]);
          for(let j=0;j<6;j++)rows.push([['#ff81a8','#fff4cd','#bd92e9'][i],x+.103*Math.sin(j*1.047),y-.033,z+.108*Math.cos(j*1.047),.076,.062,.077]);
        }
        Wonders.bunch(T,crop,rows);
      }
      else if (k === 'stone') { const s = add(new T.OctahedronGeometry(.25, 0), new T.MeshStandardMaterial({color: col, roughness: .15, emissive: col, emissiveIntensity: .3}), 0, .3, 0, o); s.scale.y = 1.3; }
      const glow = add(new T.RingGeometry(.55, .75, 24), new T.MeshBasicMaterial({color: '#fff6b0', transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide}), 0, .03, 0, o); glow.rotation.x = -Math.PI / 2;
      const puff = glowAt(o, '#fff2a6', k === 'apple' ? 2.4 : 1.6, .3, 0, k === 'apple' ? 1.8 : .45, 0);
      return {id: 's' + i, k, area: ar, fixed: fx != null, x: fx || 0, z: fz || 0, o, crop, glow, puff, r: k === 'apple' ? 1.6 : 1.1};
    });
    // ---- 夜の ほたる・たき火の けむり・たき火の あかり(かるくする時は なし) ----
    let flies = null, smoke = [], fireLight = null;
    if (!lite) {
      const N = 90, pos = new Float32Array(N * 3), base = [], spots2 = [[0, 30, 9], [22, 26, 8], [-38, -13, 6], [41, -6, 8], [-22, 27, 7], [-20, -2, 9]];
      for (let i = 0; i < N; i++) { const c = spots2[i % spots2.length], a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * c[2]; base.push([c[0] + Math.cos(a) * r, .6 + Math.random() * 2, c[1] + Math.sin(a) * r, Math.random() * 6.28]); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      flies = new T.Points(geo, new T.PointsMaterial({color: '#fff59a', size: .22, map: Look ? Look.glowTex(T) : null, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false}));
      flies.userData = {base, noLine: true}; flies.frustumCulled = false; flies.visible = false; grp.add(flies);
      if (Look) for (let i = 0; i < 4; i++) { const s = new T.Sprite(new T.SpriteMaterial({map: Look.glowTex(T), color: '#d9d2c8', transparent: true, opacity: 0, depthWrite: false})); s.userData.t = i * .8; fire.add(s); smoke.push(s); }
      fireLight = new T.PointLight('#ffae5c', 0, 13, 1.6); fireLight.position.set(0, 1.4, 0); fire.add(fireLight);
    }
    // 見た目: アニメっぽい影と ふちの線
    if (Look) { Look.toonify(T, grp); if (!lite) Look.outline(T, grp, {thick: .03, minR: .12, inst: true}); }
    // しぜんの そざい(FreeGame3DAssets, CC0): まるたの そばに きのこの むれ、きりかぶ・いわ・しだ(色は パステルに よせてある)。
    // 歩けるところの外におく。絵が届くまでは元の木を使う。
    if (g.Scenery) {
      const nf = new T.Group(); nf.userData.noLine = true; grp.add(nf);
      const put = (n, o) => g.Scenery.place(T, n, nf, o).then(m => { if (m && Look) Look.toonify(T, m); return m; });
      let sd = 11; const nr = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      const edge = (a, an, d) => [a.x + Math.cos(an) * (a.r + d), a.z + Math.sin(an) * (a.r + d)];
      if (!lite) {
        const sh = AREAS.find(q => q.id === 'shroom'), dp = AREAS.find(q => q.id === 'deep');
        const ok = (x, z) => inside(x, z, 0, true).out > .35;
        // きのこのもり: たおれた まるた 2本(ふちの すぐ そと)+ 内がわに きのこの むれ
        [[2.4, 'nf_log', .32], [4.1, 'nf_log_hollow', .64]].forEach(([an, n, h]) => {   // まるたは よこに ながいので 高さで 大きさを きめる
          const [x, z] = edge(sh, an, .9); if (!ok(x, z)) return;
          put(n, {height: h, x, z, yaw: -an});
          [[-.25, .4, .36], [.35, .5, .28], [.05, -.2, .3]].forEach(([da, dd, h]) => { const [mx, mz] = edge(sh, an + da * .12, dd - .2); put('nf_mushrooms', {height: h, x: mx, z: mz, yaw: nr() * 6.28}); });
          const [fx, fz] = edge(sh, an + .14, 1.4); put('nf_fern', {height: .65, x: fx, z: fz, yaw: nr() * 6.28});
        });
        [[3.2, 'nf_stump_moss', .55], [5.3, 'nf_stump', .5]].forEach(([an, n, h]) => { const [x, z] = edge(sh, an, .8); if (!ok(x, z)) return; put(n, {height: h, x, z, yaw: nr() * 6.28}); const [mx, mz] = edge(sh, an + .07, .1); put('nf_flyagaric', {height: .3, x: mx, z: mz, yaw: nr() * 6.28}); });
        // おくのもり: くぼみ まるた・こけの きりかぶ・大きな いわ・しだ
        [[1, 'nf_log_hollow', {height: .62}], [2.3, 'nf_stump_moss', {height: .6}], [3.6, 'nf_rock_block', {height: 1.5}], [5.4, 'nf_log', {height: .3}]].forEach(([an, n, o]) => {
          const [x, z] = edge(dp, an, 1); if (!ok(x, z)) return;
          put(n, Object.assign({x, z, yaw: -an}, o));
          const [mx, mz] = edge(dp, an + .08, .15); put(n === 'nf_rock_block' ? 'nf_fern' : 'nf_mushrooms', {height: n === 'nf_rock_block' ? .6 : .32, x: mx, z: mz, yaw: nr() * 6.28});
        });
        for (let i = 0; i < 8; i++) { const a = i % 2 ? sh : dp, [x, z] = edge(a, nr() * 6.283, .6 + nr() * .8); if (ok(x, z)) put(i % 3 ? 'nf_fern' : 'nf_tussock', {height: .5 + nr() * .2, x, z, yaw: nr() * 6.28}); }
        // かわべりの 小いし
        const rv = AREAS.find(q => q.id === 'river');
        [[.6, 'nf_rock_cobbles', 1.3], [5.6, 'nf_rock_oval', 1]].forEach(([an, n, w]) => { const [x, z] = edge(rv, an, .8); if (ok(x, z)) put(n, {width: w, x, z, yaw: an}); });
      }
    }
    if (fk.children.length) grp.add(fk);   // もりの そざいは 自分の 絵の かきかた なので トゥーンや ふちどりは しない
    const book = g.StoryForest && g.StoryForest.create(T, {
      parent:grp, lite, pts:paintedTrees, hide:fallback, areas:AREAS, paths:PATHS,
      dist:segInfo, outside:(x,z)=>inside(x,z,0,true).out
    });
    return {group: grp, book, river, camBlock, fk: fk.children.length ? fk : null, rocks, roots, komorebi, gate, fire, flame, flame2, fireGlow, fireLight, smoke, flies, lanterns, springGlow, spots, nooks, tent: {x: -5.5, z: 33}, start: {x: 0, z: 28.25}};
  }
  // ---- うかぶ武器・まほうの玉 ----
  function buildWeapon(T, style, color, look) {
    const grp = new T.Group(), inner = new T.Group(); grp.add(inner);
    const acc = new T.Color(color || '#7fcfb4'); look = look || {};
    const m = (geo, c, x, y, z, e = 0) => { const o = new T.Mesh(geo, new T.MeshStandardMaterial({color: c, roughness: .35, metalness: .1, emissive: c, emissiveIntensity: e})); o.position.set(x, y, z); inner.add(o); return o; };
    if (style === 'magic' && look.shot === 'fries') {   // ぽち: ポテトの まほう(きいろい たまの まわりに ポテト)
      m(new T.SphereGeometry(.15, 18, 14), '#ffd84a', 0, 0, 0, .6);
      for (let j = 0; j < 3; j++) { const f = m(new T.BoxGeometry(.045, .2, .045), '#ffd23f', Math.cos(j * 2.1) * .1, .14, Math.sin(j * 2.1) * .1, .35); f.rotation.z = (j - 1) * .35; }
      const ring = m(new T.TorusGeometry(.26, .025, 6, 28), '#fff4c2', 0, 0, 0, .5); ring.rotation.x = 1.2;
      const star = m(new T.BoxGeometry(.05, .16, .05), '#ffe066', .3, 0, 0, .6);
      return {grp, inner, ring, star};
    }
    if (style === 'magic') {
      m(new T.SphereGeometry(.16, 18, 14), acc, 0, 0, 0, .6);
      const ring = m(new T.TorusGeometry(.26, .025, 6, 28), '#fff4c2', 0, 0, 0, .5); ring.rotation.x = 1.2;
      const star = m(new T.OctahedronGeometry(.07, 0), '#ffe066', .3, 0, 0, .8);
      return {grp, inner, ring, star};
    }
    if (look.weapon === 'spear') {   // るる: かわいい あくまの やり(むらさき、さきが みつまた)
      const pc = '#7b4bb8', tc = '#e7c8ff';
      m(new T.CylinderGeometry(.03, .035, .82, 8), pc, 0, .41, 0, .15);
      m(new T.SphereGeometry(.055, 10, 8), acc, 0, 0, 0, .3);
      m(new T.TorusGeometry(.06, .02, 6, 16), tc, 0, .5, 0, .3).rotation.x = Math.PI / 2;
      m(new T.BoxGeometry(.3, .045, .05), pc, 0, .83, 0, .15);
      const mid = m(new T.ConeGeometry(.06, .22, 4), tc, 0, .98, 0, .3); mid.rotation.y = Math.PI / 4; mid.scale.z = .45;
      [-1, 1].forEach(sd => { const side = m(new T.ConeGeometry(.045, .17, 4), tc, sd * .14, .94, 0, .3); side.rotation.y = Math.PI / 4; side.rotation.z = -sd * .18; side.scale.z = .45; });
      const heart = m(new T.SphereGeometry(.04, 8, 6), '#ff8fd0', 0, .76, .03, .5); heart.scale.set(1.2, 1, .6);
      return {grp, inner};
    }
    // けん: 持ち手の下が回転の中心。刃は +Y
    m(new T.CylinderGeometry(.035, .04, .22, 8), '#6b4a33', 0, .11, 0);
    m(new T.SphereGeometry(.05, 10, 8), acc, 0, 0, 0, .3);
    m(new T.BoxGeometry(.28, .05, .07), acc, 0, .24, 0, .3);
    m(new T.BoxGeometry(.1, .58, .03), '#eef3ff', 0, .55, 0, .25);
    const tip = m(new T.ConeGeometry(.071, .14, 4), '#eef3ff', 0, .91, 0, .25); tip.rotation.y = Math.PI / 4; tip.scale.z = .42;
    return {grp, inner};
  }

  function create(X) {
    const {T, scene, camera, me, Care, Sound} = X, Look = g.Look;
    const $ = (id) => document.getElementById(id);
    const C = X.C; let styleId = STYLES[X.fight || C.fight] ? (X.fight || C.fight) : 'float_weapon', ST = STYLES[styleId];
    const store = X.store || {getItem: () => null, setItem() {}};
    let lite = store.getItem('kidschara.lite') === '1';
    const effects=g.ForestEffects.create(T,scene,camera), grove=g.Wonders.woods(T,scene,camera);
    const memory=X.journal.record;
    let world = buildWorld(T, lite); world.group.visible = false; scene.add(world.group);
    // ためし版だけの しらべる道具(あいての つよさ・カメラの きょり)。ほんばんでは いつも ふつう
    const dbgKey = 'kidschara.' + (X.C.id || 'x') + '.dbg';
    let dbg = {pow: 1, dist: 0, hour: -1, weather: -1, join: 0};
    if (X.C.trial) { try { Object.assign(dbg, JSON.parse(store.getItem(dbgKey) || '{}')); } catch (e) {} }
    const monLayer = new T.Group(); monLayer.visible = false; scene.add(monLayer);
    // 両端を細くして少し反らせ、カメラが低いときも軌跡が読めるようにする。
    function ribbon(r,w,off) {
      const points=[],indices=[];
      for(let i=0;i<=26;i++){
        const f=i/26,a=.36+2.42*f+off,width=Math.sin(f*Math.PI)**.73*w;
        for(const d of [r-width,r])points.push(Math.cos(a)*d,Math.sin(a)*d,(f-.5)*.48);
        if(i<26){const b=i*2;indices.push(b,b+1,b+2,b+1,b+3,b+2);}
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(indices);return geo;
    }
    const swoosh = new T.Mesh(ribbon(1.25,.414,0), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide}));
    swoosh.rotation.x = -Math.PI / 2; const swG = new T.Group(); swG.add(swoosh); scene.add(swG);
    const edge=new T.Mesh(ribbon(1.31,.095,-.04),new T.MeshBasicMaterial({color:0xffcd5b,transparent:true,depthWrite:false,opacity:0,side:T.DoubleSide}));
    edge.rotation.x=-Math.PI/2;swG.add(edge);swG.visible=false;
    const aura = new T.Mesh(new T.RingGeometry(.5, .75, 28), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide}));
    aura.rotation.x = -Math.PI / 2; scene.add(aura);
    // まもりの わ(まもりの わざの あいだ)と、おとなの わざ「ひかりの わ」
    const shield = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({color: '#8fd0ff', transparent: true, opacity: 0, depthWrite: false}));
    shield.userData.noLine = true; shield.visible = false; scene.add(shield);
    const bigRing = new T.Mesh(new T.RingGeometry(.86, 1, 40), new T.MeshBasicMaterial({color: '#ffe066', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide}));
    bigRing.rotation.x = -Math.PI / 2; bigRing.userData.noLine = true; bigRing.visible = false; scene.add(bigRing);
    let ringT = -1;
    let W = buildWeapon(T, styleId, C.color, {weapon: C.weapon, shot: C.shot}); W.grp.visible = false; scene.add(W.grp); if (Look) Look.toonify(T, W.grp);
    // あめ(かるくする時は 霧だけ)
    let rain = null;
    function makeRain() {
      if (rain || lite) return;
      const N = 420, pos = new Float32Array(N * 6), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      rain = new T.LineSegments(geo, new T.LineBasicMaterial({color: '#dbeaff', transparent: true, opacity: .45, depthWrite: false}));
      rain.frustumCulled = false; rain.visible = false; rain.userData.d = Array.from({length: N}, () => [Math.random() * 30 - 15, Math.random() * 14, Math.random() * 30 - 15]); scene.add(rain);
    }
    const drops = [], bolts = [], acorns = [], pops = [], waves = [];
    const tmp = new T.Vector3(), tmp2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), q1 = new T.Quaternion();
    const warnMat = () => new T.MeshBasicMaterial({color: 0xff5a4e, transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide});

    const camRay = new T.Raycaster(), camDir = new T.Vector3(), framing = new T.Vector3(); let camD = 7, camHit = 0, camN = 0, combatLift = 0;
    const A = {active: false, lock: true, yaw: 0, pitch: .42, input: {x: 0, y: 0, cam: 0, camY: 0}, holdAtk: false, STYLES, ROLES, MONS, AREAS, style: styleId, target: null, speaker: null};
    let P = null, mons = [], roleId = 'power', trip = null, area = null, downT = 0, ending = false, routeMark = null;
    let hunt=null;
    const huntArt=new Map();
    function hunterArt(key){
      if(huntArt.has(key))return huntArt.get(key);
      const thunder=key==='thunder', root=new T.Group();
      const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85});
      const stem=new T.Mesh(new T.CylinderGeometry(.045,.065,.64,9),mat('#8b5a41'));stem.position.y=.16;root.add(stem);
      const cap=new T.Mesh(new T.OctahedronGeometry(.15),mat(thunder?'#e5baff':'#e8bf79'));
      cap.position.y=.51;root.add(cap);huntArt.set(key,root);
      if(T.GLTFLoader)new T.GLTFLoader().load('hunting-assets/'+(thunder?'thunder':'wood')+'-wand.glb',gl=>{
        if(!gl?.scene)return;
        root.clear();root.add(gl.scene);
      },undefined,()=>{});
      return root;
    }
    function huntSetWeapon(key){
      if(!hunt||!['normal','thunder'].includes(key))return false;
      if(hunt.wand)W.grp.remove(hunt.wand);
      hunt.wand=hunterArt(key);W.grp.add(hunt.wand);hunt.weapon=key;
      return true;
    }
    A.setHuntWeapon=huntSetWeapon;
    function huntPhase(phase){
      if(!hunt)return;
      hunt.phase=phase;hunt.age=0;
      hunt.notice='';hunt.noticeFor=0;
    }
    A.huntStatus=()=>hunt&&({
      phase:hunt.phase,age:hunt.age,flash:hunt.flash,leaf:hunt.leaf,volume:!!hunt.fx.world,weapon:hunt.weapon,hp:Math.ceil(hunt.frog.hp),max:hunt.frog.max,
      opened:hunt.phase==='open',wins:hunt.phase==='won'?1:0,won:hunt.phase==='won',
      playerHp:P.hp,playerMax:P.max,lastHit:hunt.lastHit||null, fx:{foam:hunt.fx.foam.visible,water:hunt.fx.world.line.visible||hunt.fx.world.ring.visible,lightning:hunt.flash>0,leaves:hunt.leaf>0,slash:hunt.slash>0},
      notice:hunt.notice||'',remaining:hunt.phase==='open'?Math.max(0,hunt.duration-hunt.age):0
    });
    function huntNotice(words,secs=1.5){hunt.notice=words;hunt.noticeFor=secs;}
    function huntMakeFx(){
      const root=new T.Group();scene.add(root);
      const plain=(c,opacity=1)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false});
      const add=(geo,mat,parent=root)=>{const m=new T.Mesh(geo,mat);m.userData.noLine=true;m.userData.noCast=true;parent.add(m);return m;};
      const floor=(g,c,a,p=root)=>{const m=add(g,plain(c,a),p);m.rotation.x=-Math.PI/2;return m};
      const line=new T.Group(),foam=new T.Group();root.add(line,foam);
      const lane=floor(new T.PlaneGeometry(2.58,10.1),'#0984af',.46,line);lane.position.z=5.05;
      for(const side of [-1,1]){
        const edge=floor(new T.PlaneGeometry(.052,10.1),'#dbffff',.92,line);edge.position.set(side*1.29,.004,5.05);
      }
      const bubbles=Array.from({length:18},(_,i)=>{
        const b=floor(new T.RingGeometry(.79,1,16),i%3?'#dffaff':'#fbffff',.8,foam);
        b.position.set(Math.sin(i*2.4)*.97,.004*(i%3),.7+(i%6)*1.64);return b;
      });
      const ring=floor(new T.RingGeometry(.963,1,64),'#e4ffff',.88);
      const circle=floor(new T.CircleGeometry(1,64),'#197eb0',.32);
      const knot=new T.Group();root.add(knot);
      const weak=add(new T.OctahedronGeometry(.20),plain('#fff3a1'),knot);
      const hoop=add(new T.TorusGeometry(.31,.03,6,32),plain('#ffb73a'),knot);
      for(const m of [weak,hoop]){m.material.depthTest=false;m.renderOrder=9;}
      root.children.forEach(o=>o.visible=false);
      const world=g.HuntVolume.make(T,root);
      return {root,world,line,lane,ring,circle,foam,bubbles,knot,weak,hoop};
    }
    // Draw and resolve the impact from the same leading position in world space.
    function huntFront(h){
      return h.method==='ring'?1.15+5.2*Math.min(1,h.age/.56):1.55+8.55*Math.min(1,h.age/.79);
    }
    function huntDisposeFx(H){
      scene.remove(H.fx.root);
      const geo=new Set(),mat=new Set();
      H.fx.root.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mat.add(o.material);});
      geo.forEach(q=>q.dispose());mat.forEach(q=>q.dispose());
      if(H.wand)W.grp.remove(H.wand);
      W.inner.visible=true;W.grp.scale.copy(H.weaponScale);W.grp.quaternion.identity();
      const f=H.frog;monLayer.remove(f.parts.root);for(const x of [f.shadow,f.ring,f.laneG,...f.small]){
        monLayer.remove(x);x.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
      }
      H.ar.closed=H.oldClosed;
      mons=H.other;
      for(const m of mons){const v=H.before.get(m);if(!v)continue;m.parts.root.visible=v.root;m.shadow.visible=v.shadow;}
      if(world.roots[H.ar.id])world.roots[H.ar.id].visible=H.oldClosed;
    }
    // A separate no-reward encounter. Enter returns to this revision's ordinary
    // adventure on exit; the caller provides a disposable save before A.enter.
    A.beginFrogPractice=function(initialWeapon='normal'){
      if(!A.active||!P||hunt)return false;
      const ar=AREAS.find(a=>a.arena==='suiren'),oldClosed=ar.closed;ar.closed=false;
      const other=mons,before=new Map(other.map(m=>[m,{root:m.parts.root.visible,shadow:m.shadow.visible}]));
      other.forEach(m=>{m.parts.root.visible=m.shadow.visible=m.ring.visible=m.laneG.visible=false;m.small.forEach(o=>o.visible=false);});
      const frog=newMon('suiren',ar,ar.x,ar.z,0);
      frog.temp=true;frog.metOk=true;frog.far=false;frog.aggro=true;frog.yaw=0;frog.hp=frog.max=128;
      frog.st='hunt-idle';frog.t=0;mons=[frog];
      clearWild();if(bud?.B?.root){scene.remove(bud.B.root);bud.B.root.removeFromParent();}bud=null;feedUi(null);
      hunt={ar,oldClosed,other,before,frog,fx:huntMakeFx(),phase:'ready',age:0,cycle:0,weapon:'normal',weaponScale:W.grp.scale.clone(),method:'line',notices:new Set(),origin:new T.Vector3(),yaw:0,flash:0,leaf:0,slash:0,fxAt:new T.Vector3(),slashAt:new T.Vector3(),slashYaw:0,lastHit:null,recover:false};
      W.inner.visible=false;huntSetWeapon(initialWeapon);
      weather=WEATHER[0];applySky();if(rain)rain.visible=false;
      area=ar;A.target=frog;A.lock=true;A.yaw=.22;A.pitch=.31;camD=8.9;P.hp=P.max=5;
      me.root.position.set(ar.x,0,ar.z+5.65);me.root.rotation.y=Math.PI;
      W.grp.position.copy(anchor(tmp));framing.set(0,0,0);
      const rocks=world.roots[ar.id];if(rocks)rocks.visible=false;
      grove.root.visible=false;X.say('',0);X.monSay('',0);mapOpen(false);ui(true);
      return true;
    };
    function huntPaint(m,dt){
      const h=hunt,f=h.fx,t=h.age,wind=h.phase.startsWith('wind-'),straight=h.method==='line',o=h.origin;
      f.line.visible=f.foam.visible=wind&&straight;
      f.ring.visible=f.circle.visible=wind&&!straight;
      if(f.line.visible){
        f.line.position.copy(o).setY(.055);f.line.rotation.y=h.yaw;f.lane.material.opacity=.28+.16*Math.sin(t*7)**2;
        f.foam.position.copy(o).setY(.079);f.foam.rotation.y=h.yaw;
        f.bubbles.forEach((b,i)=>{const a=(t*(1.8+i%3*.21)+i*.237)%1;b.scale.setScalar(.08+.26*a);b.material.opacity=(.93-.72*a)*Math.min(1,t/.23);});
      }
      if(f.ring.visible){f.ring.position.copy(o).setY(.054);f.circle.position.copy(o).setY(.05);f.ring.scale.setScalar(6.35);f.circle.scale.setScalar(6.35);f.circle.material.opacity=.21+.15*Math.sin(t*7)**2;}
      h.flash=Math.max(0,h.flash-dt);h.leaf=Math.max(0,h.leaf-dt);h.slash=Math.max(0,h.slash-dt);
      f.knot.visible=h.phase==='open'&&h.flash<.18&&h.leaf<.15;
      if(f.knot.visible){
        f.knot.position.set(m.pos.x+Math.sin(m.yaw)*2.13,1.18+Math.sin(t*5)*.07,m.pos.z+Math.cos(m.yaw)*2.13);
        f.knot.lookAt(camera.position);f.weak.rotation.y=t*5;f.hoop.rotation.z=t*1.5;f.knot.scale.setScalar(1+.17*Math.sin(t*9));
      }
      f.world.time(h,m,huntFront(h));
    }
    function huntWaterResolve(m,p){
      const h=hunt,dx=p.x-h.origin.x,dz=p.z-h.origin.z;
      const side=dx*Math.cos(h.yaw)-dz*Math.sin(h.yaw),front=dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw);
      const inside=h.method==='ring'?Math.hypot(dx,dz)<6.35:(Math.abs(side)<1.29&&front>.45&&front<10.1);
      h.avoided=!inside||!!P.dodge;
      if(h.avoided){Sound.huntDodge?.();huntNotice('よけた！',.63);}
      else {Sound.huntSplash?.();h.recover=P.hp<=1;P.hp=Math.max(1,P.hp-1);P.atk=null;P.queue=false;me.doAct('hurt',.50);X.shake();ui(true);}
    }
    function huntCycle(m,dt,p,look){
      const h=hunt;h.age+=dt;
      if(h.noticeFor>0&&(h.noticeFor-=dt)<=0)h.notice='';
      if(h.phase==='won'||h.phase==='lost'){m.st=h.phase==='won'?'friend':'hunt-idle';return;}
      if(h.phase==='ready'){
        m.st='hunt-idle';look(5);
        const delay=h.cycle===0?1.9:h.frog.hp<65?.79:1.09;
        if(h.age>=delay){
          h.method=h.cycle%2===0?'line':'ring';h.cycle++;h.origin.copy(m.pos);h.yaw=m.yaw;
          huntPhase('wind-'+h.method);Sound.huntTelegraph?.();
          huntNotice(h.method==='line'?'あわだ！ 水色の 外へ よけよう':'足もとの 輪から 出よう！',2);
        }
      }else if(h.phase.startsWith('wind-')){
        m.st='hunt-wind';
        // The warning is locked to its landing lane from the first bubble.
        if(h.age>=(m.hp<65?1.26:1.56)){
          h.impact=0;h.hitZ=0;
          huntPhase('water');m.st='hunt-water';h.resolved=false;Sound.huntWater?.();
        }
      }else if(h.phase==='water'){
        m.st='hunt-water';
        if(!h.resolved){
          const dx=p.x-h.origin.x,dz=p.z-h.origin.z;
          const distance=h.method==='ring'?Math.hypot(dx,dz):dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw);
          const lip=huntFront(h);
          if(lip>=distance||h.age>=(h.method==='ring'?.56:.79)){
            h.impact=h.age;h.hitZ=lip;h.resolved=true;huntWaterResolve(m,p);
          }
        }
        if(h.age>(h.method==='line'?1.25:.94)){
          if(h.recover){h.recover=false;P.hp=P.max;huntPhase('ready');huntNotice('ひとやすみ。 げんきが もどったよ！',1.72);h.age=-1.6;effects.pop(me.root.position,'heal',lite,.72);ui(true);}
          else if(h.avoided){huntPhase('open');h.duration=2.75;m.st='hunt-open';Sound.huntOpen?.();huntNotice('ひかった ところが じゃくてん！',2.4);}
          else {huntPhase('ready');huntNotice('つぎは しるしの 外へ',1.5);}
        }
      }else if(weakHunt(h)){
        m.st='hunt-open';if(h.age>=h.duration)huntPhase('ready');
      }
    }
    const weakHunt=h=>h.phase==='open';
    function huntHit(m,dmg,kind,at){
      const h=hunt;if(!h||m!==h.frog||h.phase==='won'||h.phase==='lost'||P.hp<=0)return;
      const thunder=kind==='thunder', exposed=weakHunt(h), raw=thunder?13:10;
      let n=exposed?(thunder?24:18):(thunder?3:2);
      if(dmg>raw+8)n+=exposed?5:1;
      m.hp=Math.max(0,m.hp-n);m.hitFlash=.16;m.sqv-=exposed&&thunder?4.6:1.1;
      h.lastHit={weapon:thunder?'thunder':'normal',damage:n,weak:exposed};
      const hit=at?.clone?.()||m.pos.clone().setY(1.85);
      effects.pop(hit,exposed?'weak':'hit',lite,exposed?.68:.53);
      if(!exposed)effects.burst(m.pos,m.def.r*.5,thunder?'#8de9ff':'#d3ecd6',lite?0:1,m.def.cy);
      if(thunder){h.fxAt.copy(hit).lerp(m.pos.clone().setY(1.42),.25);h.flash=exposed?.59:.26;h.leaf=0;}
      else if(!thunder){h.fxAt.copy(hit);h.leaf=.53;h.flash=0;}
      if(thunder&&exposed&&!h.staggered){h.duration=Math.min(3.30,h.duration+.48);h.staggered=true;}
      if(exposed){Sound.huntWeak?.();huntNotice((thunder?'かみなりが じゃくてんに！':'じゃくてんに あたった！')+'  −'+n,1.23);}
      else if(thunder){Sound.huntThunder?.();}
      else {Sound.huntHit?.();}
      X.plus((exposed?'じゃくてん ':'')+n,m.pos.clone().setY(3.16));
      if(!exposed&&h.phase==='ready')huntNotice('あたった！  −'+n,.61);
      if(m.hp<=0){
        huntPhase('won');huntNotice('やったね！ トバリワニに かったよ',90);
        m.st='friend';m.t=0;me.doAct('happy');Sound.happy();
      }
      ui();
    }
    function huntBolt(kind,big){
      const h=hunt, m=h.frog, electric=kind==='thunder';
      if(h.phase==='won'||h.phase==='lost')return;
      const color=electric?'#97eeff':'#e0efad', geo=electric?new T.OctahedronGeometry(.17):new T.SphereGeometry(.10,8,6);
      if(!electric){h.slash=.30;h.slashYaw=me.root.rotation.y-(Math.PI/2+.93);h.slashAt.copy(me.root.position);h.slashAt.y+=.64;geo.scale(.53,.57,2.7);}
      const material=new T.MeshBasicMaterial({color,toneMapped:false});
      const orb=new T.Mesh(geo,material);
      if(electric){
        const pts=[new T.Vector3(-.23,.23,0),new T.Vector3(-.02,.20,0),new T.Vector3(-.05,-.05,0),new T.Vector3(.19,-.04,0),new T.Vector3(.04,-.27,0)];
        orb.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:'#ffefa2',toneMapped:false})));
      }
      orb.position.copy(anchor(tmp));scene.add(orb);
      const target=new T.Vector3(m.pos.x,m.def.cy,m.pos.z),vec=target.sub(orb.position);
      const speed=electric?13:18,maxRange=electric?9.6:7.2;
      if(vec.length()>maxRange+m.def.r*.35)vec.set(Math.sin(me.root.rotation.y),0,Math.cos(me.root.rotation.y));
      const b={m:orb,v:vec.normalize().multiplyScalar(speed),life:maxRange/speed,r:electric?.12:.09,dmg:(electric?13:10)+(big?12:0),tg:vec.lengthSq()>0?m:null,huntKind:kind,huntMax:maxRange};
      if(Math.hypot(m.pos.x-orb.position.x,m.pos.z-orb.position.z)>maxRange){b.tg=null;}
      bolts.push(b);
    }
    const size = () => Care.SIZE[X.s().stage];
    const gear = () => Care.gear ? Care.gear(X.s()) : {atk: 1, hp: 0, spd: 1, on: {}};
    let cheerT = 0;   // ちびもこの おうえん
    const level = () => g.AdventureLevel.info(X.s());
    const power = () => [.8, 1, 1.25][X.s().stage] * gear().atk * level().attack * (cheerT > 0 ? 1.2 : 1);   // そうびの ぶきで つよく なる
    const fast = () => Care.pace === 'fast';
    const advData = () => { const s = X.s(); s.adv = s.adv || {}; s.adv.wins = s.adv.wins || {}; s.adv.spots = s.adv.spots || {}; s.adv.met = s.adv.met || {}; s.adv.role = s.adv.role || 'power'; return s.adv; };
    const hasRole = (id) => ROLES[id] && (!ROLES[id].need || X.s().bag[ROLES[id].need] > 0);
    const knows = (id) => WAZA.some(w => w.id === id && X.s().stage >= w.stage);
    // ずかん: であった あいて・おともを おぼえる
    function xp(type,key){
      const change=g.AdventureLevel.award(X.s(),type,key);
      if(!change?.delta)return;
      trip.xp=(trip.xp||0)+change.delta;
      if(change.up){
        const add=change.after.hp-change.before.hp;P.max+=add;P.hp=Math.min(P.max,P.hp+add);
        X.levelUp(change);Sound.grow();
      }
      X.save();ui(true);
    }
    function meet(key,grant=true) { const ad = advData(); if (!ad.met[key]) { ad.met[key] = 1; trip.met.push(key); if(grant)xp('met',key); } }
    const gateOpen = () => (advData().wins.mokodon || 0) > 0;

    A.setLite = function (v) {
      lite = !!v; store.setItem('kidschara.lite', lite ? '1' : '0');
      if (A.active) return;   // つぎの ぼうけんから
      if (world.book) world.book.dispose();
      scene.remove(world.group); world = buildWorld(T, lite); world.group.visible = false; scene.add(world.group);
      if (lite && rain) { scene.remove(rain); rain = null; }
      mons.forEach(m => { if (!m.gone && !g.Woodland) spawnMon(m); });
    };
    A.lite = () => lite;
    A.setStyle = function (id) {   // ためし版で たたかいかたを切りかえる時だけ(ふだんはキャラの設定どおり)
      if (!STYLES[id] || A.active) return;
      scene.remove(W.grp); styleId = id; ST = STYLES[id]; A.style = id;
      W = buildWeapon(T, styleId, C.color, {weapon: C.weapon, shot: C.shot}); W.grp.visible = false; scene.add(W.grp); if (Look) Look.toonify(T, W.grp);
    };

    // 敵だけに、葉陰の青と夕日色のふちをつける。ヒットの色とキラの発光は最後まで残す。
    function forestFur(root) {
      root.traverse(mesh=>{
        if(!mesh.isMesh)return;
        [].concat(mesh.material).forEach(mat=>{
          if(!mat.isMeshToonMaterial || mat.userData.glow) return;
          mat.onBeforeCompile=shader=>{
            shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',`
                float sunSide = dot(normalize(normal), normalize(vec3(.64,.8,.31)));
                float rim = pow(1.0-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);
                vec3 shade = mix(vec3(.47,.55,.72),vec3(1.16,1.03,.90),smoothstep(-.5,.78,sunSide));
                outgoingLight=outgoingLight*shade + (diffuseColor.rgb+.05)*vec3(.58,.39,.15)*rim*smoothstep(-.1,.55,sunSide);
                #include <output_fragment>
              `);
          };
          mat.customProgramCacheKey=()=> 'forestFur1';
        });
      });
    }
    // ---- モンスター1匹ぶん ----
    function spawnMon(m) {
      const D = m.def;
      if (m.parts) { monLayer.remove(m.parts.root); if (m.parts.kit) m.parts.kit.dispose(); if(m.parts.release)m.parts.release(); }
      // 画面に入るまで座標と行動だけで管理する。遠い広場の子は初回に作らない。
      m.parts = D.beast ? {waiting:true,root:new T.Group(),dizzy:[]} : g.Woodland ? (m.home?{waiting:true,root:new T.Group(),dizzy:[]}:g.Woodland.make(T,m.kind,D,lite)) : D.big ? bigParts(T, D) : D.model ? smallParts(T, D) : D.build(T); m.stand = !g.Woodland && !!D.model && !D.proto; m.shrink = 1; if (D.scale) m.parts.root.scale.setScalar(D.scale); monLayer.add(m.parts.root);
      // 目が絵に描かれたモデルにも、怒った時だけ桃色のほっぺを重ねる。
      if(!m.parts.cheeks&&m.parts.dizzy.length){
        const pp=m.parts;
        pp.puff=pp.dizzy.map(eye=>{
          const pos=eye.position,r=eye.geometry.parameters.radius;
          const c=pp.add(new T.SphereGeometry(r,10,6),pp.std('#ff9c8e'),pos.x*1.36,pos.y-r*1.28,pos.z,eye.parent);
          c.visible=false;return c;
        });
      }
      if (!g.Woodland && Look) { const tz = Look.toonify(T, m.parts.root); m.parts.mats = m.parts.mats.map(x => tz.map.get(x) || x); forestFur(m.parts.root); if (!lite) Look.outline(T, m.parts.root, {thick: .019, color:'#41272e'}); }
      // つよい すがた: いちど かった ボスは つぎから つよく なって まっている(かりの いらいの 星が ふえる)
      const strong = !!D.boss && !m.temp && (advData().wins[m.kind] || 0) > 0;
      const hp = (D.shy&&!D.rare?Math.max(82,D.hp):D.hp) * (strong ? 1.5 : 1) * (D.big && g.Net ? 1 + (D.hpPer || 0) * Math.max(0, g.Net.count() - 1) : 1);
      // キラの すがた(なかまに なる子だけ。とても まれ)
      const kira = !!D.recruit && !m.temp && Math.random() < (C.trial ? .08 : .04);
      Object.assign(m, {hp, max: hp, strong, kira, helped:false,taps:0,wearyDone: false, fedCd: 0, hinted: false, broke: false, partDmg: 0, weakSaid: false, rage: false, callT: 8, shellT: 10, saidF: false, st: 'wander', t: Math.random() * 2, pos: new T.Vector3(m.hx, 0, m.hz), dir: new T.Vector3(0, 0, 1), target: new T.Vector3(),
        from: new T.Vector3(), y: 0, yaw: Math.random() * 6.28, spin: 0, flinch: 0, tiredDone: false, spinEyes:0, hitFlash: 0, sqx: 0, sqv: 0, slowT: 0, aggro: false, gone: false, far: false, wp: null, targets: []});
      m.parts.root.visible = true; m.shadow.visible = true;
    }
    // ---- 大ボスの からだ: モデルが あれば それ、なければ かりの すがた ----
    function bigParts(T, D) {
      const P = monParts(T);
      if (kitOk(D)) kitModel(T, P, D); else if (D.proto) fitModel(T, P, D); else standIn(T, P);
      // かたくなった時の まもりの まく(どの 大ボスでも おなじ)
      P.shield = P.add(new T.SphereGeometry(D.r * 1.2, 24, 14), new T.MeshBasicMaterial({color: '#dff6ff', transparent: true, opacity: .28, depthWrite: false}), 0, (D.top || 4) * .4, 0);
      P.shield.userData.noLine = true; P.shield.visible = false;
      P.stars = new T.Group(); P.stars.position.y = D.top || 4; P.body.add(P.stars); P.stars.visible = false;
      for (let i = 0; i < 6; i++) P.add(new T.OctahedronGeometry(.18, 0), new T.MeshBasicMaterial({color: '#ffd84d'}), Math.cos(i * 1.05) * 1.1, 0, Math.sin(i * 1.05) * 1.1, P.stars);
      P.body.traverse(o => { if (o.isMesh && o.material.emissive && P.mats.indexOf(o.material) < 0) P.mats.push(o.material); });
      return P;
    }
    // モデルを 大きさ height に そろえて 足もとを 0 に。目を まわした時の わも 顔の前に
    function fitModel(T, P, D) {
      const sc = D.anims ? cloneSkinned(D.proto) : D.proto.clone(true), holder = new T.Group(); holder.add(sc);
      sc.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = Array.isArray(o.material) ? o.material.map(x => x.clone()) : o.material.clone();
        [].concat(o.material).forEach(x => { if (x.emissive && (x.emissive.r + x.emissive.g + x.emissive.b) > .01) x.userData = Object.assign({}, x.userData, {glow: true}); }); } });   // 目などの 光る ところは 当たった時の 光で けさない
      if (D.anims && D.anims.length) {   // モデルの うごき(Idle / Walk / Run)
        P.mix = new T.AnimationMixer(sc); P.acts = {};
        [['idle', /idle/i], ['walk', /walk/i], ['run', /run/i]].forEach(([k, re]) => { const c = D.anims.find(a => re.test(a.name)); if (c) P.acts[k] = P.mix.clipAction(c); });
        P.mix.update(Math.random() * 3);
      }
      holder.rotation.y = (D.model.yaw || 0) * Math.PI / 180; holder.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(holder), sz = new T.Vector3(), c = new T.Vector3(); box.getSize(sz); box.getCenter(c);
      const H = D.model.height || 4, k = H / Math.max(sz.y, 1e-6);
      const fit = new T.Group(); fit.add(holder); holder.position.set(-c.x, -box.min.y, -c.z); fit.scale.setScalar(k);
      P.body.add(fit);
      const front = (box.max.z - c.z) * k, er = H * .07;
      P.dizzy = [-1, 1].map(s => { const r = P.add(new T.TorusGeometry(er, er * .25, 6, 14), new T.MeshBasicMaterial({color: '#3a2418'}), s * H * .13, H * .62, front * .92); r.visible = false; r.userData.noLine = true; return r; });
    }
    // ふつうの 子(モデルつき)。モデルが まだ とどいてない時は まるい かりの すがた
    function smallParts(T, D) {
      const P = monParts(T);
      if (D.proto) fitModel(T, P, D);
      else { const h = D.model.height || 1; P.add(new T.SphereGeometry(h * .45, 16, 12), P.std(D.color || '#c9a77e'), 0, h * .45, 0); }
      P.stars = new T.Group(); P.stars.position.y = (D.model.height || 1) * 1.1; P.body.add(P.stars); P.stars.visible = false;
      for (let i = 0; i < 5; i++) P.add(new T.OctahedronGeometry(.08, 0), new T.MeshBasicMaterial({color: '#ffd84d'}), Math.cos(i * 1.26) * .4, 0, Math.sin(i * 1.26) * .4, P.stars);
      P.body.traverse(o => { if (o.isMesh && o.material.emissive && !o.material.userData.glow && P.mats.indexOf(o.material) < 0) P.mats.push(o.material); });
      return P;
    }
    // BossKit の モデル(じぶんで うごく。ほねは シェーダーの 中なので ふちの線は つけない)
    function kitOk(D) { return !!(D.kit && g.BossKit && g.BossKit[D.kit]); }
    function kitModel(T, P, D) {
      // このドラゴンの シェーダーは 色を そのまま 出すので、作る時だけ 前の 色の きまりに する
      const CM = T.ColorManagement, oldCM = CM ? CM.legacyMode : undefined; let o;
      try { if (CM) CM.legacyMode = true; o = g.BossKit[D.kit].createGameObject(); } finally { if (CM) CM.legacyMode = oldCM; }
      if (lite && o.setQuality) o.setQuality('low');
      const b = o.modelBounds, H = D.height || 5, k = H / Math.max(b.max.y - b.min.y, 1e-6);
      const fit = new T.Group(); fit.add(o.group); fit.scale.setScalar(k); fit.position.y = -b.min.y * k; P.body.add(fit);
      o.group.traverse(x => { x.userData.noLine = true; if (x.isMesh) { x.frustumCulled = false; [].concat(x.material).forEach(mt => { if (mt && mt.isShaderMaterial) mt.extensions = Object.assign({}, mt.extensions, {derivatives: true}); }); } });   // WebGL1 の タブレットでも うごくように
      P.kit = o; P.kitAnim = '';
      const front = b.max.z * k, er = H * .06;
      P.dizzy = [-1, 1].map(s => { const r = P.add(new T.TorusGeometry(er, er * .25, 6, 14), new T.MeshBasicMaterial({color: '#3a2418'}), s * H * .12, H * .78, front * .8); r.visible = false; r.userData.noLine = true; return r; });
    }
    // ほねの ある モデルを ほねごと コピー(ふつうの clone だと ほねが もとの まま で うごかない)
    function cloneSkinned(src) {
      const out = src.clone(true), map = new Map(), sk = [];
      (function walk(a, b) { map.set(a, b); if (a.isSkinnedMesh) sk.push([a, b]); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); })(src, out);
      sk.forEach(([a, b]) => { b.skeleton = a.skeleton.clone(); b.bindMatrix.copy(a.bindMatrix); b.skeleton.bones = a.skeleton.bones.map(x => map.get(x)); b.bind(b.skeleton, b.bindMatrix); });
      return out;
    }
    // ためし用の かりの すがた(こけの いわ)。モデルが とどいたら つかわない
    function standIn(T, P) {
      const rock = P.std('#a8a296', .95), moss = P.std('#7cb35a', .9), dark = P.std('#3a2a20', .6);
      P.add(new T.DodecahedronGeometry(2.2, 1), rock, 0, 1.7, 0).scale.set(1.25, .8, 1.35);
      P.add(new T.SphereGeometry(2.25, 18, 10, 0, 6.29, 0, 1.25), moss, 0, 1.9, 0).scale.set(1.25, .62, 1.35);
      P.legs = [[-1.6, 1.4], [1.6, 1.4], [-1.6, -1.4], [1.6, -1.4]].map(([x, z]) => P.add(new T.CylinderGeometry(.55, .65, 1, 9), rock, x, .5, z));
      const face = new T.Group(); face.position.set(0, 1.6, 2.6); P.body.add(face);
      P.add(new T.SphereGeometry(.9, 14, 10), rock, 0, 0, -.3, face).scale.set(1, .8, .8);
      P.eyes = [-1, 1].map(s => P.add(new T.SphereGeometry(.16, 10, 8), dark, s * .38, .15, .35, face));
    }
    // モデルを よむ(大ボスも ふつうの子も。ない時は かりの すがたの まま)
    function loadModel(k) {
      if(g.Woodland)return;
      const D = MONS[k], spec = D.model;
      if (D.proto !== undefined) return; D.proto = null;
      if (!spec || typeof fetch !== 'function' || !T.GLTFLoader) return;
      const base = spec.src.replace(/[^/]*$/, '');
      fetch(spec.src).then(r => { if (r.ok === false) throw new Error('no model'); return /\.json$/i.test(spec.src) ? r.json().then(m => g.DinoModel.toGLB(m)) : r.arrayBuffer(); })
        .then(buf => new Promise((ok, ng) => new T.GLTFLoader().parse(buf, base, ok, ng)))
        .then(gl => { D.proto = gl.scene || gl.scenes[0]; if (spec.anim) D.anims = gl.animations || []; mons.forEach(m => { if (m.kind === k && m.stand && alive(m) && !m.aggro) { const x = m.pos.x, z = m.pos.z; spawnMon(m); m.pos.set(x, 0, z); m.parts.root.position.set(x, 0, z); } }); openArenas(); })
        .catch(() => { D.proto = null; });
    }
    // はじめに よむのは おうちに いる おともの子の ぶんだけ。森の あいては ちかづいてから よむ(はじめが かるくなる)
    function loadBeastNear(x,z) {
      const ids=[];
      for(const m of mons)if(m.def.beast&&Math.hypot(x-m.hx,z-m.hz)<22)ids.push(m.def.beastId);
      if(ids.length)g.ForestBeasts?.load(T,ids);
    }
    let nearT = 0;
    function loadNear(px, pz, rad) {
      if(g.Woodland)return;
      mons.forEach(m => { if (MONS[m.kind] && MONS[m.kind].model && MONS[m.kind].proto === undefined && m.pos && Math.hypot(m.pos.x - px, m.pos.z - pz) < rad) loadModel(m.kind); });
      ARENAS.forEach(a => { const D = MONS[a.arena]; if (D && D.model && D.proto === undefined && Math.hypot(a.x - px, a.z - pz) < rad + a.r) loadModel(a.arena); });
    }
    // ひろばが ひらくか: まえの ボスに かった + モデルが ある(ためし版は かりの すがたでも よい)
    function openArenas() {
      const ad = advData();
      ARENAS.forEach(a => {
        const D = MONS[a.arena];
        a.closed = !((ad.wins[D.after] || 0) > 0 && (D.beast || g.Woodland || D.proto || kitOk(D) || C.trial));
        const r = world.roots[a.id]; if (!r) return;
        if (!A.active) { r.visible = a.closed; r.scale.y = 1; }   // ぼうけんの はじめ
        else if (a.closed) { r.visible = true; r.scale.y = 1; }   // ぼうけん中に ひらいた時は update で ちぢんで きえる
      });
    }
    const adds = (m) => mons.filter(q => q.owner === m && alive(q)).length;
    function makeMons() {
      while (monLayer.children.length) monLayer.remove(monLayer.children[0]);
      mons = SPAWNS.map(([kind, areaId, x, z], i) => newMon(kind, AREAS.find(a => a.id === areaId), x, z, i));
    }
    function newMon(kind, home, x, z, i) {
      const D = MONS[kind], sh = new T.Mesh(new T.PlaneGeometry(2.98,2.98), new T.MeshBasicMaterial({map: Look.glowTex(T),color: 0x271622, transparent: true, opacity: .57, depthWrite: false}));
      sh.rotation.x = -Math.PI / 2; monLayer.add(sh);
      const mk = () => { const o = new T.Mesh(new T.RingGeometry(.12, 1, 32), warnMat()); o.rotation.x = -Math.PI / 2; o.visible = false; monLayer.add(o); return o; };
      const lane = new T.Mesh(new T.PlaneGeometry(1, 1), warnMat()); lane.rotation.x = -Math.PI / 2; const laneG = new T.Group(); laneG.add(lane); laneG.visible = false; monLayer.add(laneG);
      const m = {i, kind, def: D, home: home || AREAS[1], hx: x, hz: z, shadow: sh, ring: mk(), small: D.moves.includes('throw') ? [mk(), mk(), mk()] : D.quakeN ? Array.from({length: D.quakeN[1]}, mk) : [], lane, laneG, respawnAt: 0};
      spawnMon(m); m.parts.root.position.set(x, 0, z);
      return m;
    }
    // ---- ためし版の しらべる道具 ----
    A.dbg = {
      get: () => Object.assign({}, dbg, {god: !!(P && P.god), gate: gateOpen(), lite, sky: A.sky()}),
      spawn(kind, opt) {   // 自分の まえに よぶ(帰ると いなくなる)。opt.strong で つよい すがた
        if (!A.active || !MONS[kind]) return;
        const p = me.root.position, y = me.root.rotation.y, x = p.x + Math.sin(y) * 4, z = p.z + Math.cos(y) * 4;
        const m = newMon(kind, areaAt(x, z), x, z, mons.length); m.temp = true; if (opt && opt.strong && m.def.boss) { m.strong = true; m.hp = m.max = m.max * 1.5; } m.hx = x; m.hz = z; keepIn(m.pos, m.def.r, true); m.hx = m.pos.x; m.hz = m.pos.z; mons.push(m); if(m.def.beastId)g.ForestBeasts?.load(T,[m.def.beastId]); wake(m);
      },
      clear() { mons.forEach(m => { if (alive(m)) { m.gone = true; m.parts.root.visible = false; m.shadow.visible = false; m.aggro = false; m.respawnAt = m.temp ? Infinity : Date.now() + 1000 * m.def.respawn[0]; setM(m, 'wander'); } }); A.target = null; },
      revive() { mons.forEach(m => { if (m.gone && !m.temp) spawnMon(m); }); },
      god(v) { if (P) P.god = v == null ? !P.god : !!v; },
      gate(v) { const ad = advData(); const open = v == null ? !gateOpen() : !!v; if (open) ad.wins.mokodon = Math.max(1, ad.wins.mokodon || 0); else ad.wins.mokodon = 0; world.gate.visible = !open; world.gate.scale.y = 1; },
      set(k, v) { if (k in dbg) { dbg[k] = +v; store.setItem(dbgKey, JSON.stringify(dbg)); } },
      reset() { dbg = {pow: 1, dist: 0, hour: -1, weather: -1, join: 0}; store.setItem(dbgKey, JSON.stringify(dbg)); if (A.active) applySky(); },
      time() { dbg.hour = dbg.hour >= 3 ? -1 : dbg.hour + 1; store.setItem(dbgKey, JSON.stringify(dbg)); if (A.active) applySky(); },   // じかん: いま → あさ → ひる → ゆうがた → よる
      weather() { dbg.weather = dbg.weather >= WEATHER.length - 1 ? -1 : dbg.weather + 1; store.setItem(dbgKey, JSON.stringify(dbg)); if (A.active) { weather = dbg.weather >= 0 ? WEATHER[dbg.weather] : WEATHER[0]; applySky(); } },
      rare() { const m = mons.find(q => q.def.rare); if (!m || !A.active) return; m.away = false; if (m.gone) spawnMon(m); m.parts.root.visible = true; m.shadow.visible = true; const p = me.root.position; m.hx = p.x + 5; m.hz = p.z; m.pos.set(m.hx, 0, m.hz); keepIn(m.pos, m.def.r, true); m.hx = m.pos.x; m.hz = m.pos.z; },
      otomo() {   // まだ なかまでない おともを 自分の まえに よぶ + 好きな食べものを 1つ もらう
        if (!A.active || !OT) return; const p = me.root.position, y = me.root.rotation.y, s = X.s();
        wild.filter(w => !w.gone).forEach((w, i) => { const x = p.x + Math.sin(y) * 3 + (i ? 1.6 : -1.6), z = p.z + Math.cos(y) * 3; tmp.set(x, 0, z); keepIn(tmp, .4, true); w.B.root.position.set(tmp.x, 0, tmp.z); w.cd = 0; s.bag[OT.DEFS[w.k].likes] = (s.bag[OT.DEFS[w.k].likes] || 0) + 1; });
      },
      big() {   // 大ボスの ひろばを ひらいて、入り口へ いく
        if (!A.active || !ARENAS.length) return; const ad = advData(), a = ARENAS[0], D = MONS[a.arena];
        ad.wins.mokodon = Math.max(1, ad.wins.mokodon || 0); ad.wins[D.after] = Math.max(1, ad.wins[D.after] || 0);
        world.gate.visible = false; openArenas(); const r = world.roots[a.id]; if (r) r.visible = false;
        me.root.position.set(a.x, 0, a.z + a.r - 1.5); me.root.rotation.y = Math.PI; A.yaw = 0;
      },
      label() { return {time: dbg.hour < 0 ? 'いま' : ['あさ', 'ひる', 'ゆうがた', 'よる'][dbg.hour], weather: dbg.weather < 0 ? 'おまかせ' : WEATHER[dbg.weather].name}; }
    };
    const alive = (m) => m && (!m.def.beast||g.ForestBeasts?.ready(m.def.beastId||m.kind)) && !m.gone && !m.away && m.st !== 'down' && m.st !== 'friend';
    A.unlocked = () => true;

    // ---- おとも(森で 好きな食べものを あげると なかよくなる子 / なかまの子が ついてくる) ----
    const OT = g.Otomo;
    let wild = [], bud = null, feedWild=null;
    function clearWild(){
      for(const w of wild){monLayer.remove(w.B.root);w.B.release();}
      wild=[];feedWild=null;
    }
    function makeWild() {
      clearWild();
      if (!OT) return;
      const od=OT.data(X.s());
      const used=world.spots.map(sp=>[sp.x,sp.z]);
      for(const m of mons)if(!m.away)used.push([m.hx,m.hz]);
      for(const [k,D] of Object.entries(OT.DEFS)){
        const count=od.fr[k]||0;
        if(count>=OT.NEED)continue;
        // The heart-marked young are peaceful; adult combatants retain their own
        // encounter and win records. The first friend is always at the trailhead.
        const area=AREAS.find(a=>a.id===D.areas[0]);
        const [x,z]=k==='usagi'?[world.start.x-1.16,world.start.z-2.04]:spotIn(area,1.7,used);
        used.push([x,z]);
        const B=OT.make(T,k,false,{wild:true,count});
        B.root.scale.setScalar(.94);B.root.position.set(x,0,z);
        B.root.rotation.y=Math.atan2(world.start.x-x,world.start.z-z);B.root.visible=false;
        monLayer.add(B.root);wild.push({k,B,cd:0,gone:false});
      }
    }
    function startBuddy(welcome=false) {
      bud = null; if (!OT || !X.buddy) return;
      const od = OT.data(X.s()); if (!od.with) return;
      const B = X.buddy(od.with); if (!B) return;
      const p = me.root.position; B.root.position.set(p.x + 1, 0, p.z + 1.2); B.root.visible = true;
      bud = {B, kind: od.with, helpT: 4, welcome:welcome?1.22:0}; cheerT = 0;
      if(welcome){
        const c=Math.cos(A.yaw),s=Math.sin(A.yaw);
        B.root.position.set(p.x-.84*c-.43*s,0,p.z+.84*s-.43*c);
        B.root.rotation.y=A.yaw+.23;B.hop();
      }
    }
    function wildStep(dt,t,p){
      feedWild=null;let best=3.05;
      for(const w of wild){
        if(w.gone)continue;
        const r=w.B.root,dx=p.x-r.position.x,dz=p.z-r.position.z,d=Math.hypot(dx,dz);
        r.visible=d<14;if(!r.visible)continue;
        w.B.update(dt,t,false);w.cd-=dt;
        if(d<9&&!w.met){w.met=true;meet('otomo:'+w.k);}
        if(d<7){let dy=Math.atan2(dx,dz)-r.rotation.y;r.rotation.y+=Math.atan2(Math.sin(dy),Math.cos(dy))*Math.min(1,dt*4);}
        if(d<best&&!ending&&downT<=0){feedWild=w;best=d;}
      }
    }
    // すきな食べ物は自動で消費しない。1回のタップで1つ渡す。
    function feedSmall(w){
      if(w.cd>0||w.gone||A.paused||!A.active||ending||P.hp<=0)return;
      const s=X.s(),D=OT.DEFS[w.k],od=OT.data(s);
      if((od.fr[w.k]||0)>=OT.NEED)return;
      if(!Care.use(s,D.likes)){
        const missing=X.itemName(D.likes);
        const nearBush=w.k==='usagi'&&world.spots.some(sp=>sp.area==='camp'&&sp.k==='berry'&&sp.glow.visible);
        X.say(nearBush?'みちの あかい きのみに ちかづこう':D.name+'は '+missing+'が すきだよ',2.7);
        return;
      }
      trip.used[D.likes]=(trip.used[D.likes]||0)+1;
      const n=od.fr[w.k]=(od.fr[w.k]||0)+1;
      w.B.progress(n);w.B.hop();w.cd=.46;X.hearts(2);Sound.happy();
      if(n>=OT.NEED){
        w.gone=true;if(od.with)effects.hop(w.B.root);else monLayer.remove(w.B.root);trip.otomo=w.k;feedWild=null;feedUi(null);
        if(!od.with){od.with=w.k;startBuddy(true);}
        effects.pop((od.with===w.k&&bud?bud.B.root:w.B.root).position,'friend',lite);
        memory('friend',D.name+'と ともだちに なったよ');
        X.say(od.with===w.k?'いっしょに いこう！':'おうちで あそぼうね！',1.8);
        X.banner(D.name+'が なかまに なった！',2.45);
      }else X.say('なかよし '+n+'/'+OT.NEED,1.25);
      X.save();
    }
    function fieldHelp(dt,p,b){
      const d=OT.DEFS[b.kind],s=X.s(),r=b.B.root;
      b.timer=(b.timer||0)+dt;
      if(b.kind==='ookami'){
        if(!b.warned&&mons.some(m=>alive(m)&&!m.aggro&&m.pos.distanceTo(p)<m.def.aggro+2.6)){
          b.warned=8; b.B.hop();X.plus('くんくん… ちかくに いるよ！');Sound.pop();
        }
        if(b.warned)b.warned=Math.max(0,b.warned-dt);
      }
      if(b.kind==='kinoko'&&P.hp>0&&P.hp<=Math.ceil(P.max/2)&&!trip.cured){
        P.hp++;trip.cured=true;b.B.hop();X.hearts(2);X.plus('はねの おくすり ♥ +1');ui(true);
      }
      if(!trip.found&&b.timer>=5){
        const want={usagi:'flower',risu:'berry',drop:'stone',mokodon:'donguri'}[b.kind];
        const sp=want&&world.spots.find(q=>q.k===want&&q.glow.visible&&Math.hypot(q.x-p.x,q.z-p.z)<7);
        if(want&&(sp||b.timer>17)){
          const k=b.kind==='usagi'&&Math.random()<.23?'petal':want;
          trip.found=true;Care.take(s,k);trip.items[k]=(trip.items[k]||0)+1;
          b.B.hop();X.plus(d.name+'が '+X.itemName(k)+'を みっけ！');Sound.pick();X.save();
          if(sp)X.sparks(7,new T.Vector3(sp.x,1,sp.z));
        }
      }
      if(b.timer>21&&!trip.gift&&Journal.love(s,b.kind)>=3){
        trip.gift=true;
        const k=Journal.love(s,b.kind)>=5?'goldleaf':'fluff';
        Care.take(s,k);trip.items[k]=(trip.items[k]||0)+1;
        b.B.hop();memory('gift',d.name+'から '+X.itemName(k)+'を もらったよ');
        X.plus('おみやげだよ！ '+X.itemName(k)+' +1');X.hearts(2);X.save();
      }
    }
    function buddyStep(dt, t, p) {
      if (!bud) return;
      const B = bud.B, r = B.root, yaw = me.root.rotation.y;
      const want = tmp.set(p.x - Math.sin(yaw) * 1.3 + Math.cos(yaw) * .9, 0, p.z - Math.cos(yaw) * 1.3 - Math.sin(yaw) * .9);
      if(bud.welcome>0){
        bud.welcome-=dt;
        const c=Math.cos(A.yaw),s=Math.sin(A.yaw);
        want.set(p.x-.84*c-.43*s,0,p.z+.84*s-.43*c);
      }
      const dv = tmp2.copy(want).sub(r.position).setY(0), dd = dv.length(), moving = dd > .35;
      if (dd > 12) r.position.copy(want);
      else if (moving) { r.position.addScaledVector(dv.normalize(), Math.min(dd, (2.6 + dd * 1.8) * dt)); const fy = Math.atan2(dv.x, dv.z); let dy = fy - r.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.rotation.y += dy * Math.min(1, dt * 8); }
      if(bud.welcome>0)r.rotation.y=A.yaw+.23;
      keepIn(r.position, .30, true); r.position.y=bridgeFoot(r.position.x,r.position.z);
      B.update(dt, t, moving);
      const D = OT.DEFS[bud.kind];
      if(P.hp>0&&!ending)fieldHelp(dt,p,bud);
      if (D.help === 'heal') {   // けがを している時だけ じかんが すすむ
        if (P.hp > 0 && P.hp < P.max) { bud.helpT -= dt; if (bud.helpT <= 0) { bud.helpT = 14; P.hp++; B.hop(); X.hearts(2); Sound.pop(); X.plus('ふわふわ〜 ハート +1', tmp2.set(r.position.x, 1.1, r.position.z).clone()); ui(true); } }
      } else if (D.help === 'slow') {   // クチキバネ: ねばねばの こな
        bud.helpT -= dt;
        const tg = alive(A.target) && A.target.aggro ? A.target : null;
        if (bud.helpT <= 0 && tg && r.position.distanceTo(tg.pos) < 8) {
          bud.helpT = 9; B.hop(); tg.slowT = 4; X.sparks(6, tmp2.set(tg.pos.x, tg.def.cy + .4, tg.pos.z).clone()); Sound.tone(300, .25, 'triangle', .08, 200);
          X.plus('ねばねばの こな〜', tmp2.set(r.position.x, 1, r.position.z).clone());
        }
      } else if (D.help === 'cheer') {   // ホロロク: おうえんで こうげきが つよく なる
        bud.helpT -= dt; cheerT = Math.max(0, cheerT - dt);
        const tg = alive(A.target) && A.target.aggro ? A.target : null;
        if (bud.helpT <= 0 && tg && r.position.distanceTo(tg.pos) < 10) {
          bud.helpT = 12; cheerT = 5; B.hop(); X.hearts(2); Sound.tone(700, .2, 'triangle', .08, 1000);
          X.plus('がんばれ〜！ こうげき アップ', tmp2.set(r.position.x, 1, r.position.z).clone());
        }
      } else if (D.help === 'shot' || D.help === 'acorn' || D.help === 'bump') {
        bud.helpT -= dt;
        const tg = alive(A.target) && A.target.aggro ? A.target : null;
        if (bud.helpT <= 0 && tg && r.position.distanceTo(tg.pos) < 9) {
          const bump = D.help === 'bump';   // マルノコガイ: からの たまで ドーン(おそいけど つよい)
          bud.helpT = bump ? 8 : 3.2; B.hop(); Sound.tone(bump ? 300 : 900, .12, 'sine', .08, bump ? 500 : 1400);
          const bc = D.help === 'acorn' ? '#a8693a' : bump ? '#f6dcb6' : '#7fd3f7';   // どんぐり / からの たま / 水の たま
          const m = new T.Mesh(new T.SphereGeometry(bump ? .24 : D.help === 'acorn' ? .13 : .14, 12, 8), new T.MeshStandardMaterial({color: bc, emissive: bc, emissiveIntensity: D.help === 'shot' ? .6 : .25, roughness: .3}));
          m.position.set(r.position.x, .7, r.position.z); scene.add(m);
          const v = tmp.set(tg.pos.x, tg.y + tg.def.cy, tg.pos.z).sub(m.position).normalize().multiplyScalar(bump ? 9 : 11).clone();
          bolts.push({m, v, life: 1.4, r: bump ? .24 : .14, dmg: (bump ? 16 : 6) * power(), tg});
          if (bump) X.plus('ドーン！', tmp2.set(r.position.x, 1.3, r.position.z).clone());
        }
      }
    }
    A.otomo = () => ({wild: wild.map(w => ({k:w.k,gone:w.gone,glb:!w.B.placeholder,pos:[+w.B.root.position.x.toFixed(1),+w.B.root.position.z.toFixed(1)]})),with:bud&&bud.kind,glb:!!bud&&!bud.B.placeholder});

    // ---- 行くたびに かわるもの ----
    let rng = Math.random;
    function seeded(n) { let x = (n >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
    const pick = (L) => L[Math.floor(rng() * L.length)];
    function spotIn(a, pad, avoid) {   // 場所の中の あいている所
      for (let k = 0; k < 20; k++) {
        const r = Math.sqrt(rng()) * (a.r - pad), an = rng() * 6.283, x = a.x + Math.cos(an) * r, z = a.z + Math.sin(an) * r;
        // 出発時にはカメラから見える道の中央をあける。
        if(a.id==='camp' && Math.abs(x)<2.9 && z>21 && z<34.5)continue;
        if(a.id==='field' && Math.abs(x)<3.3 && z>14)continue;
        if (inside(x, z, .6).out > 0 || world.rocks.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 1)) continue;
        if (Math.hypot(x - world.fire.position.x, z - world.fire.position.z) < 2.4 || Math.hypot(x - world.tent.x, z - world.tent.z - 1.5) < 3) continue;
        if (Math.hypot(x - SPRING.x, z - SPRING.z) < 2.6 || avoid.some(q => Math.hypot(x - q[0], z - q[1]) < 2)) continue;
        return [x, z];
      }
      return [a.x + (rng() - .5) * a.r, a.z + (rng() - .5) * a.r];
    }
    function shuffleTrip() {
      const ad = advData(), now = Date.now();
      rng = seeded(now ^ 0x5bd1e995);
      // 小さな広場は全部ひらく。宝箱があるのは二つまで。
      const open = SIDES.slice().sort(() => rng() - .5).slice(0, 2).map(a => a.id);
      SIDES.forEach(a => { a.closed = false; });
      Object.values(world.nooks).forEach(n => {
        n.bush.visible = !!n.a.closed; n.bush.scale.setScalar(1);
        n.chest.visible = open.includes(n.a.id);
        n.ready = n.chest.visible && (ad.chests[n.a.id] || 0) <= now; n.opening = n.ready ? 0 : -1;
        n.lid.rotation.x = n.ready ? 0 : -1.9; if (n.shine) n.shine.visible = n.ready;
      });
      // さがしもの
      const used = [];
      world.spots.forEach(sp => { if (sp.fixed) return; const [x, z] = spotIn(AREAS.find(a => a.id === sp.area), 1.4, used); used.push([x, z]); sp.x = x; sp.z = z; sp.o.position.set(x, 0, z); });
      // ちびもこ と めずらしい子
      mons.forEach(m => {
        if (m.temp) return;
        
        if (m.def.rare) {
          m.away = rng() > (fast() ? .55 : .3);
          const id = R.entries[m.kind]?.positions[0][0]||'windmeadow', a = AREAS.find(q => q.id === id); const [x, z] = spotIn(a, 2, used); m.home = a; m.hx = x; m.hz = z;
          m.parts.root.visible = !m.away && !m.gone; m.shadow.visible = m.parts.root.visible; m.seen = false;
        }
      });
      // てんき
      let wsum = 0; WEATHER.forEach(w => { wsum += w.w; }); let r = rng() * wsum; weather = WEATHER[0];
      for (const w of WEATHER) { r -= w.w; if (r <= 0) { weather = w; break; } }
      if (C.trial && dbg.weather >= 0) weather = WEATHER[dbg.weather];
    }
    // ---- 空と光(朝・昼・夕方・夜 + てんき) ----
    let weather = WEATHER[0], sky = null, prevLook = null, lineUndo = null,baseFogNear=9;
    const hourNow = () => (C.trial && dbg.hour >= 0 ? [7, 12, 17, 21][dbg.hour] : new Date().getHours());
    function applySky() {
      if (!Look) { scene.background = new T.Color('#cfe8d0'); scene.fog = new T.Fog(0xcfe8d0, 22, 52); return; }
      const S = Look.SKY[Look.phase(hunt?12:hourNow())], grey = new T.Color('#9aa3ab'), white = new T.Color('#e9eef0');
      const bg = new T.Color(S.bg), fc = new T.Color(S.fog); let near = S.near, far = S.far, hi = S.hi, si = S.si;
      if (weather.id === 'cloud') { bg.lerp(grey, .3); fc.lerp(grey, .25); near *= .8; far *= .85; hi *= .88; si *= .55; }
      if (weather.id === 'rain') { bg.lerp(grey, .45); fc.lerp(grey, .4); near *= .55; far *= .7; hi *= .8; si *= .35; }
      if (weather.id === 'mist') { fc.lerp(white, S.night > .5 ? .15 : .45); bg.copy(fc); near = 3; far = S.night > .5 ? 20 : 26; si *= .6; }
      if (world.book) {
        const mist = new T.Color(S.night > .5 ? '#263e61' : S.night > .1 ? '#db987c' : S.name === 'あさ' ? '#add4bd' : '#80c9c4');
        fc.lerp(mist,weather.id === 'mist' ? .42 : .94);
        bg.lerp(mist,.62);
        near = weather.id === 'mist' ? 3 : 6;
        far = Math.min(far, weather.id === 'rain' ? 28 : weather.id === 'mist' ? 20 : lite ? 30 : 35);
      }
      if (lite) far = Math.min(far, 44);
      if(hunt){near=15;far=34;}else{near=Math.max(near,weather.id==='mist'?6:9);far=Math.max(far,weather.id==='mist'?24:34);hi*=S.night>.35?1.29:1.06;}
      // 空は 上から 下への グラデーション(てんきの くもりは 上の 色にも まぜる)
      const top = new T.Color(S.top || S.bg); if (weather.id === 'cloud') top.lerp(grey, .35); if (weather.id === 'rain') top.lerp(grey, .55); if (weather.id === 'mist') top.copy(fc);
      if (Look.setSky) Look.setSky(T, top, bg, fc);
      const fo = Look.outCol ? Look.outCol(T, fc) : fc; scene.background = fo; scene.fog = new T.Fog(fo, near, far);baseFogNear=near;
      // ACES で 明るく なるぶん 弱める(ADV_K)。太陽の 向きは main が ぜんぶの 場面で そろえる
      const K = Look.ADV_K || 1;
      if (X.hemi) { X.hemi.color.set(S.hs); X.hemi.groundColor.set(S.hg); X.hemi.intensity = hi * K; }
      if (X.sun) { X.sun.color.set(S.sc); X.sun.intensity = si * K; }
      // Keep the mossy backdrop cool at night, while lifting the character silhouettes.
      if(!hunt&&!$('advUI').classList.contains('hunt-active')&&X.hemi&&X.sun){
        const moon=S.night||0, foggy=weather.id==='rain'||weather.id==='mist';
        X.hemi.intensity=(hi+.13+moon*.55+(foggy?.14:0))*K;
        X.hemi.color.lerp(new T.Color('#fff5d9'),moon*.36);
        X.hemi.groundColor.lerp(new T.Color('#9fa187'),moon*.32);
        X.sun.intensity=(si+.06+moon*.35+(foggy?.13:0))*K;
      }
      if (world.book) {
        world.book.light(scene.fog, S, weather.id);
        // 遠い立体物が白抜きのシルエットになるのを防ぐ
        scene.fog.color.copy(fc);
        scene.fog.far=far*1.24;
      }
      sky = S;
      const n = S.night, w = world;
      if (w.fireLight) w.fireLight.intensity = n * 2.2 + (weather.id === 'rain' ? .4 : 0);
      if (w.fireGlow) w.fireGlow.material.opacity = .35 + .4 * n;
      w.lanterns.forEach(l => { l.lamp.color.set(n > .2 ? '#ffd27a' : '#f3e2b8'); if (l.glow) { l.glow.material.opacity = .08 + .6 * n; l.glow.scale.setScalar(2.2 + 1.6 * n); } });
      if (w.springGlow) w.springGlow.material.opacity = .3 + .45 * n;
      if (w.flies) w.flies.visible = (n > .2 || !!w.book) && weather.id !== 'rain';
      if (w.komorebi) w.komorebi.forEach(k => { k.visible = !w.book && n < .5 && weather.id === 'sun'; });
      if (g.ForestGlue) { const d = new T.Color(1, 1, 1).lerp(new T.Color(.42, .48, .7), n); if (weather.id === 'cloud') d.multiplyScalar(.9); if (weather.id === 'rain') d.multiplyScalar(.8); g.ForestGlue.dim(d); }
      if (weather.id === 'rain') makeRain();
      if (rain) rain.visible = weather.id === 'rain';
    }
    function saveLook() {
      prevLook = {bg: scene.background, fog: scene.fog};
      if (X.hemi) Object.assign(prevLook, {hc: X.hemi.color.clone(), hg: X.hemi.groundColor.clone(), hi: X.hemi.intensity});
      if (X.sun) Object.assign(prevLook, {sc: X.sun.color.clone(), si: X.sun.intensity, sp: X.sun.position.clone()});
    }
    function restoreLook() {
      if (!prevLook) return; const q = prevLook; prevLook = null;
      scene.background = q.bg; scene.fog = q.fog;
      if (X.hemi && q.hc) { X.hemi.color.copy(q.hc); X.hemi.groundColor.copy(q.hg); X.hemi.intensity = q.hi; }
      if (X.sun && q.sc) { X.sun.color.copy(q.sc); X.sun.intensity = q.si; X.sun.position.copy(q.sp); }
      if (rain) rain.visible = false;
    }
    A.sky = () => ({phase: sky ? sky.name : null, weather: weather.name});

    A.enter = function (role) {
      loadBeastNear(0,32);
      linkHearts=perfectT=counterT=hitCd=0;cueM=null;routeMark=null;renderRouteMark();
      roleId = hasRole(role) ? role : 'power'; const ad = advData(); ad.role = roleId;
      ad.seen = ad.seen || {}; ad.chests = ad.chests || {}; ad.seen.camp = 1;
      if (!mons.length) makeMons();
      mons = mons.filter(m => { if (!m.temp) return true; monLayer.remove(m.parts.root); if(m.parts.release)m.parts.release(); [m.shadow, m.ring, m.laneG, ...m.small].forEach(o => monLayer.remove(o)); return false; });
      shuffleTrip(); makeWild(); openArenas();
      { const q = me.root.position; loadNear(q.x, q.z, 40); nearT = 0; }
      const now = Date.now();
      mons.forEach(m => { if ((m.gone || m.st === 'friend') && now >= m.respawnAt) spawnMon(m); if (m.st === 'friend') { m.pos.set(m.hx, 0, m.hz); m.t = 3; } if (m.away) { m.parts.root.visible = false; m.shadow.visible = false; } if (alive(m)) { m.st = 'wander'; m.aggro = false; m.pos.set(m.hx, 0, m.hz); m.hp = m.max; } });
      A.active = true; A.paused = false; ending = false; world.group.visible = true; monLayer.visible = true; W.grp.visible = true;
      world.gate.visible = !gateOpen();
      saveLook(); applySky();
      if (Look && !lite) lineUndo = Look.outline(T, me.root, {thick: .022});
      me.root.position.set(world.start.x, 0, world.start.z); me.root.rotation.y = Math.PI; me.setState('idle');
      const G = gear(), totalHp=5+G.hp+level().hp; P = {hp: totalHp, max: totalHp, spd: G.spd, inv: 0, atk: null, queue: false, dodge: null, dodgeCd: 0, kb: new T.Vector3(), skillCd: 0, god: false, guardT: 0};
      trip = {trailLevel:level().lv,items: {}, wins: [], firstWins: [], newPlaces: [], chests: 0, rare: false, weather: weather.name, met: [], used: {}, omaUsed: false, hunts: [], broke: [], strong: []}; area = null; downT = 0;
      const bk = G.on['ぶき']; W.grp.scale.setScalar((knows('ring') ? 1.25 : 1) * (1 + (bk ? +bk.slice(-1) : 0) * .06));   // いい ぶきほど すこし おおきい
      shield.visible = false; bigRing.visible = false; ringT = -1;
      A.yaw = 0; A.pitch = .132; framing.set(0,0,0); combatLift = 0; camHit = 0; camD = 3.1 + 1.24 * size(); A.lock = true; A.holdAtk = false; A.target = null;
      [drops, bolts, acorns, pops, waves].forEach(L => { L.forEach(d => { if (d.m) scene.remove(d.m); }); L.length = 0; });
      W.grp.position.copy(anchor(tmp)); startBuddy();
      const pages=Journal.state(X.s());pages.trips++;
      grove.reset(pages.trips%3===1||rng()<.12,weather.id==='sun'&&(!pages.pages.stars||rng()<.48));
      feedWild=null;
      X.say(weather.id === 'rain' ? 'あめだ〜 でも いくぞ！' : weather.id === 'mist' ? 'きりで まっしろ…！' : 'いくぞ〜！', 1.8); X.monSay('', 0);
      if(!$('advUI').classList.contains('hunt-active')){
        A.pitch=.25;trail.enter();
      }
      ui(true); mapOpen(false);
    };
    A.exit = function () {
      trail.exit();
      if(hunt){
        const H=hunt;hunt=null; huntDisposeFx(H);
        for(const b of bolts)if(b.huntKind)b.m.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
      }
      A.active = false; A.paused = false; A.holdAtk = false;
      world.group.visible = false; monLayer.visible = false; W.grp.visible = false;
      if(bud&&trip.newPlaces.length+trip.wins.length+Object.keys(trip.items).length>0 && g.Journal) {
        try { g.Journal.bond(X.s(),bud.kind); } catch (e) { console.warn('おともの きろく', e); }
      }
      effects.clear();grove.root.visible=false;clearWild();feedM=null;feedUi(null);
      bud = null;
      if($('forestCue'))$('forestCue').hidden=true;cueM=null;routeMark=null;renderRouteMark();
      A.active = false; A.paused = false; A.holdAtk = false; world.group.visible = false; monLayer.visible = false; W.grp.visible = false;
      swoosh.material.opacity = 0; swG.visible=false; aura.material.opacity = 0; shield.visible = false; bigRing.visible = false; ringT = -1;
      [drops, bolts, acorns, pops, waves].forEach(L => { L.forEach(d => { if (d.m) scene.remove(d.m); if (d.ring) d.ring.visible = false; }); L.length = 0; });
      mons.forEach(m => { m.ring.visible = false; m.laneG.visible = false; m.small.forEach(r => { r.visible = false; }); });
      X.monSay('', 0); me.root.visible = true; stickEnd(); mapOpen(false);
      if (lineUndo) { lineUndo.undo(); lineUndo = null; }
      restoreLook();
    };
    A.state = () => {
      const t = A.target;
      return {trail:trail.status(),pPos: [me.root.position.x, me.root.position.z], yaw: A.yaw, pHp: P.hp, pMax: P.max, level:level(),basePower:power(),counter:counterT, lock: A.lock, role: roleId, style: styleId, skillCd: P.skillCd, guardT: P.guardT, met: trip.met.slice(), used: Object.assign({}, trip.used), omaUsed: trip.omaUsed, waza: WAZA.filter(w => knows(w.id)).map(w => w.id),
        area: area && area.id, routeMark: routeMark?.id || null, gateOpen: gateOpen(), items: trip.items, wins: trip.wins.slice(), newPlaces: trip.newPlaces.slice(), chests: trip.chests, rare: trip.rare,
        bigs: ARENAS.map(a => ({id: a.arena, open: !a.closed, stand: !g.Woodland && !MONS[a.arena].proto && !kitOk(MONS[a.arena])})),
        gear: gear(), hunt: Care.hunt ? Care.hunt(X.s()) : null, strongs: mons.filter(q => q.strong).map(q => q.kind),
        weather: weather.id, phase: sky && sky.name, open: SIDES.filter(a => !a.closed).map(a => a.id), paused: !!A.paused,
        target: t ? {i: t.i, kind: t.kind, pos: [t.pos.x, t.pos.z], hp: t.hp, max: t.max, st: t.st} : null,
        mons: mons.map(m => ({kind: m.kind, st: m.st, strong: !!m.strong, broke: !!m.broke, yaw: +(m.yaw || 0).toFixed(2), hp: Math.round(m.hp), max: Math.round(m.max), gone: m.gone, away: !!m.away, aggro: m.aggro, home: m.home.id, pos: [+m.pos.x.toFixed(1), +m.pos.z.toFixed(1)]})),
        spots: world.spots.map(sp => ({k: sp.k, area: sp.area, x: +sp.x.toFixed(1), z: +sp.z.toFixed(1)})), nooks: Object.values(world.nooks).map(n => ({id: n.a.id, open: !n.a.closed, ready: n.ready, x: n.x, z: n.z}))};
    };
    A._god = (v) => { P.god = v; };
    A._mons = () => mons; A._world = () => world;
    A._goto = (x, z) => { me.root.position.set(x, bridgeFoot(x,z), z); };
    A._hp = (n) => { P.hp = n; ui(true); };
    A._hitAt = (i, dmg, x, z) => hitMonster(mons[i], dmg, new T.Vector3(x, 1, z));
    A._hurt = () => hurtPlayer(me.root.position.clone().add(new T.Vector3(1, 0, 0)), 1);

    function anchor(out) {
      const sz = size(), y = me.root.rotation.y, t = performance.now() / 1000;
      if(hunt)return out.set(me.root.position.x+Math.cos(y)*.52*sz,me.root.position.y+.56*sz+.042*Math.sin(t*3),me.root.position.z-Math.sin(y)*.52*sz);
      return out.set(me.root.position.x + Math.cos(y) * .62 * sz - Math.sin(y) * .1, me.root.position.y + .95 * sz + .08 * Math.sin(t * 2.4), me.root.position.z - Math.sin(y) * .62 * sz - Math.cos(y) * .1);
    }
    function face(yaw, dt, k = 12) { let d = yaw - me.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); me.root.rotation.y += d * Math.min(1, dt * k); }
    // 歩ける所に とどめる。もどしたら true
    function keepIn(p, r, isMon, all) {
      for (const c of world.rocks) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
      if (!gateOpen() && Math.abs(p.x - GATE.x) < GATE.w + 1 && p.z < GATE.z + r + .3 && p.z > GATE.z - 3 && !isMon) p.z = GATE.z + r + .3;
      const b=inside(p.x,p.z,r,all);
      if(b.out>0){p.x=b.x;p.z=b.z;}
      const bank=constrainBridge(p,r);
      return b.out>0||bank;
    }
    const busy = () => !A.active || ending || P.hp <= 0 || !!hunt&&(hunt.phase==='won'||hunt.phase==='lost');
    function nearest(maxD, pred) { let b = null, bd = maxD; for (const m of mons) { if (!alive(m) || (pred && !pred(m))) continue; const d = me.root.position.distanceTo(m.pos) - m.def.r; if (d < bd) { bd = d; b = m; } } return b; }
    function aimAt(maxD) { const m = A.target && alive(A.target) && me.root.position.distanceTo(A.target.pos) < maxD ? A.target : nearest(maxD); if (m) me.root.rotation.y = Math.atan2(m.pos.x - me.root.position.x, m.pos.z - me.root.position.z); return m; }

    A.attack = function () {
      if (busy()||A.paused||trail.casting) return;
      if (P.atk) { if (P.atk.t > P.atk.dur * .45) P.queue = true; return; }
      if (P.dodge) return;
      startAtk(0);
    };
    function startAtk(n, big) {
      if(hunt){
        const kind=hunt.weapon,dur=kind==='thunder'?.62:.32;
        P.atk={n,t:0,dur,hit:false,big:!!big,huntKind:kind};P.queue=false;
        aimAt(13);me.doAct('attack',dur);
        return;
      }
      const dur = big ? .6 : trail.duration(ST.dur[n]);
      P.atk = {n, t: 0, dur, hit: false, big: !!big, starWeapon:trail.weapon}; P.queue = false;
      aimAt(ST.shot ? 14 : 4.5);   // ちかくにいれば自動で向く(小さい子でも当てやすく)
      me.doAct('attack', dur);
      if (ST.shot) Sound.tone((trail.weapon==='thunder'?380:570)+n*90, .14, 'sine', .038, 880 + n * 120); else Sound.noise(.12, .07, 1800 + n * 300);
      if (big) Sound.tone(440, .3, 'triangle', .12, 880);
    }
    let linkHearts=0,perfectT=0,counterT=0,hitCd=0,cueM=null;
    function charge(){
      if(!bud||linkHearts>=3)return;
      linkHearts++;skillUi();
      if(linkHearts===3){X.banner('♥ が そろった！ わざで いっしょに あそぼう',2);Sound.happy()}
    }
    function team(){
      if(!bud||linkHearts<3)return;
      linkHearts=0;hitCd=.4;skillUi();
      const k=bud.kind,p=me.root.position;
      effects.pop(bud.B.root.position,'friend',lite);effects.pop(p,'friend',lite);
      const target=nearest(12,m=>m.aggro&&m.st!=='weary');
      const labels={kinoko:'はねの いやし',usagi:'おはなの いやし',sheep:'わたげバリア',chibimoko:'ゆうきの まもり',ookami:'ひかりの わな',drop:'みずの わっか',risu:'どんぐりシャワー',mokodon:'からアタック'};
      if(k==='kinoko'||k==='usagi'){P.hp=Math.min(P.max,P.hp+2);effects.pop(p,'heal',lite);ui(true)}
      else if(k==='sheep'||k==='chibimoko'||!target)P.guardT+=3;
      else if(k==='ookami'||k==='drop'){
        for(const m of mons)if(alive(m)&&m.aggro&&p.distanceTo(m.pos)<12){m.slowT=5;effects.pop(m.pos,'slow',lite)}
      }else{effects.pop(target.pos,'power',lite);hitMonster(target,k==='risu'?16:21,p)}
      X.banner(OT.DEFS[k].name+'と '+(labels[k]||'れんけい')+'！',2);g.Net?.recordAction?.('combo',k);
    }
    const prompts={kirikabu:['おみずを あげる',1,'heal'],kame:['このみを ひろう',3,'treasure'],suiren:['はっぱに のる',1,'step'],hanabira:['はなびらを はらう',3,'flower'],kumofuwa:['かぜを おくる',2,'mist'],honoo:['もりの みんなを よぶ',1,'friend']};
    function cue(){
      const b=$('forestCue');if(!b)return;
      cueM=ending||P.hp<=0||feedM||feedWild?null:nearest(11,m=>m.aggro&&prompts[m.kind]&&!m.helped&&m.hp<=m.max*.85&&['idle','wander','tired','dizzy','shell','windshell','chase'].includes(m.st));
      b.hidden=!cueM;
      if(cueM){const [label,n]=prompts[cueM.kind],t=label+(n>1?' '+(cueM.taps||0)+'/'+n:'');if(t!==b.textContent)b.textContent=t}
    }
    function helpForest(){
      if(busy()||A.paused||!cueM||!alive(cueM))return;
      const m=cueM,[label,n,fx]=prompts[m.kind];
      m.taps=(m.taps||0)+1;effects.pop(m.pos,fx,lite);Sound.pop();
      if(m.taps>=n){
        m.helped=true;setM(m,'dizzy');say(m,'あれれ…',1.5);m.slowT=3;
        if(m.kind==='suiren'||m.kind==='kumofuwa')P.guardT+=2;
        if(m.kind==='kirikabu')P.hp=Math.min(P.max,P.hp+1);
        if(m.kind==='honoo')P.guardT+=Math.min(5,1+Object.keys(advData().wins).length);
        charge();ui(true);
      }
      cue();
    }
    A.dodge = function () {
      if (busy() || A.paused || P.dodge || P.dodgeCd > 0) return;
      const mv = moveDir();
      const dir = mv.lengthSq() > .01 ? mv.normalize() : new T.Vector3(-Math.sin(me.root.rotation.y), 0, -Math.cos(me.root.rotation.y));
      // No stick input: the dodge button alone should follow the warning.
      // Stick input always wins, and regular adventure keeps its own rule.
      if(hunt&&mv.lengthSq()<=.01&&(hunt.phase.startsWith('wind-')||hunt.phase==='water')){
        const c=Math.cos(hunt.yaw),s=Math.sin(hunt.yaw);
        const x=me.root.position.x-hunt.origin.x,z=me.root.position.z-hunt.origin.z;
        if(hunt.method==='line'){
          const k=x*c-z*s<-.05?-1:1;
          dir.set(k*c,0,-k*s);
        }else if(Math.hypot(x,z)>.05)dir.set(x,0,z).normalize();
      }
      if(trail.active)trail.dodge(dir,mv.lengthSq()>.01);else effects.pop(me.root.position,'step',lite,1,Math.atan2(dir.x,dir.z));
      P.dodge = {t: 0, dur: .38, dir}; P.atk = null; P.queue = false; P.dodgeCd = .55;
      me.root.rotation.y = Math.atan2(dir.x, dir.z); me.doAct('dodge', .38); Sound.whoosh();
    };
    A.skill = function () {
      if(trail.active){trail.fire(1);return;}
      if (busy() || P.skillCd > 0 || P.dodge) return;
      if(hunt){P.skillCd=7;startAtk(0,true);ui();return;}
      const R = ROLES[roleId]; P.skillCd = R.cd;team();
      effects.burst(me.root.position,2.65,R.col,0,.55);
      effects.pop(me.root.position,roleId,lite,.95+.17*size());
      aura.material.color.set(R.col); aura.material.opacity = .9; aura.scale.setScalar(1);
      if (roleId === 'power' && ST.skillShot) {   // まほうの 大きな 光の たま
        me.doAct('attack', .45); aimAt(14); const b = bolt(true); b.dmg = 30 * power();
        X.say('ひかれーっ！', 1.2); Sound.tone(520, .3, 'triangle', .12, 1040);
      } else if (roleId === 'power') { startAtk(2, true); X.say('えーいっ！', 1.2); }
      else if (roleId === 'heal') {
        const before = P.hp; P.hp = Math.min(P.max, P.hp + 2); me.doAct('happy');
        X.say(P.hp > before ? 'げんき もりもり！' : 'げんき いっぱい！', 1.4); X.hearts(4);
        [0, .1, .2].forEach((a, i) => Sound.tone(660 * [1, 1.25, 1.5][i], .25, 'sine', .1, null, a));
      } else if (roleId === 'slow') {
        me.doAct('attack', .4); aimAt(14);
        const b = bolt(true); b.slow = true; b.dmg = 4; b.m.material.color.set('#a77be0'); b.m.material.emissive.set('#a77be0');
        X.say('ねばねば〜！', 1.2); Sound.tone(300, .3, 'triangle', .1, 180);
      } else if (roleId === 'guard') {
        P.guardT = knows('ring') ? 5 : 4; shield.visible = true; me.doAct('happy');
        X.say('まもるぞ！', 1.2); Sound.tone(392, .35, 'triangle', .12, 784);
      }
      if (knows('star')) stars();
      ui();
    };
    // こどもの わざ「きらりスター」: ほしが 3つ ちかくの あいてへ
    function stars() {
      for (let i = 0; i < 3; i++) {
        const b = bolt(false); b.dmg = 7 * power(); b.life = 1.1;
        b.m.scale.setScalar(.6); b.m.material.color.set('#ffe066'); b.m.material.emissive.set('#ffd23d');
        b.v.applyAxisAngle(UP, (i - 1) * .45);
      }
    }
    // おとなの わざ「ひかりの わ」
    function lightRing(p) {
      ringT = 0; bigRing.visible = true; bigRing.position.set(p.x, .08, p.z); Sound.tone(660, .3, 'sine', .1, 1320);
      for (const m of mons) { if (!alive(m) || m.y > .8) continue; if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) - m.def.r < 3.6) hitMonster(m, 12 * power()); }
    }
    // つくった もちもの(おだんご)を たべる
    A.useItem = function () {
      if (busy() || P.dodge || hunt) return;
      const s = X.s(), k = s.bag.dango > 0 && (P.max - P.hp < 4 || !(s.bag.kindango > 0)) ? 'dango' : s.bag.kindango > 0 ? 'kindango' : null;
      if (!k) return;
      if (P.hp >= P.max) { X.say('いまは げんき！', 1.2); return; }
      Care.use(s, k); trip.used[k] = (trip.used[k] || 0) + 1;
      P.hp = k === 'kindango' ? P.max : Math.min(P.max, P.hp + 2);
      me.doAct('happy'); X.hearts(k === 'kindango' ? 6 : 4); X.say(k === 'kindango' ? 'きんの ちから！' : 'もぐもぐ… げんき！', 1.4);
      [0, .1, .2].forEach((a, i) => Sound.tone(523 * [1, 1.25, 1.5][i], .22, 'sine', .1, null, a));
      ui(true);
    };
    A.toggleLock = function () { A.lock = !A.lock; ui(); };
    A.camDrag = function (dx, dy) { A.yaw -= dx * .008; A.pitch = Math.max(.12, Math.min(1.05, A.pitch + dy * .005)); if (A.lock && Math.abs(dx) > 3) { A.lock = false; ui(); } };
    A.leave = function () { if (A.active && !ending) goHomeNow(); };
    function goHomeNow() { ending = true; A.holdAtk = false; X.onExit({huntPractice:!!hunt,trails:trail.notes.slice(),trailLevel:trip.trailLevel,items: trip.items, wins: trip.wins, firstWins: trip.firstWins, newPlaces: trip.newPlaces.map(id => AREAS.find(a => a.id === id).name), chests: trip.chests, rare: trip.rare, otomo: trip.otomo || null, kiraJoin: !!trip.kiraJoin, opened: !!trip.opened, met: trip.met.slice(), used: Object.assign({}, trip.used), hunts: trip.hunts.slice(), broke: trip.broke.slice(), strong: trip.strong.slice(), xp:trip.xp||0, ran: !trail.notes.length && !Object.keys(trip.items).length && !trip.wins.length && !trip.newPlaces.length && !trip.otomo && !trip.xp}); }

    function moveDir() {
      const ix = A.input.x, iy = A.input.y, f = new T.Vector3(-Math.sin(A.yaw), 0, -Math.cos(A.yaw)), r = new T.Vector3(Math.cos(A.yaw), 0, -Math.sin(A.yaw));
      return r.multiplyScalar(ix).add(f.multiplyScalar(-iy));
    }
    function bolt(big) {
      const s2 = big ? ST.size ? ST.size[2] : .34 : ST.size ? ST.size[0] : .2;
      let m;
      if (C.shot === 'fries') {   // ぽち: ポテトを なげる(大きい わざは まるい おいも)
        const mat = new T.MeshStandardMaterial({color: '#ffd23f', emissive: '#ffb81f', emissiveIntensity: .45, roughness: .4});
        if (big) { m = new T.Mesh(new T.SphereGeometry(s2, 14, 10), mat); m.scale.set(1.25, .9, .9); for (let j = 0; j < 3; j++) { const d = new T.Mesh(new T.SphereGeometry(s2 * .12, 6, 4), new T.MeshStandardMaterial({color: '#b5781f'})); d.position.set(Math.cos(j * 2) * s2 * .7, Math.sin(j * 2) * s2 * .6, s2 * .62); m.add(d); } }
        else { m = new T.Mesh(new T.BoxGeometry(s2 * .45, s2 * 1.9, s2 * .45), mat); [-1, 1].forEach(sd => { const f = new T.Mesh(new T.BoxGeometry(s2 * .4, s2 * 1.5, s2 * .4), mat); f.position.set(sd * s2 * .5, -s2 * .15, 0); f.rotation.z = sd * .4; m.add(f); }); }
      } else m = new T.Mesh(new T.IcosahedronGeometry(s2, 1), new T.MeshStandardMaterial({color: C.color || '#7fcfb4', emissive: C.color || '#7fcfb4', emissiveIntensity: .8, roughness: .3}));
      m.position.copy(W.grp.position); scene.add(m);
      const tg = A.target && alive(A.target) && me.root.position.distanceTo(A.target.pos) < 15 ? A.target : nearest(14);
      const dir = tg ? tmp2.set(tg.pos.x, tg.y + tg.def.cy, tg.pos.z).sub(m.position).normalize().clone() : new T.Vector3(Math.sin(me.root.rotation.y), -.04, Math.cos(me.root.rotation.y));
      const b = {m, v: dir.multiplyScalar(ST.speed || 13), life: 1.3, r: s2, dmg: 0, tg}; bolts.push(b); return b;
    }

    function hurtPlayer(from, kb) {
      if(P.dodge&&!P.dodge.perfect&&P.dodge.t<.29&&P.inv<=0&&!ending&&P.hp>0){
        P.dodge.perfect=true;trail.turn();perfectT=.28;counterT=level().counter?2.5:0;charge();
        effects.pop(me.root.position,'guard',lite);X.plus('ぴったり！',me.root.position.clone().setY(1.6));Sound.pick();
        g.Net?.recordAction?.('dodge',1);
      }
      if (P.inv > 0 || P.dodge || ending || P.god || P.hp <= 0) return;
      if (P.guardT > 0) { P.inv = .5; X.plus('カキン！', tmp2.set(me.root.position.x, 1.4, me.root.position.z).clone()); Sound.tone(880, .12, 'square', .06, 1200); return; }
      const sv = X.s();
      if(bud&&bud.kind==='sheep'&&!trip.shielded&&P.hp<=2){
        trip.shielded=true;P.inv=1.65;bud.B.hop();effects.burst(me.root.position,1.6,'#9affef',5,.6);
        X.plus('もこひつじが まもったよ！');Sound.happy();return;
      }
      if (!trip.omaUsed && sv.bag.omamori > 0) {   // おまもり: 1かいの ぼうけんで いちど だけ
        trip.omaUsed = true; Care.use(sv, 'omamori'); trip.used.omamori = 1; P.inv = 1.3;
        X.banner('おまもりが まもってくれた！', 2.4); X.hearts(2); Sound.happy(); ui(true); return;
      }
      P.hp -= 1; P.inv = 1.3; P.atk = null; P.queue = false;
      P.kb.copy(me.root.position).sub(from).setY(0).normalize().multiplyScalar(6 * kb);
      me.doAct('hurt', .6); if (me.boing) me.boing(-5); Sound.no(); X.flash();
      X.say(P.hp > 0 ? ['いたた…', 'わっ！', 'まけないぞ'][P.hp % 3] : 'ふらふら…', 1.4);
      if (P.hp <= 0) { downT = 2; A.holdAtk = false; }
      ui(true);
    }
    function wake(m) { if (!m.aggro && alive(m)) { m.aggro = true; effects.greet(m,lite);
        if(m.def.boss||m.kind==='mokodon'){Sound.noise(.4,.065,185);}
        if (m.st === 'wander') setM(m, 'intro'); } }
    function hitMonster(m, dmg, at, tech) {
      if(!alive(m))return;
      if(hunt){huntHit(m,dmg,hunt.weapon,at);return;}
      dmg=trail.scale(m,dmg,tech);
      wake(m);
      if(hitCd<=0){charge();hitCd=.32}
      if(counterT>0&&level().counter){counterT=0;dmg*=1.55;effects.pop(m.pos,'weak',lite);X.plus('はんげき！',m.pos.clone().setY(m.def.cy+1));}
      dmg *= m.slowT > 0 ? 1.3 : 1;
      if (m.st === 'tired' || m.st === 'dizzy') dmg *= 1.5;
      const hard = m.st === 'shell' || m.st === 'windshell';   // かたくなっている
      if (hard) dmg *= .15;
      // じゃくてん(まえ か うしろ)と、こわせる ところ
      const D = m.def, sd = D.weak || D.part ? sideOf(m, at) : '', weak = !hard && sd === D.weak;
      if (weak) dmg *= 1.5;
      if (D.part && !m.broke && !hard && sd === D.part.side) m.partDmg += dmg;
      m.hp = Math.max(0, m.hp - dmg); m.hitFlash = .16; m.spinEyes=.38; m.sqv -= m.def.boss ? 2.5 : 4; m.flinch += dmg; A.target = m;
      if(!trail.active)effects.burst(m.pos,D.r+.68,hard?'#a0ebff':weak?'#ffb32c':'#fff6aa',lite?0:2,D.cy);
      // 当たった側に光を出す。大きな相手の胴体の奥に隠れないよう、外側に置く。
      const contact=tmp2.copy(at||me.root.position).sub(m.pos).setY(0);
      if(contact.lengthSq()<.001)contact.copy(camera.position).sub(m.pos).setY(0);
      contact.normalize().multiplyScalar(D.r+.09).add(m.pos).setY(m.y+D.cy*.76);
      if(trail.active)trail.impact(m,contact,dmg,tech,weak,hard);
      else {effects.pop(contact,hard?'hard':weak?'weak':'hit',lite,Math.min(1.52,.85+D.r*.39));Sound.kick();}
      X.plus((weak ? 'じゃくてん ' : '') + Math.round(dmg), tmp2.set(m.pos.x, m.y + m.def.cy * 2, m.pos.z));
      if (hard) say(m, 'カチン！', .6);
      else if (weak && !m.weakSaid) { m.weakSaid = true; X.banner('じゃくてんに あたった！ ' + (D.weak === 'back' ? 'うしろ' : 'まえ') + 'が よわいみたい', 2.4); }
      if (D.part && !m.broke && m.hp > 0 && m.partDmg >= m.max * (D.part.k || .15)) breakPart(m);
      if (m.hp <= 0) { setM(m, m.def.big ? 'friend' : 'down'); say(m, 'まいった〜', 2.5); Sound.catch_(); defeated(m); }
      else if (m.def.boss && m.def.angry && !m.rage && m.hp < m.max * .5) { m.rage = true; say(m, m.def.angry, 1.6); X.banner(m.def.name + 'が おこった！ はやく なるよ', 2.4); X.shake(); }
      else if (canJoin(m) && !m.wearyDone && m.hp < m.max * .4) {   // へとへと: すきな たべものを あげる チャンス
        m.wearyDone = true; setM(m, 'weary'); say(m, 'へとへと…', 2);
        if (OT && OT.DEFS[m.def.recruit]) X.banner(m.def.name + 'が へとへと！ ちかくで 「' + X.itemName(OT.DEFS[m.def.recruit].likes) + 'を あげる」を おしてね', 3.4);
        const ad = advData(); if (!ad.tipJoin) { ad.tipJoin = 1; X.banner('へとへとだ… すきな たべものを あげると なかまに なるかも', 3.2); }
      }
      else if (!m.def.shy && !m.tiredDone && m.hp < m.max * .3) { m.tiredDone = true; setM(m, 'tired'); say(m, 'つかれた…', 2); }
      else if (m.flinch >= m.max * .27 && (m.st === 'idle' || m.st === 'chase'&&m.t>.83) && (!trail.active||trail.ward(m))) { m.flinch = 0; setM(m, 'flinch'); }
      ui();
    }
    function say(m, text, dur) { A.speaker = m; X.monSay(text, dur); }
    // ---- てきから なかまに(へとへとの時に すきな たべものを あげる。たまに なかまに なる) ----
    function canJoin(m) {
      const k = m.def.recruit; if (!k || !OT || !OT.DEFS[k]) return false;
      const od = OT.data(X.s()); return (od.fr[k] || 0) < OT.NEED || (m.kira && !od.kira[k]);
    }
    // へとへとの 子の ちかくでは「〇〇を あげる」ボタンが でる(おすと あげる)
    let feedM = null, feedLbl = '';
    function feedUi(m) {
      const b = $('feedBtn'); if (!b) return;
      let lbl = '';
      if (m) { const OD = OT.DEFS[m.def.recruit], n = X.s().bag[OD.likes] || 0; lbl = n > 0 ? X.itemName(OD.likes) + 'を あげる' : X.itemName(OD.likes) + 'が ないよ'; }
      if (lbl === feedLbl && b.hidden === !m) return;
      feedLbl = lbl; b.hidden = !m; b.textContent = lbl; if (b.classList) b.classList.toggle('none', !!m && !(X.s().bag[OT.DEFS[m.def.recruit].likes] > 0));
    }
    function offer(m){
      return m.hp===m.max&&!m.wearyDone&&['wander','intro','idle','chase'].includes(m.st)&&canJoin(m)&&X.s().bag[OT.DEFS[m.def.recruit].likes]>0;
    }
    function recruitStep(dt, p) {
      let near = null, nd = 1e9;
      for (const m of mons) {
        if (!alive(m)||(m.st!=='weary'&&!offer(m))) continue;
        m.fedCd -= dt; if (m.fedCd > 0 || ending || downT > 0) continue;
        const d = Math.hypot(p.x - m.pos.x, p.z - m.pos.z);
        if (d < m.def.r + 4 && d < nd) { near = m; nd = d; }
      }
      feedM=near;
      if(!near&&feedWild){
        const D=OT.DEFS[feedWild.k],n=OT.data(X.s()).fr[feedWild.k]||0;
        const b=$('feedBtn'),has=X.s().bag[D.likes]>0;
        const title=D.name+' '+n+'/'+OT.NEED;
        const action=X.itemName(D.likes)+(has?'を あげる':'が すき！');
        const txt=title+' '+action;
        if(feedLbl!==txt){feedLbl=txt;b.replaceChildren(title,document.createElement('br'),action);}
        b.classList.toggle('none',!has);b.hidden=false;
      }else feedUi(near);
    }
    A.feed = () => {
      if(!feedM&&feedWild){feedSmall(feedWild);return;}
      const m = feedM; if (!m || !alive(m) || m.fedCd > 0||A.paused||busy()) return;
      if(m.st!=='weary'){if(!offer(m))return;m.wearyDone=true;setM(m,'weary')}
      {
        const k = m.def.recruit, OD = OT.DEFS[k], s = X.s(), head = tmp2.set(m.pos.x, m.def.cy * 2 + .4, m.pos.z).clone();
        if (!(s.bag[OD.likes] > 0)) { X.plus(X.itemName(OD.likes) + 'が すきみたい。もりで さがしてみよう', head); m.fedCd = 1.5; return; }
        me.root.rotation.y = Math.atan2(m.pos.x - me.root.position.x, m.pos.z - me.root.position.z);
        s.bag[OD.likes]--; trip.used[OD.likes] = (trip.used[OD.likes] || 0) + 1; m.fedCd = 99; X.hearts(2); Sound.happy(); say(m, 'もぐもぐ…', 1.2);
        const ok = Math.random() < OD.chance * (m.kira ? .6 : 1) + Care.bondLevel(s) * .03 + (dbg.join || 0);
        setTimeout(() => { if (A.active && m.st === 'weary') (ok ? join : refuse)(m); }, 1100);
        feedM = null; feedUi(null);
      }
    };
    function join(m) {
      const k = m.def.recruit, OD = OT.DEFS[k], od = OT.data(X.s()), ad = advData();
      od.fr[k] = OT.NEED; if (m.kira) od.kira[k] = 1; trip.otomo = k; if (m.kira) trip.kiraJoin = true; meet('otomo:' + k); meet(m.kind);
      memory('friend',OD.name+'と ともだちに なったよ');
      ad.joined = ad.joined || {}; ad.joined[k] = (ad.joined[k] || 0) + 1;
      m.gone = true; m.parts.root.visible = false; m.shadow.visible = false; m.aggro = false; setM(m, 'wander');
      m.respawnAt = Date.now() + 1000 * m.def.respawn[fast() ? 0 : 1]; if (A.target === m) A.target = null;
      X.banner((m.kira ? 'キラ' : '') + OD.name + 'が なかまに なった！', 3.2); Sound.catch_(); me.doAct('happy'); X.hearts(2);
      if (!od.with || od.with === k) { od.with = k; startBuddy(true); X.say('いっしょに いこう！', 2); }
      else {
        m.parts.dizzy.forEach(o=>o.visible=false);m.parts.eyes.forEach(o=>o.visible=true);m.parts.stars.visible=false;
        if(m.parts.move){m.parts.move(0,0,false,false,true,0,false);m.parts.eyes.forEach(e=>e.scale.y=1);m.parts.body.position.y=0;m.parts.body.scale.setScalar(1);}
        effects.hop(m.parts.root);X.say('おうちで いっしょに あそぼうね',2.2);
      }
      effects.pop((od.with===k&&bud?bud.B.root:m.parts.root).position,'friend',lite);
      X.save();
    }
    function refuse(m) {
      say(m, 'ぷいっ', 1.4); setM(m, 'down'); m.respawnAt = Date.now() + 1000 * m.def.respawn[0]; if (A.target === m) A.target = null;
      X.say(['また こんど なかよく しようね', 'たべて くれたけど いっちゃった', 'つぎは なかまに なってくれるかな'][Math.floor(Math.random() * 3)], 2.2);
    }
    // あいての むきから みて、どこから あたったか(まえ / うしろ / よこ)
    function sideOf(m, at) {
      const src = at || me.root.position, a = Math.atan2(src.x - m.pos.x, src.z - m.pos.z) - m.yaw, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      return d < 1.15 ? 'front' : d > 2.0 ? 'back' : 'side';
    }
    // こわせる ところが とれた: そざいが おちて、しばらく めを まわす
    function breakPart(m) {
      const s = X.s(), D = m.def; m.broke = true; trip.broke.push(m.kind);
      [[D.mat, 2], ['goldleaf', 1]].forEach(([k, n]) => { for (let i = 0; i < n; i++) { Care.take(s, k); spawnDrop(m, k, i); } trip.items[k] = (trip.items[k] || 0) + n; });
      X.banner(D.name + 'の ' + D.part.name + 'が ぽろっと とれた！', 2.8); X.shake(); Sound.catch_(); X.sparks(12, m.pos.clone().setY(D.cy + .6));
      if (m.st !== 'friend' && m.st !== 'down') { setM(m, 'dizzy'); m.t = -1.2; say(m, 'あわわ…', 1.6); }
    }
    function setM(m, st) { const prior=m.st;m.st = st; m.t = 0; if(trail.active)trail.state(m,st,prior); m.ring.visible = false; m.laneG.visible = false; if (!acorns.some(a => a.owner === m) && !pops.some(q => q.owner === m)) m.small.forEach(r => { r.visible = false; }); }
    function defeated(m) {
      const s = X.s(), give = (k, n) => { for (let i = 0; i < n; i++) { Care.take(s, k); spawnDrop(m, k, i); } trip.items[k] = (trip.items[k] || 0) + n; };
      m.def.drops.forEach(([k, n, p]) => { if (p == null || Math.random() < p + .15 * s.stage) give(k, n); });
      const ad = advData(); ad.wins[m.kind] = (ad.wins[m.kind] || 0) + 1; meet(m.kind,!m.temp&&!m.owner); if(!m.temp&&!m.owner)xp('win',m.kind);
      if(m.def.boss||m.kind==='mokodon')memory('boss',m.def.name+'に かったよ！');
      if (m.kira) give('goldleaf', 2);
      if (m.strong) { ad.strong = ad.strong || {}; ad.strong[m.kind] = (ad.strong[m.kind] || 0) + 1; trip.strong.push(m.kind); if (m.def.mat) give(m.def.mat, 2); give('rainbow', 1); }
      trip.wins.push(m.kind); Care.ev(s, 'win:' + m.kind);
      if (Care.huntCheck) { const H = Care.huntCheck(s); if (H) { trip.hunts.push(H.id); xp('hunt',H.id); setTimeout(() => { X.banner('かりの いらい クリア！ ' + '★'.repeat(H.star) + ' ' + H.text, 3.5); Sound.grow(); }, 1200); } }
      if (ad.wins[m.kind] === 1) trip.firstWins.push(m.kind);
      m.respawnAt = m.temp ? Infinity : Date.now() + 1000 * m.def.respawn[fast() ? 0 : 1];
      if (m.kind !== 'chibimoko') { X.say('やったー！', 2); me.doAct('happy'); Sound.grow(); }
      if (m.kind === 'mokodon' && ad.wins.mokodon === 1) setTimeout(() => { X.banner('おくのもりへの みちが ひらいた！', 3.5); Sound.catch_(); }, 1800);
      if (ARENAS.some(a => MONS[a.arena].after === m.kind && a.closed)) { openArenas(); if (ARENAS.some(a => MONS[a.arena].after === m.kind && !a.closed)) { trip.opened = true; setTimeout(() => { X.banner('だいボスの ひろばへの みちが ひらいた！', 3.5); Sound.catch_(); }, 2600); } }
      trail.defeated(m);
      if (m.def.big) mons.forEach(q => { if (q.owner === m && alive(q)) setM(q, 'down'); });
      if (A.target === m) A.target = null;
    }
    function spawnDrop(m, k, i) {
      const col = {fur: '#e6c9a3', bigberry: '#7b4fd6', horn: '#f3e6cf', goldleaf: '#f2c14e', berry: '#e2465b', donguri: '#a8693a', kasa: '#e8584a', kiwood: '#b88452',
        moss: '#7cb35a', lotus: '#79c98a', petal: '#f6a6c8', cloud: '#f4f7ff', rainbow: '#b9a2ff', mushroom: '#e8584a', flower: '#ff9ec3', fluff: '#fff3d8', stone: '#bfe3ff'}[k] || '#ffffff';
      const o = new T.Mesh(k === 'horn' ? new T.ConeGeometry(.14, .4, 10) : new T.SphereGeometry(.18, 14, 10), new T.MeshStandardMaterial({color: col, roughness: .5, emissive: col, emissiveIntensity: .25}));
      const a = Math.random() * 6.28; o.position.copy(m.pos).setY(1.2); scene.add(o);
      drops.push({m: o, k, v: new T.Vector3(Math.cos(a) * 2.2, 4 + Math.random(), Math.sin(a) * 2.2), t: -i * .15, got: false});
    }

    let bridgePace=0;
    A.update = function (dt) {
      if (!A.active || A.paused) return;
      hitCd-=dt;counterT-=dt;const ct=$('advCounter');if(ct)ct.hidden=!(counterT>0);if(perfectT>0){perfectT-=dt;dt*=.47}
      trail.beginFrame(dt);
      pollPad(); keysToInput();
      if (A.holdAtk) A.attack();
      const p = me.root.position, sz = size(), now = Date.now();
      const stepX=p.x,stepZ=p.z;
      nearT -= dt; if (nearT <= 0) { nearT = 1; loadNear(p.x, p.z, 40); }
      // ---- じぶん ----
      P.inv = Math.max(0, P.inv - dt); P.dodgeCd = Math.max(0, P.dodgeCd - dt);
      if (P.guardT > 0) {
        P.guardT -= dt; shield.visible = P.guardT > 0; shield.position.set(p.x, .55 * sz, p.z); shield.scale.setScalar(.95 * sz + .05 * Math.sin(now / 120));
        shield.material.opacity = P.guardT < 1 ? (Math.floor(P.guardT * 8) % 2 ? .3 : .1) : .3;
      }
      if (ringT >= 0) { ringT += dt; const q = ringT / .5; bigRing.scale.setScalar(.6 + q * 3.4); bigRing.material.opacity = Math.max(0, .9 * (1 - q)); if (q >= 1) { ringT = -1; bigRing.visible = false; } }
      if (P.skillCd > 0) { P.skillCd = Math.max(0, P.skillCd - dt); skillUi(); }
      const mv = moveDir(); let speed = 0;
      if(hunt&&(hunt.phase==='won'||hunt.phase==='lost')){P.atk=null;P.dodge=null;P.kb.set(0,0,0);A.holdAtk=false;me.setState('idle');}
      if (downT > 0) {   // ハートが なくなったら キャンプで ひとやすみ
        downT -= dt; me.setState('idle');
        if (downT <= 0) { X.fade(() => { p.set(world.start.x, 0, world.start.z); P.hp = P.max; P.inv = 2; mons.forEach(m => { if (alive(m)) { m.aggro = false; setM(m, 'return'); } }); X.say('キャンプで ひとやすみ', 2); ui(true); }); }
      } else if (P.dodge) {
        P.dodge.t += dt; p.addScaledVector(P.dodge.dir, (trail.active?11.3:8.5) * dt * (1 - P.dodge.t / P.dodge.dur * .6));
        if (P.dodge.t >= P.dodge.dur) P.dodge = null;
      } else if(P.atk?.huntKind){
        const a=P.atk;a.t+=dt;
        if(!a.hit&&a.t>=a.dur*.43){a.hit=true;huntBolt(a.huntKind,a.big);}
        if(a.t>=a.dur){const qd=P.queue;P.atk=null;if(qd&&!a.big)startAtk(0,false);}
      } else if (P.atk) {
        const a = P.atk; a.t += dt;
        if (a.t < .14 && !ST.shot) p.addScaledVector(tmp.set(Math.sin(me.root.rotation.y), 0, Math.cos(me.root.rotation.y)), (a.n === 2 ? 4.5 : 3) * dt);
        if (!a.hit && a.t >= a.dur * (ST.shot ? .3 : .4)) {
          a.hit = true;
          if (a.n === 2 && !a.big && knows('ring')) lightRing(p);
          if (ST.shot) { const b = bolt(a.n === 2 || a.big); b.dmg = (a.big ? 30 : ST.dmg[a.n]) * power(); trail.bolt(b,a); }
          else {
            const big = a.big, R = big ? 2.6 : ST.reach[a.n];
            swG.position.copy(p).setY(.35 * sz + .2); swG.rotation.y = me.root.rotation.y; swG.scale.setScalar(sz * (big ? 2.1 : a.n === 2 ? 1.5 : 1.15)); swoosh.material.opacity = .8;
            for (const m of mons) {
              if (!alive(m) || m.y > .8) continue;
              const to = tmp.copy(m.pos).sub(p).setY(0), d = to.length();
              const fwd = Math.atan2(to.x, to.z) - me.root.rotation.y, ang = Math.abs(Math.atan2(Math.sin(fwd), Math.cos(fwd)));
              if (d - m.def.r < R * (.7 + .3 * sz) && (ang < 1.35 || big || a.n === 2)) hitMonster(m, (big ? 30 : ST.dmg[a.n]) * power());
            }
          }
        }
        if (a.t >= a.dur) { const qd = P.queue; P.atk = null; if (qd && !a.big) startAtk((a.n + 1) % 3); }
      } else if (P.hp > 0 && !ending && hunt?.phase!=='won') {
        const l = Math.min(1, mv.length());
        if (l > .05) { speed = (2.4 + 3 * l) * (.75 + .25 * sz) * (P.spd || 1); p.addScaledVector(mv.normalize(), speed * dt); face(Math.atan2(mv.x, mv.z), dt); }
      }
      if (P.kb.lengthSq() > .01) { p.addScaledVector(P.kb, dt); P.kb.multiplyScalar(Math.pow(.02, dt)); }
      for (const m of mons) { if ((!alive(m) && m.st !== 'friend') || m.gone || m.y > .8) continue; const dx = p.x - m.pos.x, dz = p.z - m.pos.z, d = Math.hypot(dx, dz), mm = m.def.r + .35 * sz; if (d < mm && d > 1e-4) { p.x = m.pos.x + dx / d * mm; p.z = m.pos.z + dz / d * mm; } }
      keepIn(p, .35 * sz); p.y=bridgeFoot(p.x,p.z);
      if(speed>0&&p.y>.035){
        bridgePace+=Math.hypot(p.x-stepX,p.z-stepZ);
        if(bridgePace>=.86*Math.max(.72,sz)){bridgePace=0;Sound.bridgeStep?.();}
      }else bridgePace=0;
      if (!P.atk && !P.dodge && downT <= 0) me.setState(speed > 4 ? 'run' : speed > 0 ? 'walk' : 'idle');
      me.root.visible = !(P.inv > 0 && P.inv < 1.2 && Math.floor(P.inv * 12) % 2 === 0);
      swoosh.material.opacity = Math.max(0, swoosh.material.opacity - dt * 4);
      swG.visible=swoosh.material.opacity>0;
      if(swG.visible){edge.material.opacity=swoosh.material.opacity;swG.rotation.y+=dt*3.65;swG.scale.multiplyScalar(1+dt*1.46);}
      if (aura.material.opacity > 0) { aura.material.opacity = Math.max(0, aura.material.opacity - dt * 1.4); aura.position.set(p.x, .03, p.z); aura.scale.setScalar(aura.scale.x + dt * 4); }
      weaponStep(dt); boltStep(dt);

      // ---- 場所・キャンプ・さがしもの ----
      const ar = areaAt(p.x, p.z);
      if (!hunt && ar && ar !== area) {
        const first = !area, ad0 = advData(); area = ar;
        if (!ad0.seen[ar.id] && !ar.side) { ad0.seen[ar.id] = 1; trip.newPlaces.push(ar.id); X.firstVisit(); Sound.catch_(); if (me.boing) me.boing(3); }
        else if (!first&&!trail.active) X.banner(ar.name, 1.8);
        if(!trail.active&&BEAST_GUIDE[ar.id]&&!trip.met.some(k=>MONS[k]?.name===BEAST_GUIDE[ar.id])) X.banner(BEAST_GUIDE[ar.id]+'の けはい…',2.1);
        if (routeMark === ar) { routeMark = null; renderRouteMark(); }
        hud();if(ar.id==='field')memory('walk');
      }
      if (Math.hypot(p.x - world.fire.position.x, p.z - world.fire.position.z) < 3.2 && P.hp < P.max && P.hp > 0) { P.fireT = (P.fireT || 0) + dt; if (P.fireT > 1.2) { P.fireT = 0; P.hp++; effects.pop(p,'heal',lite,.74); Sound.pop(); ui(true); } }
      const t = performance.now() / 1000;
      if(world.book) world.book.update(dt,p,lite);
      if (world.fk && g.ForestGlue) g.ForestGlue.tick(dt);
      world.flame.scale.set(1, 1 + .15 * Math.sin(t * 13), 1); world.flame2.scale.set(1, 1 + .2 * Math.sin(t * 17 + 1), 1);
      fxStep(dt, t, p);
      if(!hunt)grove.update(dt,t,p,area&&area.id,sky.night,weather.id,lite,memory,()=>{
        weather=WEATHER[0];applySky();if(rain)rain.visible=false;X.say('あっ、にじだ！');
      });
      effects.update(dt,lite);
      const ad = advData(), night = sky ? sky.night : 0;
      for (const sp of world.spots) {
        if(hunt){sp.o.visible=false;continue;}
        const ok = (ad.spots[sp.id] || 0) <= now, near = Math.hypot(p.x-sp.x,p.z-sp.z)<23;   // とおくの物は 描かない
        sp.o.visible = near && (ok || sp.k === 'apple' || sp.k === 'berry');
        sp.crop.visible=ok;sp.glow.visible = ok; if (ok) sp.glow.material.opacity = .35 + .25 * Math.sin(t * 3 + sp.x);
        if (sp.puff) { sp.puff.visible = ok; if (ok) sp.puff.material.opacity = (.12 + .35 * night) * (.75 + .25 * Math.sin(t * 2.4 + sp.z)); }
        if (ok && Math.hypot(p.x - sp.x, p.z - sp.z) < sp.r && !ending && downT <= 0) {
          const n = sp.k === 'berry' ? 2 : 1, s = X.s();
          for (let i = 0; i < n; i++) Care.take(s, sp.k);
          trip.items[sp.k] = (trip.items[sp.k] || 0) + n;
          ad.spots[sp.id] = now + 1000 * (fast() ? 60 : 30 * 60);
          if(trail.active)trail.take(sp.k,n);else X.plus(X.itemName(sp.k) + ' +' + n); Sound.pick(); if (me.boing) me.boing(3.5); effects.pop(tmp2.set(sp.x,.19,sp.z),g.ForestEffects.loot(sp.k),lite);
        }
      }
      if(!hunt)chestStep(dt, p, now);
      if (gateOpen() && world.gate.visible) { world.gate.scale.y = Math.max(0, world.gate.scale.y - dt); if (world.gate.scale.y <= 0) world.gate.visible = false; }

      // ---- モンスター ----
      if((A._beastNearT=(A._beastNearT||0)-dt)<=0){loadBeastNear(p.x,p.z);A._beastNearT=.55;}
      for (const m of mons) {
        if (m.away) continue;
        if(m.def.beast&&!g.ForestBeasts?.ready(m.def.beastId||m.kind)){m.parts.root.visible=m.shadow.visible=false;continue;}
        if (m.gone) { if (now >= m.respawnAt && Math.hypot(p.x - m.hx, p.z - m.hz) > 16) spawnMon(m); continue; }
        const far = !m.aggro && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) > 50;   // とおくの子は 止めて かくす(タブレットに やさしく)
        if (far !== !!m.far) { m.far = far; m.parts.root.visible = !far; m.shadow.visible = !far; }
        if (far) continue;
        // 遠景の外ではモデルを描かない。敵の動作と再出現は従来どおり進める。
        if(world.book && world.book.ready){
          const inSight=m.aggro || Math.hypot(p.x-m.pos.x,p.z-m.pos.z)<28;
          m.parts.root.visible=m.shadow.visible=inSight;
        } else if(m.def.beast) {m.parts.root.visible=m.shadow.visible=true;}
        if (alive(m) && !m.metOk && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 12) { m.metOk = true; meet(m.kind,!m.temp&&!m.owner); }
        if (m.def.rare && !m.seen && Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < 13) { m.seen = true; trip.rare = true; memory('rare'); X.banner('めずらしい '+m.def.name+'！', 2.4); Sound.catch_(); }
        if (m.slowT > 0) m.slowT -= dt;
        monsterStep(m, dt * (m.slowT > 0 ? .5 : 1), p);
      }
      sepStep(p, sz);   // かさならない: じぶんと モンスター、モンスターどうし
      acornStep(dt); popStep(dt);
      ARENAS.forEach(a => { const r = world.roots[a.id]; if (r && r.visible && !a.closed) { r.scale.y = Math.max(0, r.scale.y - dt); if (r.scale.y <= 0) r.visible = false; } });
      if (OT&&!hunt) { wildStep(dt, t, p); buddyStep(dt, t, p); recruitStep(dt, p); }
      // ねらう相手: たたかっている いちばん近い子
      const guideTarget=trail.focus();
      if(guideTarget)A.target=guideTarget;
      else if (!alive(A.target) || me.root.position.distanceTo(A.target.pos) > 16) A.target = nearest(14, m => m.aggro) || null;

      // ---- 落とし物 ----
      for (const d of drops) {
        d.t += dt; if (d.t < 0 || d.got) continue;
        if (d.t < 1.1) { d.v.y -= 12 * dt; d.m.position.addScaledVector(d.v, dt); if (d.m.position.y < .2) { d.m.position.y = .2; d.v.multiplyScalar(.4); d.v.y = Math.abs(d.v.y) * .5; } }
        else { d.m.position.lerp(tmp.copy(p).setY(.6), Math.min(1, dt * 7)); if (d.m.position.distanceTo(tmp) < .3) { d.got = true; d.m.visible = false; if(trail.active)trail.take(d.k,1);else X.plus(X.itemName(d.k) + ' +1'); Sound.pick(); if (me.boing) me.boing(2.5); } }
        d.m.rotation.y += dt * 3;
      }
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].got) { scene.remove(drops[i].m); drops.splice(i, 1); }

      // ---- 視点 ----
      A.yaw -= A.input.cam * dt * 2.2; A.pitch = Math.max(.12, Math.min(1.05, A.pitch + A.input.camY * dt * 1.2));
      if(!hunt)cue();const tg = A.lock && alive(A.target) ? A.target : null;
      if (tg) { const side = hunt?.175:(tg.def.boss || tg.kind==='mokodon') ? (camera.aspect<1?.18:.46) : .13;
        const want = Math.atan2(p.x - tg.pos.x, p.z - tg.pos.z)+side; let d = want - A.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); A.yaw += d * Math.min(1, dt * 3); }
      else if (speed > 0 && A.input.cam === 0 && !cam.id) { const want = me.root.rotation.y + Math.PI; let d = want - A.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 2.2) A.yaw += d * Math.min(1, dt * .8); }
      const tall = tg && (tg.def.boss || tg.kind === 'mokodon');
      const big = tg && tg.def.big ? 6.9 : tall ? 3.35 : 0;
      // 登場の一拍だけカメラを引く。ズームや操作中の角度は書き換えない。
      const reveal=tall && tg.st==='intro' && !lite ? Math.sin(Math.min(1,tg.t/1.1)*Math.PI)**2 : 0;
      const dist = hunt&&tg?8.86+Math.max(0,p.distanceTo(tg.pos)-5.7)*.66:Math.max(3.2, 3.72 + 1.24 * sz + big + dbg.dist + (tg ? 1.55 + Math.max(0,p.distanceTo(tg.pos)-5.5)*.44 : 0))
                   + reveal*(tg?.def.big ? 1.3 : .8);
      const cp = tmp.copy(p).setY(.8 * sz + .34);
      // 相手を捉えた瞬間に注視点だけが先に飛ぶと手前の子が画面の下に切れる。
      // 距離と同じ速さで注視点をずらし、遠くの相手でも前へ寄りすぎないようにする。
      tmp2.set(0,0,0);
      if(tg) {
        tmp2.subVectors(tg.pos,p).setY(0).multiplyScalar(tall?.35:.24).clampLength(0,tall?1.6:.98);
        if(hunt && hunt.method==='line' && (hunt.phase==='water'||hunt.phase==='wind-line')){
          // Look part-way back at the locked track during a sidestep. Otherwise
          // the wave is cropped out just as a good dodge takes effect.
          const c=Math.cos(hunt.yaw),s=Math.sin(hunt.yaw);
          const n=Math.max(-1.7,Math.min(1.7,.49*((p.x-hunt.origin.x)*c-(p.z-hunt.origin.z)*s)));
          tmp2.x-=n*c;tmp2.z+=n*s;
        }
        tmp2.y=hunt?1.04:tall ? (tg.def.big?1.53:.85) : .02;
        if(reveal>0){
          tmp2.x+=reveal*.33*Math.cos(A.yaw); tmp2.z-=reveal*.33*Math.sin(A.yaw);
          tmp2.y+=reveal*.22;
        }
      }
      framing.lerp(tmp2, Math.min(1,dt*4.5)); cp.add(framing);
      combatLift += ((tg ? (tall ? .08 : .21) : 0) - combatLift) * Math.min(1, dt*4);

      {   // 木が あいだに ある時は カメラを ちかづけて すこし うえから 見る(森の はしで 木の 中に はいって 見えなくなるのを ふせぐ)
        // ふだんは低い目線。戦うときは足元の予告と相手が両方入るように少し上げる。
        const pull = world.book && world.book.ready ? 0 : Math.max(0,1 - camD / dist), pt = Math.min(1.2, A.pitch + pull * .45 + combatLift);
        camDir.set(Math.sin(A.yaw) * Math.cos(pt), Math.sin(pt), Math.cos(A.yaw) * Math.cos(pt));
        let want = dist;
        if (world.book && world.book.ready) camHit = dist;
        else if (world.camBlock && (camN = (camN + 1) % 2) === 0) {
          camRay.set(cp, camDir); camRay.far = dist + .6;
          const hit = camRay.intersectObjects(world.camBlock, true)[0];
          camHit = hit ? Math.max(2.2, hit.distance - .7) : dist;
        }
        want = Math.min(dist, camHit || dist);
        camD += (want - camD) * Math.min(1, dt * (camHit < dist && want < camD ? 14 : 4.5)); camD = Math.max(2.2, camD);
        camera.position.set(cp.x + camDir.x * camD, cp.y + camDir.y * camD, cp.z + camDir.z * camD);
      }
      camera.lookAt(cp);
      if(world.book){
        const focus=trail.active&&A.lock&&tg?tg:null;
        world.book.sight(focus,dt,trail.active);
        if(trail.active&&scene.fog?.isFog){
          // Storybook mist stays in place even in rain. Local 3D silhouettes
          // keep a little contrast while a large opponent pulls the view out.
          const near=baseFogNear+(focus?(focus.def.big?5.2:1.55):0);
          scene.fog.near+=(Math.min(scene.fog.far-6.2,near)-scene.fog.near)*(1-Math.exp(-dt*4.8));
        }
      }
      // 見上げる側のカメラと主人公の間だけ、手前の採集用の木や茂みを隠す。判定はそのまま。
      const rx=camera.position.x-p.x, rz=camera.position.z-p.z, len=Math.hypot(rx,rz)||1;
      for(const sp of world.spots){
        // Carry over the sightline to small fruit props. The gameplay
        // hitboxes for picking and collision stay where they were.
        if(trail.active&&tg&&A.lock&&sp.o.visible&&(sp.k==='berry'||sp.k==='apple')){
          const tx=tg.pos.x-camera.position.x,tz=tg.pos.z-camera.position.z;
          const px=sp.x-camera.position.x,pz=sp.z-camera.position.z;
          const k=(px*tx+pz*tz)/Math.max(.1,tx*tx+tz*tz);
          const side=Math.hypot(px-tx*k,pz-tz*k);
          if(k>.08&&k<1.07&&side<(sp.k==='apple'?1.23:.85)+tg.def.r*.44*k)sp.o.visible=false;
        }
        if(!sp.o.visible || (sp.k!=='apple' && sp.k!=='berry'))continue;
        const dx=sp.x-p.x,dz=sp.z-p.z,d=(dx*rx+dz*rz)/len;
        if(d>.1 && d<len+.7 && Math.abs(dx*rz-dz*rx)/len < (sp.k==='apple'?1.68:1.02))sp.o.visible=false;
      }
      if(trail.active){
        if(!world.bunting)world.bunting=world.group.getObjectByName('entry-bunting');
        if(world.bunting)world.bunting.visible=!(p.z<23.95&&camera.position.z>22.5&&Math.abs(p.x)<6);
        trail.endFrame(dt,speed);
      }
      hpUi();
    };

    // けむり・ほたる・あめ・ランタンのゆらぎ
    function fxStep(dt, t, p) {
      const w = world, n = sky ? sky.night : 0;
      w.river.material.uniforms.clock.value=t;w.river.material.uniforms.sun.value=1-n*.47;
      if (w.fireGlow) w.fireGlow.scale.setScalar(3.6 + .25 * Math.sin(t * 9) + 1.2 * n);
      if (w.fireLight) w.fireLight.intensity = Math.max(0, n * 2.2 + (weather.id === 'rain' ? .4 : 0)) * (.9 + .1 * Math.sin(t * 11));
      w.smoke.forEach(sm => { sm.userData.t = (sm.userData.t + dt) % 3.2; const q = sm.userData.t / 3.2; sm.position.set(Math.sin(q * 5 + sm.id) * .3, 1 + q * 2.6, Math.cos(q * 4) * .2); sm.scale.setScalar(.5 + q * 1.4); sm.material.opacity = (1 - q) * q * 1.1 * (1 - n * .5); });
      if (w.flies && w.flies.visible) {
        const a = w.flies.geometry.attributes.position, B = w.flies.userData.base;
        for (let i = 0; i < B.length; i++) { const b = B[i]; a.setXYZ(i, b[0] + Math.sin(t * .6 + b[3]) * 1.2, b[1] + Math.sin(t * 1.3 + b[3] * 2) * .35, b[2] + Math.cos(t * .5 + b[3]) * 1.2); }
        a.needsUpdate = true; w.flies.material.opacity = .55 + .45 * Math.sin(t * 2.2);
      }
      if (rain && rain.visible) {
        const a = rain.geometry.attributes.position, D = rain.userData.d;
        for (let i = 0; i < D.length; i++) { const d = D[i]; d[1] -= dt * 16; if (d[1] < 0) { d[1] += 14; d[0] = Math.random() * 30 - 15; d[2] = Math.random() * 30 - 15; } const x = p.x + d[0], z = p.z + d[2]; a.setXYZ(i * 2, x, d[1], z); a.setXYZ(i * 2 + 1, x + .05, d[1] + .45, z); }
        a.needsUpdate = true;
      }
    }
    // たからばこ: ひらいている広場の まんなか。近づくと あく
    const CHEST_LOOT = [['bigberry', 3], ['apple', 3], ['flower', 2], ['stone', 2], ['mushroom', 2], ['goldleaf', .6]];
    function chestStep(dt, p, now) {
      for (const id in world.nooks) {
        const n = world.nooks[id];
        if (n.opening > 0) { n.opening += dt; n.lid.rotation.x = -1.9 * Math.min(1, n.opening / .5) + Math.sin(Math.min(1, n.opening / .5) * Math.PI) * -.3; if (n.shine) n.shine.material.opacity = Math.max(0, .9 - n.opening * .5); if (n.opening > 2.2) { n.opening = -1; if (n.shine) n.shine.visible = false; } continue; }
        if (n.shine && n.ready) n.shine.material.opacity = .3 + .2 * Math.sin(now / 300);
        if (!n.ready || ending || downT > 0 || Math.hypot(p.x - n.x, p.z - n.z) > 1.9) continue;
        n.ready = false; n.opening = .001; trip.chests++;
        advData().chests[id] = now + 1000 * (fast() ? 120 : 20 * 3600);
        const s = X.s(), sum = CHEST_LOOT.reduce((x, y) => x + y[1], 0), got = {};
        for (let i = 0; i < 2 + (rng() < .4 ? 1 : 0); i++) { let r = Math.random() * sum, k = CHEST_LOOT[0][0]; for (const [kk, w] of CHEST_LOOT) { r -= w; if (r <= 0) { k = kk; break; } } Care.take(s, k); got[k] = (got[k] || 0) + 1; trip.items[k] = (trip.items[k] || 0) + 1; }
        X.banner('たからばこ！ ' + Object.keys(got).map(k => X.itemName(k) + (got[k] > 1 ? ' ×' + got[k] : '')).join('・'), 3);
        Sound.grow(); me.doAct('happy'); if (me.boing) me.boing(4); effects.pop(tmp2.set(n.x,.52,n.z),'treasure',lite);
      }
    }
    function weaponStep(dt) {
      W.grp.visible=!P.dodge;
      const sz = size(), a = P.atk, k = Math.min(1, dt * 22);
      const want = anchor(tmp), wq = q1;
      if(hunt){
        const reach=a?Math.sin(Math.PI*Math.min(1,a.t/a.dur))*.40:0,y=me.root.rotation.y;
        want.addScaledVector(tmp2.set(Math.sin(y),0,Math.cos(y)),reach);
        W.grp.position.lerp(want,k);W.grp.scale.setScalar(1.15);
        wq.setFromAxisAngle(tmp2.set(Math.cos(y),0,-Math.sin(y)),a?-.72:-.35);
        W.grp.quaternion.slerp(wq,k);return;
      }
      if(trail.active&&trail.animate(dt,want,wq,k))return;
      if (styleId === 'magic') {
        if (a) { const f = Math.sin(Math.min(1, a.t / a.dur) * Math.PI); want.addScaledVector(tmp2.set(Math.sin(me.root.rotation.y), 0, Math.cos(me.root.rotation.y)), .35 * f); W.inner.scale.setScalar(1 + .5 * f * (a.big ? 2 : 1)); }
        else W.inner.scale.setScalar(1);
        W.grp.position.lerp(want, k); W.ring.rotation.z += dt * 3; W.star.position.set(Math.cos(performance.now() / 300) * .3, Math.sin(performance.now() / 300) * .3, 0);
        W.grp.scale.setScalar(sz * 1.1); return;
      }
      W.grp.scale.setScalar(.8 + .4 * sz);
      if (a) {
        const qq = Math.min(1, a.t / a.dur), e = qq < .5 ? 2 * qq * qq : 1 - Math.pow(-2 * qq + 2, 2) / 2;
        let th = a.big || a.n === 2 ? 1.6 - e * Math.PI * 2 : a.n === 0 ? 1.35 - e * 2.7 : -1.35 + e * 2.7;
        th += me.root.rotation.y;
        const d = tmp2.set(Math.sin(th), 0, Math.cos(th));
        want.copy(me.root.position).setY(.45 * sz + .15).addScaledVector(d, .3 * sz);
        wq.setFromUnitVectors(UP, d);
        W.grp.position.lerp(want, Math.min(1, dt * 40)); W.grp.quaternion.slerp(wq, Math.min(1, dt * 30));
      } else {
        const y = me.root.rotation.y;
        wq.setFromAxisAngle(tmp2.set(Math.cos(y), 0, -Math.sin(y)), -.25).multiply(new T.Quaternion().setFromAxisAngle(UP, y));
        W.grp.position.lerp(want, k); W.grp.quaternion.slerp(wq, Math.min(1, dt * 10));
      }
    }
    function boltStep(dt) {
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i]; b.life -= dt;
        // A projectile aimed at an already-defeated opponent cannot wake a distant neutral pet.
        if(trail.active&&b.tg&&!alive(b.tg)){b.dmg=0;b.slow=false;b.life=0;}
        if (alive(b.tg) && b.life > 0) {   // ゆるく追いかける
          const want = tmp.set(b.tg.pos.x, b.tg.y + b.tg.def.cy, b.tg.pos.z).sub(b.m.position);
          if (want.length() < 9) b.v.lerp(want.normalize().multiplyScalar(b.v.length()), Math.min(1, dt * 3));
        }
        b.trail=(b.trail||0)-dt;
        if(b.trail<=0){if(trail.active)trail.spark(b);else if(b.huntKind!=='normal')effects.trail(b.m.position);b.trail=lite?.086:.043;}
        b.m.position.addScaledVector(b.v, dt); if(b.huntKind==='normal')b.m.lookAt(tmp.copy(b.m.position).add(b.v));else b.m.rotation.x += dt * 8;
        let hit = null;
        for (const m of mons) { if (!alive(m)||trail.active&&b.tg&&m!==b.tg&&!m.aggro) continue; const c = tmp.set(m.pos.x, m.y + m.def.cy, m.pos.z); if (b.m.position.distanceTo(c) < m.def.r + b.r + .1) { hit = m; break; } }
        if (hit) {
          if (b.slow) { hit.slowT = 6; wake(hit); say(hit, 'ねばねば…', 1.6);effects.pop(hit.pos,'slow',lite); }
          if(b.huntKind)huntHit(hit,b.dmg,b.huntKind,b.m.position);
          else if (b.dmg) hitMonster(hit, b.dmg, b.m.position.clone(),b.starWeapon?{kind:0,weapon:b.starWeapon,main:true}:null);
        }
        if (hit || b.life <= 0 || b.m.position.y < 0) {
          scene.remove(b.m);if(b.huntKind||trail.active)b.m.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});bolts.splice(i, 1);
        }
      }
    }
    function acornStep(dt) {
      for (let i = acorns.length - 1; i >= 0; i--) {
        const a = acorns[i]; a.t += dt; if (a.t < 0) continue; const q = Math.min(1, a.t / a.dur);
        a.m.position.lerpVectors(a.from, a.to, q); a.m.position.y = a.from.y * (1 - q) + Math.sin(q * Math.PI) * 3.5 + .2 * q; a.m.rotation.z += dt * 10;
        if (q >= 1) {
          if (Math.hypot(me.root.position.x - a.to.x, me.root.position.z - a.to.z) < 1.05) hurtPlayer(a.to, .7);
          X.sparks(3, a.to.clone().setY(.3)); scene.remove(a.m); a.ring.visible = false; acorns.splice(i, 1);
        }
      }
    }

    // ねっこ(大ボスの quake) と ドーンの なみ
    let rootGeo = null, rootMat = null;
    function makeRoot() {
      if (!rootGeo) { rootGeo = new T.ConeGeometry(.32, 1.5, 7); rootGeo.translate(0, .75, 0); rootMat = new T.MeshStandardMaterial({color: '#8a5d3b', roughness: .9}); }
      const o = new T.Group(); [[0, 0, 1], [.35, .2, .75], [-.3, -.25, .7]].forEach(([x, z, k]) => { const c = new T.Mesh(rootGeo, rootMat); c.position.set(x, 0, z); c.scale.setScalar(k); c.rotation.set(z * .5, 0, -x * .5); o.add(c); });
      return o;
    }
    function bigWave(m) {
      const w = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .7, depthWrite: false, side: T.DoubleSide}));
      w.rotation.x = -Math.PI / 2; w.position.set(m.pos.x, .05, m.pos.z); scene.add(w); waves.push({m: w, t: 0, from: m.def.r, to: m.def.stompR});
    }
    function popStep(dt) {
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i]; q.t += dt; if (q.t < 0) continue;
        if (!q.m) { q.m = makeRoot(); q.m.position.copy(q.at); scene.add(q.m); if (q.ring) q.ring.visible = false; X.sparks(3, q.at.clone().setY(.3)); }
        const up = q.t < .15 ? q.t / .15 : q.t < .75 ? 1 : Math.max(0, 1 - (q.t - .75) / .4);
        q.m.scale.set(1, Math.max(.01, up), 1);
        if (!q.hit && q.t < .5 && Math.hypot(me.root.position.x - q.at.x, me.root.position.z - q.at.z) < 1.15) { q.hit = true; hurtPlayer(q.at, .9); }
        if (q.t > 1.2) { scene.remove(q.m); pops.splice(i, 1); }
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]; w.t += dt; const q = Math.min(1, w.t / .45);
        w.m.scale.setScalar(w.from + (w.to - w.from) * q); w.m.material.opacity = .7 * (1 - q);
        if (q >= 1) { scene.remove(w.m); waves.splice(i, 1); }
      }
    }
    // This guardian stops at the trailhead lamp, rather than running through
    // the camp's signs, lamps and benches. The ground warning uses the same
    // endpoint; a turn is a recovery, not an invisible collision or a reset.
    const CAMP_APPROACH=22.95;
    function trailChargeLen(m){
      if(!trail.active||m.kind!=='mugitsuno'||m.home?.id!=='field')return 11;
      const dz=Math.cos(m.yaw);
      return dz>.025?Math.max(.45,Math.min(11,(CAMP_APPROACH-m.pos.z)/dz+.13)):11;
    }
    function campApproach(m){
      if(!trail.active||m.kind!=='mugitsuno'||m.home?.id!=='field'||m.pos.z<=CAMP_APPROACH)return false;
      m.pos.z=CAMP_APPROACH;return true;
    }
    function pickMove(m, dist) {
      const D = m.def, w = D.moves.map(k => k === 'charge' ? (dist > 5 ? 3 : 1) : k === 'jump' ? 2 : k === 'throw' ? (dist > 4 ? 3 : 1) : k === 'spin' ? (dist < 4 ? 4 : .4)
        : k === 'stomp' ? (dist < D.stompR * .8 ? 4 : .3) : k === 'quake' ? (dist > 4 ? 3 : 1.2) : k === 'call' ? (m.callT <= 0 && adds(m) < 2 ? 1.5 : 0) : k === 'shell' ? (m.shellT <= 0 && m.hp < m.max * .75 ? 1 : 0) : 1);
      let r = Math.random() * w.reduce((x, y) => x + y, 0);
      for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return D.moves[i]; }
      return D.moves[0];
    }
    // かさならない。小さい子は おしかえし、大きい子(big)は じぶんが よける。とんでいる時は しない
    function sepStep(p, sz) {
      const pr = .35 * sz, near = [];
      for (const m of mons) { if (m.gone || m.away || m.far || m.y > .5 || (m.def.beast&&!g.ForestBeasts?.ready(m.def.beastId||m.kind))) continue; if (Math.abs(p.x - m.pos.x) > 6 || Math.abs(p.z - m.pos.z) > 6) continue; near.push(m); }
      for (const m of near) {
        const dx = m.pos.x - p.x, dz = m.pos.z - p.z, d = Math.hypot(dx, dz), mm = m.def.r * (m.st === 'down' ? .8 : 1) + pr;
        if (d >= mm) continue;
        const nx = d > 1e-4 ? dx / d : Math.sin(m.yaw || 0), nz = d > 1e-4 ? dz / d : Math.cos(m.yaw || 0), push = mm - d;
        if (m.def.big || m.st === 'friend') { p.x -= nx * push; p.z -= nz * push; }
        else { m.pos.x += nx * push * .7; m.pos.z += nz * push * .7; p.x -= nx * push * .3; p.z -= nz * push * .3; keepIn(m.pos, m.def.r, true); }
      }
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
        const a = near[i], b = near[j]; if (a.st === 'down' || b.st === 'down') continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), mm = (a.def.r + b.def.r) * .85;
        if (d >= mm || d < 1e-4) continue;
        const k = (mm - d) / d * .5, wa = a.def.big ? 0 : b.def.big ? 1 : .5, wb = 1 - wa;
        a.pos.x -= dx * k * wa * 2; a.pos.z -= dz * k * wa * 2; b.pos.x += dx * k * wb * 2; b.pos.z += dz * k * wb * 2;
      }
      for (const m of near) { const R = m.parts && m.parts.root; if (R) { R.position.x = m.pos.x; R.position.z = m.pos.z; } }
      keepIn(p, pr); p.y=bridgeFoot(p.x,p.z);
    }
    function monsterStep(m, dt, p) {
      const D = m.def; m.t += dt;
      const to = tmp.copy(p).sub(m.pos).setY(0), dist = to.length(), fromHome = Math.hypot(m.pos.x - m.hx, m.pos.z - m.hz);
      const look = (k = 4, tx, tz) => { const want = tx == null ? Math.atan2(to.x, to.z) : Math.atan2(tx - m.pos.x, tz - m.pos.z); let d = want - m.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); m.yaw += d * Math.min(1, dt * k); };
      let walk = 0, crouch = 0, lean = 0, shake = 0, dizzy = false, angry = false, sleep = false, arms = 0;
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      const hard = (1 + X.s().stage * .15) * dbg.pow * (m.rage ? 1.25 : 1) * (m.strong ? 1.15 : 1);
      let hide = false; if (D.big) { m.callT -= dt; m.shellT -= dt; }
      const blink = (o) => { o.material.opacity = .2 + .2 * Math.abs(Math.sin(m.t * 10)); };
      const playerOk = P.hp > 0 && downT <= 0;
      if(hunt&&m===hunt.frog){
        huntCycle(m,dt,p,look);
        if(m.st==='hunt-wind'){const q=Math.min(1,hunt.age/.52);crouch=.20*q;lean=-.034*q;shake=.035*Math.sin(4.9*hunt.age)*q;}
        if(m.st==='hunt-water'){const q=Math.cos(Math.min(Math.PI*.5,hunt.age*3.22));lean=.085*q;crouch=.30*q;}
        if(m.st==='hunt-open'){crouch=.07;lean=-.11;shake=Math.sin(hunt.age*8)*.022;}
        if(m.st==='friend')crouch=.23;
        const recoil=Math.max(hunt.flash,hunt.leaf*.66);
        lean-=.135*recoil;shake+=recoil*.19*Math.sin(recoil*17);
        if(!weakHunt(hunt))hunt.staggered=false;
        huntPaint(m,dt);
      }
      // 気づく・あきらめる
      if (!m.aggro && alive(m) && playerOk && trail.canNotice(m,dist) && dist < (D.shy ? D.aggro * .6 : D.aggro) && m.st === 'wander') wake(m);
      if (!hunt && m.aggro && (!playerOk || fromHome > (D.flee ? 30 : D.big ? 17 : 22) || dist > D.aggro * 3) && !/^(wind|charge|jump|throw|spin|down|stomp|quake|call|shell|friend)/.test(m.st)) { m.aggro = false; setM(m, 'return'); }
      switch (m.st) {
        case 'wander':
          if (!m.wp || m.t > 6) { const a = Math.random() * 6.28, r = Math.random() * Math.min(5, m.home.r * .5); m.wp = new T.Vector3(m.hx + Math.cos(a) * r, 0, m.hz + Math.sin(a) * r); m.t = 0; m.rest = 1 + Math.random() * 2.5; }
          if (m.t > m.rest) { const d = Math.hypot(m.wp.x - m.pos.x, m.wp.z - m.pos.z); if (d > .3) { look(3, m.wp.x, m.wp.z); m.pos.addScaledVector(tmp2.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)), D.speed * .4 * dt); walk = 1; } }
          break;
        case 'return': {
          const d = Math.hypot(m.hx - m.pos.x, m.hz - m.pos.z); look(5, m.hx, m.hz);
          if (d > .5) { m.pos.addScaledVector(tmp2.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)), D.speed * 1.4 * dt); walk = 1; }
          m.hp = Math.min(m.max, m.hp + m.max * .1 * dt);
          if (d <= .5 || m.t > 10) { m.hp = m.max; setM(m, 'wander'); }
          break;
        }
        case 'intro': {
          look();
          const delay=(D.boss||m.kind==='mokodon') ? .96 : D.shy ? .44 : .7;
          if((D.boss||m.kind==='mokodon')&&m.t>=.32&&m.t-dt<.32)X.shake();
          shake=m.t<.8 ? Math.sin(m.t*30)*.05 : 0;
          if(m.t>=delay&&m.t-dt<delay&&D.roar)say(m,D.roar,1.2);
          if(m.t>(D.shy ? .5 : .94))setM(m,'chase');
          break;
        }
        case 'idle': look(); if (m.t > .9 / hard) setM(m, 'chase'); break;
        case 'chase':
          if (D.flee) {   // キラもこは にげる。つかれたら たちどまる
            look(6, m.pos.x - to.x, m.pos.z - to.z); walk = 2;
            if (m.t % 4 < 3) m.pos.addScaledVector(tmp2.copy(to).normalize(), -D.speed * dt); else { walk = 0; look(); }
            break;
          }
          look(); angry = true;
          if (dist > (D.big ? D.r + 1.2 : D.spinR ? 2.6 : D.shy ? 1.6 : 3.2)) { m.pos.addScaledVector(tmp2.copy(to).normalize(), D.speed * hard * dt); walk = 1; }
          if(campApproach(m)&&dist>2.70){walk=.52;break;}
          if (m.t > (m.kind==='mugitsuno'?.72:D.shy || D.big ? 1.18 : 1.28) && dist < (D.big ? 14 : 12)) setM(m, 'wind' + pickMove(m, dist));
          break;
        case 'windtackle':
          if (m.t < .4) look(8); angry = true; shake = Math.sin(m.t * 40) * .03; lean = -.12;
          m.dir.set(Math.sin(m.yaw), 0, Math.cos(m.yaw));
          m.lane.scale.set(1.2, 3.2, 1); m.lane.position.set(0, .02, 1.6); m.laneG.visible = true; m.laneG.position.copy(m.pos).setY(0); m.laneG.rotation.y = m.yaw; blink(m.lane);
          if (m.t > .75) setM(m, 'tackle');
          break;
        case 'tackle':
          lean = .25; walk = 2; m.pos.addScaledVector(m.dir, 7.5 * dt);
          if (dist < D.r + .35) hurtPlayer(m.pos, .6);
          if (m.t > .38) setM(m, 'idle');
          break;
        case 'windcharge':
          if (m.t < .54) look(8); angry = true; shake = Math.sin(m.t * 40) * .04; lean = -.15;
          if (m.t < dt * 1.5) {
            say(m,R.places[D.beastId]||'！',1.3);Sound.no();
            if(m.kind==='mugitsuno')effects.pop(m.pos,'step',lite,.86,m.yaw);
          }
          if(m.kind==='mugitsuno')lean=.21*Math.min(1,m.t*2.05);
          m.dir.set(Math.sin(m.yaw), 0, Math.cos(m.yaw));
          {const l=trailChargeLen(m);m.lane.scale.set(Math.max(2.2,2*D.r+.6), l, 1); m.lane.position.set(0,.02,l*.5);}
          m.laneG.visible = true; m.laneG.position.copy(m.pos).setY(0); m.laneG.rotation.y = m.yaw; blink(m.lane);
          if (m.t > 1.15 / Math.sqrt(hard)) setM(m, 'charge');
          break;
        case 'charge': {
          lean = .25; walk = 2;
          m.pos.addScaledVector(m.dir, 8.5 * hard * dt);
          if(campApproach(m)){
            if(dist<D.r+.3)hurtPlayer(m.pos,1);
            effects.pop(m.pos,'step',lite,1.06,m.yaw);
            setM(m,'land');break;
          }
          if (dist < D.r + .3) hurtPlayer(m.pos, 1);
          const wall = keepIn(m.pos, D.r, true, D.big);
          if (wall || m.t > 1.3/hard) { setM(m, wall ? 'dizzy' : 'idle'); if (wall) { if(m.kind==='mokodon'){m.t=-1;charge();effects.pop(m.pos,'weak',lite)} say(m, 'ふらふら', 1.6); Sound.kick(); X.shake(); } }
          break;
        }
        case 'windlunge':
          if(m.t<.58)look(6);
          crouch=Math.min(1,m.t*2.7);lean=.19*crouch;
          if(m.t<dt*1.5){say(m,'しぶきが あがる！',1.4);Sound.splash();}
          m.dir.set(Math.sin(m.yaw),0,Math.cos(m.yaw));
          m.lane.scale.set(1.8,5.2,1);m.lane.position.set(0,.025,2.6);m.laneG.visible=true;
          m.laneG.position.copy(m.pos).setY(0);m.laneG.rotation.y=m.yaw;blink(m.lane);
          if(m.t>1.03){setM(m,'lunge');Sound.splash();}
          break;
        case 'lunge': {
          walk=2;lean=-.075;
          m.pos.addScaledVector(m.dir,8.15*dt);
          m.y=Math.max(0,.5*Math.sin(Math.PI*m.t/.57));
          const wall=keepIn(m.pos,D.r,true,D.big);
          if(Math.hypot(p.x-m.pos.x,p.z-m.pos.z)<D.r+.38)hurtPlayer(m.pos,1);
          if(m.t>.57||wall){m.y=0;setM(m,'land');}
          break;
        }
        case 'windjump':
          look(6); crouch = Math.min(1, m.t * 2);
          if (m.t < dt * 1.5) { m.target.copy(p).setY(0); say(m, '！', 1); }
          m.ring.visible = true; m.ring.scale.setScalar(D.jumpR); m.ring.position.set(m.target.x, .02, m.target.z); blink(m.ring);
          if (m.t > .95 / Math.sqrt(hard)) { m.from.copy(m.pos); setM(m, 'jump'); }
          break;
        case 'jump': {
          const q = Math.min(1, m.t / .8);
          m.pos.lerpVectors(m.from, m.target, q); m.y = Math.sin(q * Math.PI) * 3.2;
          m.ring.visible = q < 1; m.ring.scale.setScalar(D.jumpR); m.ring.position.set(m.target.x, .02, m.target.z);
          if (q >= 1) { m.y = 0; setM(m, 'land'); if (dist < 25) { X.shake(); Sound.kick(); } if (Math.hypot(p.x - m.pos.x, p.z - m.pos.z) < D.jumpR) hurtPlayer(m.pos, 1.2); }
          break;
        }
        case 'land': crouch = Math.max(0, 1 - m.t * 3); if (m.t > 1.1) setM(m, 'idle'); break;
        case 'windthrow':
          look(6); arms = Math.min(1, m.t * 2);
          if (m.t < dt * 1.5) {
            say(m, '！', 1);
            const side = tmp2.set(Math.cos(m.yaw), 0, -Math.sin(m.yaw));
            m.targets = [0, 1.9, -1.9].map(o => new T.Vector3(p.x + side.x * o + (Math.random() - .5) * .6, 0, p.z + side.z * o + (Math.random() - .5) * .6));
            m.targets.forEach(t2 => keepIn(t2, .5, true));
          }
          m.small.forEach((r, i) => { r.visible = true; r.scale.setScalar(1.05); r.position.set(m.targets[i].x, .02, m.targets[i].z); blink(r); });
          if (m.t > 1 / Math.sqrt(hard)) {
            m.targets.forEach((t2, i) => {
              let a;
              if (D.shot) {   // ちびドラの ふわっと ひかる たま
                a = new T.Mesh(new T.SphereGeometry(.2, 12, 10), new T.MeshBasicMaterial({color: D.shot}));
                if (g.Look) a.add(g.Look.glow(T, D.shot, 1.1, .7));
              } else {
                a = new T.Mesh(new T.SphereGeometry(.22, 12, 10), new T.MeshStandardMaterial({color: '#9a6a3a', roughness: .6})); a.scale.y = 1.25;
                const cap = new T.Mesh(new T.SphereGeometry(.23, 12, 8, 0, 6.29, 0, 1.4), new T.MeshStandardMaterial({color: '#6b4a2e', roughness: .9})); cap.position.y = .08; a.add(cap);
              }
              scene.add(a); acorns.push({m: a, owner: m, from: new T.Vector3(m.pos.x, D.shotY || (D.shot ? 1 : 2.6), m.pos.z), to: t2.clone(), t: -i * .12, dur: .9, ring: m.small[i]});
            });
            setM(m, 'throw'); Sound.whoosh();
          }
          break;
        case 'throw': arms = Math.max(0, 1 - m.t * 2); if (m.t > 1.3) setM(m, 'idle'); break;
        case 'windspin':
          look(6); crouch = Math.min(1, m.t * 1.6); arms = .6; angry = true;
          if (m.t < dt * 1.5) {
            say(m,D.beastId==='yorunui'?'しっぽが ひかった！':'！',1.3);
            if(D.beastId==='yorunui')effects.pop(m.pos,'boss',lite,.4);
          }
          m.ring.visible = true; m.ring.scale.setScalar(D.spinR); m.ring.position.set(m.pos.x, .02, m.pos.z); blink(m.ring);
          if (m.t > (D.beastId==='yorunui'?1.2:.9) / Math.sqrt(hard)) setM(m, 'spin');
          break;
        case 'spin':
          m.spin += dt * 16; arms = 1;
          if (dist < D.spinR) hurtPlayer(m.pos, 1);
          if (m.t > .8) { m.spin = 0; setM(m, 'dizzy'); say(m, 'めがまわる〜', 1.6); }
          break;
        case 'dizzy': dizzy = true; if (m.t > 2.2) setM(m, 'idle'); break;
        // ---- 大ボスの わざ ----
        case 'windstomp':   // まえあしを あげて… ドーン(赤い わの 中は あたる)
          look(3); lean = -.3 * Math.min(1, m.t * 2); angry = true;
          if (m.t < dt * 1.5) { say(m, '！', 1); Sound.no(); }
          m.ring.visible = true; m.ring.scale.setScalar(D.stompR); m.ring.position.set(m.pos.x, .02, m.pos.z); blink(m.ring);
          if (m.t > 1.35 / Math.sqrt(hard)) { setM(m, 'stomp'); X.shake(); Sound.kick(); bigWave(m); if (dist < D.stompR) hurtPlayer(m.pos, 1.4); }
          break;
        case 'stomp': crouch = Math.max(0, 1 - m.t * 2) * .7; if (m.t > 1.6) setM(m, 'idle'); break;
        case 'windquake':   // 足もとに しるし → ねっこが にょきっ
          look(4); crouch = Math.min(1, m.t * 2) * .5; angry = true;
          if (m.t < dt * 1.5) {
            say(m, '！', 1);
            const n = D.quakeN[m.rage ? 1 : 0]; m.targets = [new T.Vector3(p.x, 0, p.z)];
            for (let i = 1; i < n; i++) { const a = Math.random() * 6.28, r = 1.8 + Math.random() * 3; m.targets.push(new T.Vector3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r)); }
            m.targets.forEach(t2 => keepIn(t2, .5, true, true));
          }
          m.small.forEach((r, i) => { const on = i < m.targets.length; r.visible = on; if (on) { r.scale.setScalar(1.3); r.position.set(m.targets[i].x, .02, m.targets[i].z); blink(r); } });
          if (m.t > 1.25 / Math.sqrt(hard)) { m.targets.forEach((t2, i) => pops.push({at: t2.clone(), t: -i * .08, owner: m, ring: m.small[i], hit: false, m: null})); setM(m, 'quake'); X.shake(); Sound.kick(); }
          break;
        case 'quake': crouch = Math.max(0, .5 - m.t); if (m.t > 1.4) setM(m, 'idle'); break;
        case 'windcall':   // ほえて 子分を よぶ
          look(3); lean = -.2; angry = true; shake = Math.sin(m.t * 30) * .04;
          if (m.t < dt * 1.5) say(m, D.roar, 1.4);
          if (m.t > 1) {
            m.callT = 22;
            for (let i = 0; i < 2; i++) {
              const a = m.yaw + (i ? .9 : -.9), x = m.pos.x + Math.sin(a) * (D.r + 1.5), z = m.pos.z + Math.cos(a) * (D.r + 1.5);
              const c = newMon(D.call, m.home, x, z, mons.length); c.temp = true; c.owner = m; keepIn(c.pos, c.def.r, true); c.hx = c.pos.x; c.hz = c.pos.z; mons.push(c); wake(c);
              X.sparks(4, c.pos.clone().setY(.5));
            }
            setM(m, 'call');
          }
          break;
        case 'call': if (m.t > .8) setM(m, 'idle'); break;
        case 'windshell': crouch = Math.min(1, m.t * 3); hide = m.t > .2; if (m.t < dt * 1.5) say(m, 'カチッ', 1); if (m.t > .35) { m.shellT = 18; setM(m, 'shell'); } break;
        case 'shell': crouch = 1; hide = true; if (m.t > 3.2) { say(m, 'ぷはっ', 1); setM(m, 'idle'); } break;
        case 'friend':   // 大ボスは にげない。すわって にこにこ(つぎに くるまで)
          if(hunt)break;
          dizzy = m.t < 2; if (m.t > 2) { crouch = .4; look(2); }
          if (m.t > 2 && !m.saidF) { m.saidF = true; say(m, D.friend, 2.5); X.banner(D.name + 'と なかよく なった！', 3); Sound.happy && Sound.happy(); }
          break;
        case 'flinch': lean = -.3 * Math.max(0, 1 - m.t * 2); if (m.t > .6) setM(m, 'idle'); break;
        case 'tired': sleep = true; if (m.t > 4.5) { say(m, 'むくっ', 1); setM(m, 'idle'); } break;
        case 'weary': dizzy = true; crouch = .5; look(2); if (m.t > 10 && m.fedCd < 50) { m.hp = Math.max(m.hp, m.max * .5); say(m, 'げんき でた！', 1.2); setM(m, 'idle'); } break;
        case 'down':
          dizzy=m.t<.46;if(m.t<1.4){crouch=.95;lean=.27;sleep=!dizzy;}
          if (m.t > 1.4) {   // まいった〜 と森の おくへ にげていく
            const away = tmp2.copy(m.pos).sub(p).setY(0); if (away.lengthSq() < .1) away.set(0, 0, -1); away.normalize();
            m.pos.addScaledVector(away, 7 * dt); m.yaw = Math.atan2(away.x, away.z); walk = 2;
            m.shrink = Math.max(.01, 1 - (m.t - 1.4) / 1.6);
            if (m.t > 3) { m.gone = true; m.parts.root.visible = false; m.shadow.visible = false; m.aggro = false; }
          }
          break;
      }
      if (m.st !== 'down' && m.st !== 'charge' && m.st !== 'lunge') keepIn(m.pos, D.r, true, D.big);
      // 見た目
      if(D.beast){
        if(!m.parts.root.visible)return;
        if(m.parts.waiting){
          const part=g.ForestBeasts?.make(T,D.beastId||m.kind,D);if(!part){m.shadow.visible=false;return;}
          monLayer.remove(m.parts.root);m.parts=part;monLayer.add(part.root);
        }
      } else if(g.Woodland){
        if(!m.parts.root.visible)return;
        // 遠い子は軽い形。境界を行き来しても何度も切り替わらないようにする。
        const low=lite||(!m.aggro&&dist>(m.parts.low?13:17));
        if(m.parts.waiting || low!==m.parts.low || (m.kind==='kinoko'&&!m.parts.kinokoGLB&&g.ForestKinoko?.ready())){
          const old=m.parts;
          m.parts=g.Woodland.make(T,m.kind,D,low);
          m.parts.low=low;
          monLayer.remove(old.root);monLayer.add(m.parts.root);
          if(old.release)old.release();
        }
      }
      const t = performance.now() / 1000, mo = m.parts;
      const floor=bridgeFoot(m.pos.x,m.pos.z);
      mo.root.position.set(m.pos.x, m.y+floor, m.pos.z); mo.root.rotation.y = m.yaw + m.spin;
      {   // 当たった時の ぷるっ(減衰バネ、体積はそのまま)
        const h = Math.min(dt, 1 / 30), w = 23.5; m.sqv += (-w * w * m.sqx - 2 * .43 * w * m.sqv) * h; m.sqx += m.sqv * h;
        const q = Math.max(-.35, Math.min(.4, m.sqx)), b = (D.scale || 1) * (m.shrink == null ? 1 : m.shrink);
        mo.root.scale.set(b / Math.sqrt(1 + q), b * (1 + q), b / Math.sqrt(1 + q));
      }
      mo.body.rotation.set(lean + (sleep ? .1 : 0), 0, shake + (dizzy ? Math.sin(t * 6) * .08 : 0));
      const bob = (mo.mix ? .25 : 1) * (walk ? Math.abs(Math.sin(t * (walk > 1 ? 16 : 9) + m.i)) * .12 : Math.sin(t * 2 + m.i) * .03);
      mo.body.position.y = bob - crouch * (D.big ? .6 : .25) - (sleep ? .25 : 0) + (D.fly && !dizzy && !sleep && m.st !== 'down' && m.st !== 'friend' ? D.fly + Math.sin(t * 2.4 + m.i) * .25 : 0);   // とぶ子は ふわふわ
      if (mo.kit) {   // ドラゴン: とぶ / ほのおを はく / たおれる
        const want = m.st === 'down' ? 'death' : /throw|stomp/.test(m.st) ? 'cast_fireball' : walk || m.st === 'charge' ? 'fly_forward' : 'hover_idle';
        if (mo.kitAnim !== want) { mo.kitAnim = want; mo.kit.setAnimation(want); }
        mo.kit.update(dt);
      }
      if(mo.beast){
        const clip=m.st==='friend'?'cheer':m.st==='down'?'down':/^wind|intro|hunt-wind/.test(m.st)?'guard':walk?'walk':'idle';
        mo.pose(clip,dt*(walk>1?1.68:1));
        if(hunt&&m===hunt.frog)mo.huntPose?.(hunt.phase,hunt.age,Math.max(hunt.flash,hunt.leaf*.56,m.hitFlash),dt);
        if(trail.active)mo.trailPose?.(m.st,m.t,Math.max((m.starJolt||0)/.28,m.hitFlash/.16),dt,walk,m.starOpen>0);
        if(!m.y&&!D.fly)mo.body.position.y*=.26;
        mo.feedback(clip,Math.min(1,m.hitFlash/.13),m.slowT>0,t);
      }
      if (mo.kinokoGLB) {
        const clip=m.st==='friend'?'cheer':m.aggro&&!walk?'guard':walk?'walk':'idle';
        mo.animate(clip,dt);
      }
      if (mo.mix) {   // モデルの うごき: あるく / はしる / たちどまる
        const want = sleep || dizzy || hide ? 'idle' : walk > 1 || m.st === 'charge' ? 'run' : walk ? 'walk' : 'idle', a = mo.acts[want] || mo.acts.idle;
        if (a && mo.curA !== a) { if (mo.curA) mo.curA.fadeOut(.2); a.reset().fadeIn(.2).play(); mo.curA = a; }
        mo.mix.update(dt * (sleep ? .4 : 1));
      }
      if (mo.shield) { mo.shield.visible = hide; if (hide) mo.shield.material.opacity = .22 + .1 * Math.sin(t * 8); }
      mo.body.scale.set(1 + crouch * .12, 1 - crouch * .18 + (sleep ? -.1 : 0), 1 + crouch * .12);
      mo.legs.forEach((l, i) => { if (l.userData.y0 == null) l.userData.y0 = l.position.y; l.position.y = l.userData.y0 + (walk ? Math.max(0, Math.sin(t * (walk > 1 ? 16 : 9) + i * Math.PI)) * .15 : 0); });
      if (mo.arms) mo.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (arms * .9 - .1 + Math.sin(t * 2 + i) * .05); });
      m.spinEyes=Math.max(0,(m.spinEyes||0)-dt);
      dizzy=dizzy||m.spinEyes>0;angry=angry||m.rage&&alive(m);
      if(m.st==='down'&&m.t<1.4){
        mo.legs.forEach(l=>{l.rotation.x=-.82;l.position.y+=.11;});
      }else if(m.st==='down')mo.legs.forEach(l=>l.rotation.x=0);
      const phase=(t+m.i*1.49)%(3.12+m.i%4*.35);
      const closure=Math.max(0, Math.min(1,phase/.063,(.172-phase)/.078));
      mo.eyes.forEach(e=>{e.visible=!dizzy;if(!mo.pose)e.scale.y=sleep||hide||closure>.55?.12:1;});
      if(mo.puff)for(const c of mo.puff){
        c.visible=!!angry&&!dizzy&&!hide&&!sleep&&alive(m);
        if(c.visible)c.scale.set(1.25+.1*Math.cos(t*16),.89,.58);
      }
      if(mo.cheeks)for(const c of mo.cheeks)c.scale.set(angry?1.52:.78,angry?1.28:.51,angry?1.41:.21);
      if(mo.move){
        const sad=m.st==='down'&&m.t<1.4,joy=m.st==='friend'&&!dizzy;
        const bearing=Math.atan2(p.x-m.pos.x,p.z-m.pos.z)-m.yaw;
        const gaze=m.aggro ? Math.sin(bearing) : Math.sin(t*1.21+m.i*.43)*.56;
        const surprise=m.st==='intro'&&m.t<.94;
        mo.move(t+m.i*.54,walk,sad||joy,sad,joy,arms,angry,sleep||hide?1:closure,
                surprise,gaze,world.book?.clock??t);
        if(sad||joy||sleep){
          mo.body.position.y=bob-D.cy*(sad?.17:.11);
          mo.body.rotation.x=joy?-.053:sad?.028:.08;
        }
      }
      if(mo.root.visible&&!(trail.active&&(D.boss||m.kind==='mokodon'||m.kind==='mugitsuno'||m.kind==='kiradora')))effects.peek(m,dist);
      mo.dizzy.forEach(r => { r.visible = dizzy; r.rotation.z = t * 12; r.scale.x=.78+.23*Math.cos(t*13); });
      { const bb = mo.browBase == null ? -.08 : mo.browBase; mo.brows.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (angry ? bb + .25 : bb); }); }
      mo.stars.visible = dizzy; mo.stars.rotation.y = t * 3;
      const fl = m.hitFlash > 0, sl = m.slowT > 0;
      const wf = fl ? Math.min(1, m.hitFlash / .08) : 0;   // 当たった しゅんかん 白く光る
      const rg = !fl && !sl && m.rage && alive(m) ? .14 + .08 * Math.sin(t * 7) : 0;   // おこっている時は すこし あかく
      const kg = !fl && !sl && m.kira ? .22 + .1 * Math.sin(t * 5 + m.i) : 0;            // キラの すがたは きんいろ
      mo.mats.forEach(mt => mt.emissive.setRGB(fl ? .35 + .65 * wf : sl ? .22 : rg + kg, fl ? .3 + .7 * wf : sl ? .08 : rg * .15 + kg * .8, fl ? .3 + .7 * wf : sl ? .3 : rg * .1 + kg * .15));
      if (m.kira) { mo.stars.visible = true; mo.stars.rotation.y = t * 3; }
      m.shadow.position.set(m.pos.x, .015+floor, m.pos.z); m.shadow.scale.setScalar(D.r * 1.19 * (1 - Math.min(.6, m.y / 6)) * (m.shrink||1));
      if (sleep && Math.random() < dt * .8) say(m, 'zzz', 1);
    }

    // ---- 画面(ハート・ねらっている相手・ちず・ボタン・スティック) ----
    let lastVitals='', lastTarget=null;
    function hpUi() {
      const t = alive(A.target) ? A.target : null, box = $('advMon');
      if (t !== lastTarget) { lastTarget = t; box.hidden = !t; if (box.classList) box.classList.toggle('big', !!(t && t.def.big)); if (t) $('advMonName').textContent = (t.strong ? 'つよい ' : t.kira ? 'キラ' : '') + t.def.name + (t.stand && t.def.big ? '（かりの すがた）' : t.def.boss ? '（' + t.def.sub + '）' : ''); }
      if (t) $('advMonHp').style.width = (t.hp / t.max * 100).toFixed(1) + '%';
    }
    function hud() { $('advArea').textContent = area ? area.name : ''; }
    function skillUi() {
      if(trail.active){trail.skillUi();return;}
      const b = $('skillBtn'); if (!b || !P) return;
      const cooling = P.skillCd > 0;
      const txt=bud&&linkHearts?'♥'.repeat(linkHearts)+'♡'.repeat(3-linkHearts):ROLES[roleId].role;
      if($('skillLbl').textContent!==txt)$('skillLbl').textContent=txt;
      b.classList?.toggle('link',!!bud&&linkHearts===3&&!cooling);
      b.style.setProperty('--cd', cooling ? (P.skillCd / ROLES[roleId].cd * 360).toFixed(0) + 'deg' : '0deg');
      // Keep receiving pointer events during cooldown so repeated taps stay on the button.
      const disabled = String(cooling);
      if (b.getAttribute('aria-disabled') !== disabled) b.setAttribute('aria-disabled', disabled);
    }
    function ui(force) {
      if (!P) return;
      const lv=level(), hp=Math.max(0,P.hp), vitals=[hp,P.max,lv.xp].join('/');
      if(force||lastVitals!==vitals){
        lastVitals=vitals;$('advLv').textContent='Lv.'+lv.lv;$('advHpValue').textContent=hp+' / '+P.max;
        const hpBar=$('advHpTrack'),xpBar=$('advXpTrack');
        hpBar.querySelector('i').style.width=100*hp/P.max+'%';hpBar.setAttribute('aria-valuemax',P.max);hpBar.setAttribute('aria-valuenow',hp);
        hpBar.classList.toggle('is-low',hp*3<=P.max);
        xpBar.querySelector('i').style.width=100*lv.progress/lv.max+'%';xpBar.setAttribute('aria-valuemax',lv.max);xpBar.setAttribute('aria-valuenow',lv.progress);
      }
      $('lockBtn').setAttribute('aria-pressed', String(A.lock));
      $('skillLbl').textContent = ROLES[roleId].role; $('skillBtn').style.setProperty('--rc', ROLES[roleId].col);
      const ub = $('useBtn'), sv = X.s();
      if (ub) { const n = (sv.bag.dango || 0) + (sv.bag.kindango || 0); ub.hidden = !n; ub.textContent = 'おだんご ×' + n; }
      lastTarget = undefined; hpUi(); skillUi(); hud();
    }
    A.ui = ui;
    // ちず: ふだんは 左上の小さなボタン。さわると 大きく ひらいて、そのあいだ ぼうけんは 止まる
    function renderRouteMark() {
      const goal = $('routeGoal');
      if (goal) {
        goal.hidden = !A.active || !routeMark;
        goal.textContent = routeMark ? '⚑ ' + routeMark.name : '';
      }
      const box=$('mapRouteChoices'); if(!box)return;
      for(const b of box.querySelectorAll('button[data-mark]'))b.setAttribute('aria-pressed',String(b.dataset.mark===routeMark?.id));
      const clear=$('mapRouteClear'); if(clear)clear.hidden=!routeMark;
    }
    function mapOpen(v) {
      const box = $('mapBig'); if (!box) return;
      if (v && !A.active) return;
      box.hidden = !v; A.paused = !!v; const b = $('mapBtn'); if (b) b.setAttribute('aria-expanded', String(!!v));
      if (v) { stickEnd(); cam.id = null; A.holdAtk = false; A.input.cam = 0; A.input.camY = 0; renderRouteMark(); drawMap(); }
    }
    A.openMap = mapOpen;
    function drawMap(){
      const cv=$('advMapBig'),c=cv?.getContext('2d');if(!c)return;
      const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
      if(!w||!h)return;
      cv.width=Math.round(w*d);cv.height=Math.round(h*d);c.scale(d,d);
      const seen=advData().seen||{},all=AREAS.filter(a=>!a.side),nodes=AREAS.filter(isOpen);
      const p=me.root.position,here=areaAt(p.x,p.z),name=here?.name||'もりの みち';
      $('mapNow').textContent='いまここ　'+name;
      $('mapInfo').textContent=all.filter(a=>seen[a.id]).length+' / '+all.length+' かしょ　'+weather.name;
      $('mapAdvice').textContent=routeMark?'しるし：'+routeMark.name:'✦ は あたらしい いきものの すみか';
      cv.setAttribute('aria-label','いまここ '+name+'。いった ばしょ '+all.filter(a=>seen[a.id]).map(a=>a.name).join('、'));
      const left=Math.min(...nodes.map(a=>a.x-a.r)),right=Math.max(62,...nodes.map(a=>a.x+a.r));
      const top=Math.min(...nodes.map(a=>a.z-a.r)),bottom=Math.max(...nodes.map(a=>a.z+a.r));
      const S=Math.min((w-24)/(right-left),(h-28)/(bottom-top)),stretch=Math.min(1.10,(h-28)/(bottom-top)/S);
      const dense=S<3.9&&all.filter(a=>seen[a.id]).length>=7;
      const sx=dense?Math.min(S*1.56,(w-22)/(right-left)):S;
      const X=x=>w/2+(x-(right+left)/2)*sx,Y=z=>h/2+(z-(top+bottom)/2)*S*stretch;
      const ink='#214e40',paper='#fff9e8',px=X(p.x),py=Y(p.z),fs=dense?(S<2.3?12:13):Math.round(Math.min(17,Math.max(13,w/27)));
      const fill=(col,stroke,n=1.5)=>{c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=n;c.stroke()}};
      function dot(x,y,r,col,b,n,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,7);fill(col,b,n)}
      function line(x,y,u,v,col,n){c.strokeStyle=col;c.lineWidth=n;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
      function text(t,x,y,size,col){c.font='900 '+size+'px sans-serif';c.fillStyle=col;c.fillText(t,x,y)}
      const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#a7d9b3');bg.addColorStop(1,'#d4eaa8');
      c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
      // 常に同じ木立。開いている道だけを描く。
      for(let i=1;i<w*h/1220;i++){
        const x=(i*131.27)%w,y=(i*i*41.71)%h;
        if(i%3){dot(x,y,1.6,'#f8f8b5');dot(x+3,y-3,1,'#ffffec');continue}
        const r=4+i%4;line(x,y,x,y+r,'#809962',2);
        dot(x,y-2,r,'#76b58a',null,0,r*1.18);dot(x-1,y-r,r*.74,'#91ca91');
      }
      const edges=PATHS.filter(pathOpen);
      if(dense)for(const a of nodes)line(X(a.x)-a.r*(sx-S),Y(a.z),X(a.x)+a.r*(sx-S),Y(a.z),'#fff2be',6);
      for(const [color,n] of [['#b59561',3],['#fff2be',0]])for(const [x,z,u,v,r] of edges)line(X(x),Y(z),X(u),Y(v),color,Math.max(5,r*S*1.8)+n);
      const reserved=[],block=(x,y,r)=>reserved.push([x-r,y-r,x+r,y+r]);
      for(const a of nodes){
        const x=X(a.x),y=Y(a.z),r=a.r*S,visited=seen[a.id]||a.side||here===a;
        const hue=({field:'#e6f398',camp:'#ffe4a1',river:'#b5eddd',lake:'#b5eddd',shroom:'#f0c9ea',hana:'#ffd0cc',spring:'#cbebff',deep:'#a6e1ab',windmeadow:'#cee9ab',sunnybank:'#f3df9e'})[a.id]||'#ffdaae';
        dot(x,y+2,r,'#759960',null,0,r*stretch);
        dot(x,y,r,visited?hue:'#a1ce94',visited?'#fff9dc':'#618f64',2,r*stretch);
        if(!visited){text('?',x,y+1,Math.min(25,r*1.55),ink);block(x,y,9)}
      }
      line(X(24.3),Y(-17.5),X(31.7),Y(11.5),'#58b8ce',3*S);
      line(X(24.3),Y(-17.5),X(31.7),Y(11.5),'#94e4ef',1.6*S);
      for(const a of WATER)dot(X(a.x),Y(a.z),a.r*S,'#65c5dc','#d4fcf1',2);
      if(seen.spring)dot(X(-38),Y(-13),3*S,'#59cdda','#fffad5');
      for(const a of nodes.filter(a=>a.side)){
        const x=X(a.x),y=Y(a.z);
        if(world.nooks[a.id]?.ready){dot(x,y,10,'#ffcb46','#935311');text('★',x,y+1,15,'#794710');block(x,y,11)}
        else dot(x,y,3,'#826a44');
      }
      if(!gateOpen()){
        const x=X(0),y=Y(GATE.z);dot(x,y-3,5,'transparent','#68452e',3);c.fillStyle='#835636';c.fillRect(x-8,y-2,16,11);dot(x,y+3,2,paper);block(x,y,10);
      }
      for(const m of mons)if(alive(m)&&!m.temp&&(m.def.boss||m.kind==='mokodon')&&seen[m.home.id]){
        const x=X(m.pos.x),y=Y(m.pos.z);dot(x,y,dense?7:9,'#943e48',paper,2);text('!',x,y+1,dense?12:14,paper);block(x,y,dense?7:10)
      }
      // 絵と名前がお互いを隠さないよう、先に目印の場所を予約。
      block(px,py,17);
      for(const a of nodes){
        if(dense||a.side||!seen[a.id])continue;
        const x=X(a.x),y=Y(a.z),r=a.r*S;
        const dx=here===a?(px>x?-1:1)*Math.min(28,r*.84):0;
        const u=x+dx,v=y-(here===a?Math.min(16,r*.62):Math.min(10,r*.44));
        if(reserved.some(([l,t,h,b])=>u+10>l&&u-10<h&&v+10>t&&v-10<b))continue;
        c.save();c.translate(u,v);const brown='#70462d';
        if(a.id==='shroom'){
          dot(0,4,5,'#fff4cf',brown,1.5,6);
          c.beginPath();c.moveTo(-11,0);c.bezierCurveTo(-10,-15,10,-15,11,0);c.quadraticCurveTo(0,4,-11,0);fill('#f65b43',brown);
          dot(-4,-4,2.5,paper);dot(3,-7,2,paper);dot(7,-2,1.6,paper);
        }else if(a.id==='camp'){
          c.beginPath();c.moveTo(-11,8);c.lineTo(0,-10);c.lineTo(11,8);c.closePath();fill('#ff9c40',brown);
          c.beginPath();c.moveTo(-4,8);c.lineTo(0,-1);c.lineTo(4,8);fill(brown);
          line(0,-10,0,-14,brown,2);line(1,-14,6,-14,'#da3f44',3);
        }else if(['spring','lake','river'].includes(a.id)){
          for(const j of [-4,2]){c.beginPath();c.moveTo(-10,j);c.quadraticCurveTo(-5,j+6,0,j);c.quadraticCurveTo(5,j-6,10,j);c.strokeStyle='#227c9b';c.lineWidth=2.8;c.stroke()}
        }else if(['hana','field'].includes(a.id)){
          for(let i=0;i<6;i++)dot(Math.cos(i*1.047)*6,Math.sin(i*1.047)*6,4,a.id==='hana'?'#ff8ba4':'#fffffb','#af8245',1);
          dot(0,0,4.3,'#ffbc1a',brown,1);
        }else{
          line(0,0,0,9,brown,3);dot(0,-3,8,'#399568','#22573d',1.5,9);dot(-3,-6,3,'#76c875');
        }
        c.restore();block(u,v,10);
      }
      const labels=nodes.filter(a=>!a.side&&(seen[a.id]||a===here)).sort((a,b)=>(b===here)-(a===here)||Math.abs(a.x)-Math.abs(b.x));
      A.mapLabels=labels.length;
      for(const a of labels){
        const x=X(a.x),y=Y(a.z),selected=a===here,t=a.name.replace(/ /g,'');
        c.font='900 '+fs+'px sans-serif';
        const r=c.measureText(t).width/2+(dense?3:6),b=fs*.5+(dense?2:4);
        let best=Infinity,u=x,v=y;
        for(let j=0;j<Math.max(90,h*.32);j+=4)for(let i=0;i<16;i++){
          const angle=i*Math.PI/8-Math.PI/2,l=Math.min(w-r-3,Math.max(r+3,x+j*Math.cos(angle))),k=Math.min(h-b-3,Math.max(b+3,y+j*Math.sin(angle)));
          let cost=Math.hypot(l-x,k-y)+Math.abs(l-x)*.18+Math.max(0,Math.sign(a.x)*(x-l))*.7;
          if(cost>=best)continue;
          for(const [x1,y1,x2,y2] of reserved)cost+=100*Math.max(0,Math.min(l+r+2,x2)-Math.max(l-r-2,x1))*Math.max(0,Math.min(k+b+2,y2)-Math.max(k-b-2,y1));
          if(cost<best){best=cost;u=l;v=k}
        }
        reserved.push([u-r,v-b,u+r,v+b]);
        const dist=Math.hypot(u-x,v-y);if(dist>a.r*S+3)line(x+(u-x)*.24,y+(v-y)*.24,u,v,'#786043',1.5);
        c.beginPath();c.roundRect(u-r,v-b,2*r,2*b,b);fill(selected?'#ae3047':paper,selected?'#fff':'#81734f');
        text(t,u,v+1,fs,selected?'white':ink);
      }
      trail.map(c,X,Y);
      if(routeMark){
        const x=X(routeMark.x),y=Y(routeMark.z);
        dot(x,y,12,'#fff3bc','#915b29',2.4);text('⚑',x,y+1,16,'#654016');
      }
      dot(px,py,15,'#fff','#c7324b',2.5);c.save();c.translate(px,py);c.rotate(Math.atan2(Math.sin(me.root.rotation.y)*sx,-Math.cos(me.root.rotation.y)*S*stretch));
      c.beginPath();c.moveTo(0,-12);c.lineTo(10,9);c.lineTo(0,5);c.lineTo(-10,9);c.closePath();fill('#db2747');c.restore();
    }
    if (typeof addEventListener === 'function') addEventListener('resize', () => { const b = $('mapBig'); if (b && !b.hidden) drawMap(); });

    // スティック: 画面の左側どこでも。さわった所が中心になる
    const stick = {id: null, ox: 0, oy: 0}, cam = {id: null, x: 0, y: 0}, RAD = 56;
    function stickEnd() { stick.id = null; A.input.x = 0; A.input.y = 0; const b = $('stickBase'); if (b) b.classList.remove('on'); }
    function stickMove(x, y) {
      let dx = x - stick.ox, dy = y - stick.oy; const l = Math.hypot(dx, dy); if (l > RAD) { dx *= RAD / l; dy *= RAD / l; }
      A.input.x = dx / RAD; A.input.y = dy / RAD;
      const k = $('stickKnob'); k.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px)';
    }
    A.bindInput = function () {
      const pad = $('advUI');
      // iOS can recognize a rapid second tap as page zoom. Combat buttons
      // already act on pointerdown, so their native touchend is unnecessary.
      pad.querySelector('.abtns').addEventListener('touchend', e => {
        if (e.target.closest('button') && e.cancelable) e.preventDefault();
      }, {passive: false});
      const local = (e) => { const r = pad.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top, w: r.width}; };
      const cf=$('forestCue');
      if(cf){cf.addEventListener('pointerdown',e=>e.stopPropagation());cf.addEventListener('click',helpForest)}
      const goalBtn=$('routeGoal'), routeBox=$('mapRouteChoices');
      if(goalBtn){goalBtn.addEventListener('pointerdown',e=>e.stopPropagation());goalBtn.addEventListener('click',()=>mapOpen(true))}
      if(routeBox){
        for(const id of ROUTE_MARKS){
          const here=AREAS.find(a=>a.id===id);
          const b=document.createElement('button');b.type='button';b.dataset.mark=id;b.textContent=here.name;if(BEAST_GUIDE[id]){b.classList.add('new-beast-stop');b.title=BEAST_GUIDE[id];}
          b.setAttribute('aria-pressed','false');
          b.addEventListener('click',e=>{e.stopPropagation();routeMark=area===here?null:here;renderRouteMark();Sound.pop();mapOpen(false)});
          routeBox.append(b);
        }
        const clear=document.createElement('button');clear.type='button';clear.id='mapRouteClear';clear.hidden=true;clear.textContent='しるしを けす';
        clear.onclick=e=>{e.stopPropagation();routeMark=null;renderRouteMark();drawMap()};routeBox.append(clear);
      }
      const mb = $('mapBtn'), mbig = $('mapBig');
      if (mb) { mb.addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); }); mb.addEventListener('click', () => { Sound.pop(); mapOpen(true); }); }
      if (mbig) { mbig.addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); }); mbig.addEventListener('click', () => { Sound.pop(); mapOpen(false); }); }
      pad.addEventListener('pointerdown', (e) => {
        if (!A.active || A.paused) return; Sound.unlock(); const L = local(e);
        try { pad.setPointerCapture(e.pointerId); } catch (er) {}
        if (L.x < L.w * .45 && stick.id == null) {
          stick.id = e.pointerId; stick.ox = L.x; stick.oy = L.y;
          const b = $('stickBase'); b.style.left = L.x + 'px'; b.style.top = L.y + 'px'; b.classList.add('on'); stickMove(L.x, L.y);
        } else if (cam.id == null) { cam.id = e.pointerId; cam.x = e.clientX; cam.y = e.clientY; }
        e.preventDefault && e.preventDefault();
      });
      pad.addEventListener('pointermove', (e) => {
        if (e.pointerId === stick.id) { const L = local(e); stickMove(L.x, L.y); }
        else if (e.pointerId === cam.id) { A.camDrag(e.clientX - cam.x, e.clientY - cam.y); cam.x = e.clientX; cam.y = e.clientY; }
      });
      const up = (e) => { if (e.pointerId === stick.id) stickEnd(); if (e.pointerId === cam.id) cam.id = null; };
      pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
      const btn = (id, down, upF) => {
        const b = $(id);
        b.addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); e.preventDefault && e.preventDefault(); Sound.unlock(); down(); });
        if (upF) { b.addEventListener('pointerup', upF); b.addEventListener('pointercancel', upF); b.addEventListener('pointerleave', upF); }
        b.addEventListener('click', (e) => { if (e.detail === 0) { down(); if (upF) upF(); } });   // キーボード・読み上げで押した時
      };
      btn('atkBtn', () => { A.holdAtk = true; A.attack(); }, () => { A.holdAtk = false; });
      btn('dodgeBtn', () => A.dodge());
      btn('skillBtn', () => A.skill());
      btn('starSecond', () => trail.fire(2));
      btn('starNova', () => trail.fire(3));
      btn('trailWeapon', () => trail.swap());
      btn('useBtn', () => A.useItem());
      btn('feedBtn', () => A.feed());
      btn('lockBtn', () => A.toggleLock());
      btn('runBtn', () => A.leave());
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('keydown', (e) => { if (!A.active) return; if (A.paused && (e.key || '').toLowerCase() !== 'm' && (e.key || '').toLowerCase() !== 'escape') return; const k = (e.key || '').toLowerCase(); keys[k] = true; if (k === 'j' || k === ' ') { A.holdAtk = true; A.attack(); } if (k === 'k' || k === 'shift') A.dodge(); if (k === 'u') A.skill(); if (k === 'o') trail.fire(2);if(k==='p')trail.fire(3);if(k==='t'&&!e.repeat)trail.swap(); if (k === 'i') A.useItem(); if (k === 'l') A.toggleLock(); if (k === 'm') mapOpen(!A.paused); if (k === 'escape' && A.paused) mapOpen(false); if (/^(arrow|[wasdqejk ])/.test(k)) e.preventDefault && e.preventDefault(); });
        window.addEventListener('keyup', (e) => { const k = (e.key || '').toLowerCase(); keys[k] = false; if (k === 'j' || k === ' ') A.holdAtk = false; });
        window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; A.holdAtk = false; });
        const turn = () => { stickEnd(); cam.id = null; A.holdAtk = false; };   // むきを かえたら スティックを はなす
        let lastW = window.innerWidth || 0; window.addEventListener('orientationchange', turn); window.addEventListener('resize', () => { const w = window.innerWidth || 0; if (Math.abs(w - lastW) > 80) turn(); lastW = w; });
      }
    };
    const keys = {}; let keyUsed = false;
    function keysToInput() {
      const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      const c = (keys.e ? 1 : 0) - (keys.q ? 1 : 0);
      if (x || y || keyUsed) { if (stick.id == null && !padUsed) { const l = Math.hypot(x, y) || 1; A.input.x = x / l; A.input.y = y / l; } keyUsed = !!(x || y); }
      if (!padUsed) A.input.cam = c;
    }
    let padUsed = false; const prevBtn = {};
    function pollPad() {
      const nav = typeof navigator !== 'undefined' ? navigator : null;
      const gp = nav && nav.getGamepads ? Array.from(nav.getGamepads() || []).find(x => x && x.connected) : null;
      if (!gp) { if (padUsed) { padUsed = false; A.input.cam = 0; A.input.camY = 0; if (stick.id == null) { A.input.x = 0; A.input.y = 0; } } return; }
      const ax = (i) => { const v = gp.axes[i] || 0; return Math.abs(v) < .2 ? 0 : v; };
      const pressed = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const edge = (i) => { const p2 = pressed(i), was = prevBtn[i]; prevBtn[i] = p2; return p2 && !was; };
      const mx = ax(0), my = ax(1);
      if (mx || my || padUsed) { padUsed = true; if (stick.id == null) { A.input.x = mx; A.input.y = my; } A.input.cam = ax(2); A.input.camY = ax(3); }
      const atk = pressed(0) || pressed(2) || pressed(7);
      if (atk) { padUsed = true; A.attack(); } A.holdAtk = atk || (A.holdAtk && !padUsed);
      if (edge(1) || edge(6)) { padUsed = true; A.dodge(); }
      if (edge(3)) { padUsed = true; A.skill(); }
      if (edge(2)) { padUsed = true; A.useItem(); }
      if (edge(5) || edge(4)) { padUsed = true; A.toggleLock(); }
      if(edge(12))trail.fire(2);if(edge(13))trail.fire(3);if(edge(14))trail.swap();
      if (edge(9)) A.leave();
    }

    // 出発前: もちものを えらぶ(あいては 森で であう)
    let pickGo = null, pickNo = null, pickBound = false;
    A.openPick = function (onGo, onCancel) {
      if (!pickBound) { pickBound = true; $('pickGo').addEventListener('click', () => pickGo && pickGo()); $('pickNo').addEventListener('click', () => pickNo && pickNo()); }
      const box = $('advPick'), roles = $('pickRoles');
      $('starGear').open=false;
      trail.prepare();
      roles.innerHTML = '';
      let rSel = hasRole(advData().role) ? advData().role : 'power';
      const draw = () => {
        [].slice.call(roles.children).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === rSel)));
        $('pickDesc').textContent = ({power:'わざ１の いりょくが 上がる',heal:'わざ１で たいりょくも ２ 回復',slow:'わざ１で あいてを ゆっくりに',guard:'わざ１で しばらく 守る'})[rSel];
        $('starCharm').textContent=ROLES[rSel].label+'　Lv.'+level().lv;
      };
      Object.keys(ROLES).forEach(id => {
        const r = ROLES[id], b = document.createElement('button'); b.dataset.id = id; b.style.setProperty('--rc', r.col);
        const n = document.createElement('b'); n.textContent = r.label; b.appendChild(n);
        const sm = document.createElement('small'); sm.textContent = hasRole(id) ? r.role : r.role + '・つくると つかえる'; b.appendChild(sm);
        b.disabled = !hasRole(id);
        b.addEventListener('click', () => { if (!hasRole(id)) return; rSel = id; Sound.pop(); draw(); }); roles.appendChild(b);
      });
      const w = advData().wins;
      const wz = WAZA.filter(x => knows(x.id)).map(x => x.name), sv = X.s(), extra = [];
      if (sv.bag.dango || sv.bag.kindango) extra.push('おだんご ' + ((sv.bag.dango || 0) + (sv.bag.kindango || 0)));
      if (sv.bag.omamori) extra.push('おまもり ' + sv.bag.omamori);
      $('pickStyle').textContent = 'たたかいかた: ' + ST.label + (w.kirikabu ? '　・'+MONS.kirikabu.name+'に かった ' + w.kirikabu : w.mokodon ? '　・おくのもりに いける' : '') + (wz.length ? '　・わざ: ' + wz.join('・') : '') + (extra.length ? '　・もっていく: ' + extra.join('・') : '') + (Object.keys(gear().on).length ? '　・そうび: ' + Object.values(gear().on).map(k => Care.ITEMS[k].name).join('・') : '');
      X.showLevel($('pickLevel'));
      pickGo = () => { box.hidden = true; onGo(rSel); };
      pickNo = () => { box.hidden = true; if (onCancel) onCancel(); };
      draw(); box.hidden = false;box.scrollTop=0;
    };
    const trail=g.StarTrail.create({X,A,R,ROLES,advData,gear,bridgeFoot,inside,constrainBridge,gateOpen,
      nearest,alive,aimAt,hitMonster,team,stars,knows,hunterArt,busy,power,size,ui,P:()=>P,W:()=>W,role:()=>roleId,
      buddy:()=>bud,hearts:()=>linkHearts,mons:()=>mons,trip:()=>trip,routeMark:()=>routeMark,lite:()=>lite,
      beforeSight:()=>world.book?.aperture||0,chargeLen:trailChargeLen,
      punch:t=>{perfectT=Math.max(perfectT,t);}});
    A.starActive=()=>trail.active;
    return A;
  }
  g.Adventure = {create, STYLES, ROLES, MONS, AREAS, PATHS, GATE, WAZA};
})(typeof window !== 'undefined' ? window : globalThis);
