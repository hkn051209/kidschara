/* おとも(お供): 森で 好きな食べものを あげて なかよくなる 小さな子。
   なかよし が NEED に なったら なかまになり、ぼうけんに ついてきて てつだう。おうちでも いっしょ。1ぴきずつ つれていく。
   名前は まだ 仮(本人が 名前を きめたら DEFS の name を かえる)。
   保存: s.otomo = {fr: {kind: なかよしの数}, with: いっしょにいる kind か null} */
(function (g) {
  const NEED = 3;
  const DEFS = {
    usagi:{name:'はなうさぎ',likes:'berry',areas:['hana','hill'],help:'flower',h:.96,col:'#fff5df',helpTxt:'おはなを みつけて ときどき はなびらも くれる'},
    ookami:{name:'こもりオオカミ',likes:'bigberry',mon:'ookami',chance:.34,help:'alert',h:.9,col:'#829ab4',helpTxt:'あいてが ちかづくと おしらせする'},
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
  // おとも専用の形がない子は adventure.js のモデルを使う。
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

  // 仲間になった後だけ使う、小さなぬいぐるみのような形。
  function buildPlush(T, kind) {
    const root = new T.Group(), body = new T.Group();
    root.add(body);
    const sphere = new T.SphereGeometry(1, 16, 12);
    const fur = std(T, DEFS[kind].col), cream = std(T, '#ffeacb');
    const dark = std(T, '#41282e'), pink = std(T, '#ef9d9f');
    const blob = (mat, x, y, z, sx, sy, sz) => {
      const mesh = add(T, body, sphere, mat, x, y, z);
      mesh.scale.set(sx, sy, sz);
      return mesh;
    };
    const eyes=[];
    function face(y, z, width) {
      for (const side of [-1, 1]) {
        eyes.push(blob(dark, side * width, y, z, .028, .038, .018));
        blob(cream, side * width - .007, y + .013, z + .013, .009, .009, .006);
        blob(pink, side * (width + .064), y - .05, z - .018, .042, .025, .016);
      }
      const smile = new T.TorusGeometry(.032, .008, 5, 12, Math.PI);
      add(T, body, smile, dark, 0, y - .03, z + .008).rotation.z = Math.PI;
    }

    if(kind==='usagi'||kind==='ookami'){
      const rabbit=kind==='usagi';
      blob(fur,0,.29,-.032,.221,.241,.193);
      blob(cream,0,.24,.102,.141,.15,.082);
      blob(fur,0,.565,.022,.282,.235,.236);
      for(const d of [-1,1]){
        if(rabbit){
          blob(fur,d*.134,.851,-.025,.08,.256,.076).rotation.z=-d*.24;
          blob(pink,d*.134,.859,.009,.053,.197,.055).rotation.z=-d*.24;
        }else{
          add(T,body,new T.ConeGeometry(.139,.276,6),fur,d*.161,.784,-.01).rotation.z=-d*.26;
          add(T,body,new T.ConeGeometry(.082,.158,6),pink,d*.163,.806,.072).rotation.z=-d*.26;
          blob(fur,d*.233,.478,.02,.115,.096,.13);
        }
        blob(fur,d*.124,.082,.085,.093,.078,.12);
        blob(fur,d*.2,.314,.104,.072,.112,.082);
      }
      blob(cream,0,.487,.21,.126,.085,.067);
      blob(rabbit?pink:dark,0,.539,.273,.033,.024,.019);
      blob(fur,.143,.23,-.207,.105,rabbit?.103:.211,.109).rotation.z=-.6;
      face(.57,.252,.11);
      if(rabbit){
        for(let j=0;j<5;j++)blob(pink,.187+.064*Math.cos(j*1.257),.733+.064*Math.sin(j*1.257),.155,.045,.045,.037);
        blob(std(T,'#ffc447'),.187,.733,.175,.049,.049,.032);
      }else blob(std(T,'#ea6040'),0,.366,0,.239,.057,.206);
    }else if (kind === 'kinoko') {
      blob(cream, 0, .31, 0, .24, .25, .21);
      const cap = new T.SphereGeometry(.35, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      add(T, body, cap, fur, 0, .45, 0).scale.y = .93;
      blob(cream, 0, .45, 0, .345, .047, .345);
      for (const [x, y, z, size] of [[-.15, .68, .185, .053], [.16, .64, .22, .06], [0, .768, .081, .065], [-.265, .61, -.14, .044], [.12, .72, -.165, .05]]) {
        blob(cream, x, y, z, size, .019, size);
      }
      for (const side of [-1, 1]) blob(cream, side * .13, .075, .095, .09, .075, .11);
      face(.34, .204, .08);
    } else if (kind === 'risu') {
      blob(fur, .17, .45, -.24, .145, .31, .15).rotation.z = -.36;
      blob(fur, .22, .66, -.28, .17, .18, .15);
      blob(fur, 0, .27, 0, .22, .22, .18);
      blob(cream, 0, .28, .14, .146, .156, .062);
      blob(fur, 0, .54, .045, .243, .198, .205);
      blob(cream, 0, .482, .192, .159, .105, .07);
      for (const side of [-1, 1]) {
        blob(fur, side * .149, .715, .02, .083, .105, .067);
        blob(pink, side * .149, .737, .073, .043, .061, .02);
        blob(fur, side * .103, .069, .09, .08, .069, .093);
      }
      const acorn = std(T, '#895438');
      blob(acorn, 0, .251, .219, .065, .08, .057);
      blob(dark, 0, .301, .219, .069, .026, .06);
      face(.546, .238, .093);
    } else {
      const wool = std(T, '#e7bd8a'), horn = std(T, '#fff0b5');
      blob(wool, 0, .43, -.05, .38, .38, .31);
      for (const side of [-1, 1]) {
        blob(wool, side * .265, .53, -.04, .16, .22, .23);
        blob(wool, side * .178, .71, .012, .175, .19, .205);
        blob(horn, side * .259, .856, .112, .077, .166, .078).rotation.z = -side * .32;
        blob(fur, side * .169, .09, .1, .12, .09, .14);
      }
      blob(wool, 0, .767, .104, .174, .153, .177);
      blob(cream, 0, .467, .21, .273, .225, .145);
      face(.522, .345, .106);
    }

    return {root, body, eyes, legs: [], kind, h: DEFS[kind].h};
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
    B.root.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { if(!B.sharedForest&&!B.kinokoGLB)o.material = o.material.clone(); o.material.emissive.set('#ffcf4a'); o.material.emissiveIntensity = .35; } });
    const st = new T.Group(); st.position.y = B.h * 1.05; B.body.add(st);
    for (let i = 0; i < 4; i++) { const m = add(T, st, new T.OctahedronGeometry(.07, 0), new T.MeshBasicMaterial({color: '#ffe066'}), Math.cos(i * 1.57) * .3, 0, Math.sin(i * 1.57) * .3); m.userData.noLine = true; }
    B.kiraStars = st; B.kira = true;
  }
  // 1ぴきぶん。update(dt, t, moving) で ぴょこぴょこ うごく。hop() で よろこぶ
  function make(T, kind, kira) {
    if(kind==='kinoko'&&g.ForestKinoko){
      const glb=g.ForestKinoko.make(T,DEFS.kinoko.h);
      if(glb){
        let cheer=0;
        if(kira)kiraize(T,glb);
        glb.hop=()=>{cheer=.68};
        glb.update=(dt,t,moving)=>{
          cheer=Math.max(0,cheer-dt);
          glb.animate(cheer>0?'cheer':moving?'walk':'idle',dt);
          if(glb.kiraStars)glb.kiraStars.rotation.y=t*2.5;
        };
        return glb;
      }
    }
    // Use the forest shapes at home for recruitable creatures, rather than giving each a second face.
    // The rabbit is home-only; the mushroom keeps its original fallback while its GLB loads.
    const def=DEFS[kind],forestDef=kind==='usagi'?{name:def.name}:def?.mon&&g.Adventure?.MONS[def.mon];
    if(forestDef&&g.Woodland){
      const h0=def.h||.85,V=g.Woodland.make(T,def.mon||kind,{...forestDef,height:h0,scale:1,big:false,companion:true,fallback:true},true);
      V.kind=kind;V.h=h0;V.sharedForest=true;
      if(kira)kiraize(T,V);
      V.hit=[];V.root.traverse(o=>{if(o.isMesh&&!o.userData.noLine)V.hit.push(o)});
      // Some shapes are lightweight custom meshes; retain clickable geometry in all cases.
      if(!V.hit.length)V.root.traverse(o=>{if(o.isMesh&&o.visible)V.hit.push(o)});
      let cheer=0;
      V.hop=()=>{cheer=.72};
      V.update=(dt,t,moving)=>{
        cheer=Math.max(0,cheer-dt);
        const wave=cheer ? Math.abs(Math.sin((.72-cheer)*12))*.19 : 0;
        V.body.position.y=wave;
        V.move(t,moving?1:0,false,false,cheer>0,0,false,Math.max(0,1-Math.abs((t%3.8)-.10)*12),false,0,t);
        V.body.rotation.z=(moving?.091:.026)*Math.sin(t*(moving?9:2.3));if(V.kiraStars)V.kiraStars.rotation.y=t*2.5;
      };
      return V;
    }
    const plush = kind==='usagi'||kind==='ookami'||kind === 'kinoko' || kind === 'risu' || kind === 'mokodon';
    const B = kind === 'drop' ? buildDrop(T) : kind === 'sheep' ? buildSheep(T) : plush ? buildPlush(T, kind) : buildMon(T, kind);
    if (kira) kiraize(T, B);
    B.hit = []; B.root.traverse(o => { if (o.isMesh) B.hit.push(o); });
    // リスもおともになったらどんぐりを抱く姿のまま。後から姿が変わらないようにする。
    let hopT = 0, blinkT = 2, mv = 0;
    B.hop = () => { hopT = .7; };
    B.update = (dt, t, moving) => {
      const b = B.body;
      if (hopT > 0) hopT -= dt;
      const hop = hopT > 0 ? Math.abs(Math.sin((.7 - hopT) / .7 * Math.PI * 2)) * .35 : 0;
      // あるく うごきは すこしずつ まぜる(とまった しゅんかんに ぴょこっと もどらないように)
      mv += ((moving ? 1 : 0) - mv) * Math.min(1, (dt || 0) * 7);
      const step = Math.abs(Math.sin(t * 9)) * .12 * mv;
      b.position.y = hop + step;
      const sq = kind === 'drop' ? .06 * Math.sin(t * (3 + 6 * mv)) : .03 * Math.sin(t * 2.4);
      b.scale.set(1 + sq, 1 - sq, 1 + sq);
      b.rotation.z = .1 * Math.sin(t * 9) * mv + .04 * Math.sin(t * 1.3) * (1 - mv);
      B.legs.forEach((l, i) => { l.position.y = .1 + .04 * Math.max(0, Math.sin(t * 9 + i * Math.PI)) * mv; });
      if (B.kiraStars) B.kiraStars.rotation.y = t * 2.5;
      if(plush){
        blinkT-=dt;if(blinkT<-.12)blinkT=2+Math.random()*3;
        B.eyes.forEach(e=>e.scale.y=blinkT<0?.005:.038);
      }
      if (kind === 'drop') { blinkT -= dt; const bl = blinkT < 0 ? .15 : 1; if (blinkT < -.12) blinkT = 2 + Math.random() * 3; B.eyes.forEach(e => { e.scale.y = bl; }); }
    };
    return B;
  }

  g.Otomo = {NEED, DEFS, data, friends, make, protos};
})(typeof window !== 'undefined' ? window : globalThis);
