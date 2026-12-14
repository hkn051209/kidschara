/* かぐ・あそびどうぐ: そざいで つくって へやに おく。キャラと おともが かってに つかう。
   ここは かたち(build)と つかいかた(use)だけ。おく場所や ほぞんは main.js。 */
(function (g) {
  // つくるのに いる そざいは care.js の RECIPES。r = ぶつかる はんけい
  const DEFS = {
    caplamp: {name:'きのこの ランプ',r:0.42,desc:'タッチで あかりを つけたり けしたり',kind:'decor'},
    meadowmat: {name:'おはなの ラグ',r:0.64,desc:'ふかふかの おはなで ひとやすみ',kind:'sit'},
    gemclock: {name:'すいしょうの とけい',r:0.43,desc:'いまの じかんを おしえてくれる',kind:'decor'},
    pocketboss: {name:'キリカブンの ぬいぐるみ',r:0.41,desc:'だいすきな 森のボスと あそぶ',kind:'play'},
    slide:     {name: 'すべりだい',     r: 1.05, desc: 'のぼって しゅーっと すべる', kind: 'play'},
    swing:     {name: 'ブランコ',       r: 1.0,  desc: 'ゆらゆら こぐ', kind: 'play'},
    trampoline:{name: 'トランポリン',   r: .95,  desc: 'ぴょんぴょん はねる', kind: 'play'},
    blocks:    {name: 'つみき',         r: .6,   desc: 'たかく つんで あそぶ', kind: 'play'},
    seesaw:    {name: 'シーソー',       r: 1.2,  desc: 'おともと ぎったん ばったん', kind: 'play'},
    bath:      {name: 'おふろ',         r: .95,  desc: 'あわあわの おゆに かたまで つかる', kind: 'bath'},
    toilet:    {name: 'トイレごや',     r: .75,  desc: 'ちいさな こや。なかは ないしょ', kind: 'toilet'},
    otomobed:  {name: 'おともの ベッド', r: .6,   desc: 'おともが まるくなって ねる', kind: 'buddy'},
    stool:     {name: 'きのこの いす',   r: .45,  desc: 'すわって ひとやすみ', kind: 'sit'},
    bench:     {name: 'はなの ベンチ',   r: .8,   desc: 'おともと ならんで すわる', kind: 'sit'}
  };
  const IDS = Object.keys(DEFS);
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const lerp = (a, b, t) => a + (b - a) * t;

  function build(T, id, fav) {
    const root = new T.Group(), P = {};
    const std = (c, r = .8) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const add = (geo, mat, x, y, z, p = root) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const wood = std('#d9a873'), woodD = std('#b98552');
    const favC = fav ? new T.Color(fav) : new T.Color('#ff9fb6');
    const pastel = (c) => std(new T.Color(c).lerp(new T.Color('#ffffff'), .25));
    if (['caplamp','gemclock','meadowmat','pocketboss'].includes(id)){
      const {orb,box,gem,mesh,groupAt}=Wonders.kit(T,root);
      if(id==='caplamp'){
        orb('#95634b',0,.09,0,.33,.096,.33);
        orb('#ffe4b9',0,.43,0,.183,.402,.183);
        P.cap=orb('#e14c4d',0,.768,0,.43,.281,.43);
        for(let i=0;i<8;i++)orb('#fff3b1',.33*Math.cos(i*.785),.929,.33*Math.sin(i*.785),.066,.042,.066);
        P.light=Look.glow(T,'#ffca4e',2.33,.51);P.light.position.y=.83;root.add(P.light);
        P.on=true;P.cap.material.emissive.set('#bc4f16');
      }else if(id==='meadowmat'){
        for(let i=0;i<9;i++)orb(i%3?'#ec92a9':'#ffc1b1',Math.cos(i*.698)*.39,.106,Math.sin(i*.698)*.39,.235,.097,.235);
        orb('#ffd274',0,.141,0,.371,.124,.369);
        for(let i=0;i<12;i++)orb('#fff3bd',Math.cos(i*.524)*.264,.225,Math.sin(i*.524)*.264,.028,.021,.028);
      }else if(id==='gemclock'){
        box('#605876',0,.107,0,.67,.214,.427);
        gem('#60c3c6',0,.564,0,.478,.706,.279);
        for(const i of [-1,1])gem('#b67ade',i*.234,.366,0,.179,.31,.179).rotation.z=-i*.4;
        mesh(new T.TorusGeometry(.257,.027,7,24),'#d58c20',0,.63,.247);
        mesh(new T.CircleGeometry(.26,28),'#fff0d4',0,.63,.25);
        for(let i=0;i<12;i++)orb('#814e27',.217*Math.cos(i*.524),.63+.217*Math.sin(i*.524),.26,.014,.014,.014);
        P.hour=groupAt(0,.63,.27);P.minute=groupAt(0,.63,.281);
        box('#65412d',0,.061,0,.034,.129,.016,P.hour);
        box('#3b8070',0,.086,0,.021,.18,.016,P.minute);
        orb('#d0802b',0,.63,.3,.038,.038,.021);
      }else{
        const q=P.doll=groupAt(0,0,0);
        orb('#855037',0,.34,0,.328,.331,.241,q);orb('#358463',0,.686,0,.36,.291,.286,q);
        orb('#49303a',0,.653,.168,.269,.185,.154,q);
        for(let i=0;i<7;i++)gem('#7cc245',(i-3)*.085,.882+Math.cos(i)*.023,.139,.101,.163,.097,q).rotation.z=(3-i)*.25;
        gem('#ffc04e',0,.867,.274,.064,.106,.04,q);gem('#ffcf56',0,.333,.245,.095,.119,.049,q);
        for(const d of [-1,1]){
          orb('#9a653d',d*.261,.902,0,.074,.229,.072,q).rotation.z=-d*.55;
          orb('!#ffe175',d*.095,.668,.315,.036,.052,.023,q);
          orb('#be7c43',d*.292,.332,.128,.135,.157,.125,q);
          orb('#bf7847',d*.138,.123,.131,.141,.116,.141,q);
        }
      }
    } else if (id === 'slide') {
      // はしご(うしろ) → だい → すべる ところ(まえ)
      [-.32, .32].forEach(x => { const l = add(new T.CylinderGeometry(.05, .05, 1.35, 8), wood, x, .67, -1.0); l.rotation.x = .12; });
      for (let i = 0; i < 4; i++) { const r = add(new T.CylinderGeometry(.035, .035, .64, 6), woodD, 0, .25 + i * .28, -1.0 + Math.sin(.12) * (.25 + i * .28 - .67)); r.rotation.z = Math.PI / 2; }
      add(new T.BoxGeometry(.8, .1, .5), wood, 0, 1.15, -.75);
      [-.36, .36].forEach(x => add(new T.CylinderGeometry(.045, .045, 1.15, 8), woodD, x, .58, -.55));
      const L = Math.hypot(1.85, 1.0), sl = new T.Group(); sl.position.set(0, .65, .37); sl.rotation.x = Math.atan2(1.0, 1.85); root.add(sl);
      add(new T.BoxGeometry(.7, .06, L), pastel(favC), 0, 0, 0, sl);
      [-.37, .37].forEach(x => add(new T.BoxGeometry(.06, .16, L), pastel('#ffd27a'), x, .06, 0, sl));
      add(new T.BoxGeometry(.7, .06, .35), pastel(favC), 0, .03, 1.42);
    } else if (id === 'swing') {
      [-1, 1].forEach(sx => { [-.35, .35].forEach(z => { const l = add(new T.CylinderGeometry(.06, .07, 2.05, 8), wood, sx * .95, 1.0, z * .9); l.rotation.x = -z * .45; }); });
      const top = add(new T.CylinderGeometry(.07, .07, 2.05, 10), woodD, 0, 1.95, 0); top.rotation.z = Math.PI / 2;
      const piv = new T.Group(); piv.position.set(0, 1.92, 0); root.add(piv); P.piv = piv;
      [-.32, .32].forEach(x => add(new T.CylinderGeometry(.015, .015, 1.45, 5), std('#8a6a4e'), x, -.72, 0, piv));
      add(new T.BoxGeometry(.75, .07, .35), pastel(favC), 0, -1.45, 0, piv);
    } else if (id === 'trampoline') {
      add(new T.CylinderGeometry(.9, .9, .1, 32), pastel('#9ad0f5'), 0, .32, 0);
      const bed = add(new T.CylinderGeometry(.72, .72, .03, 32), std('#5a6f8c', .9), 0, .38, 0); P.bed = bed;
      const rim = add(new T.TorusGeometry(.86, .07, 8, 32), pastel(favC), 0, .38, 0); rim.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new T.CylinderGeometry(.05, .05, .34, 6), std('#c8c8d0'), Math.cos(a) * .8, .16, Math.sin(a) * .8); }
    } else if (id === 'blocks') {
      const cols = ['#ff9fb6', '#ffd27a', '#9ad0f5', '#a8e08a', '#c9a4f2'];
      P.blocks = [];
      for (let i = 0; i < 5; i++) {
        const b = add(new T.BoxGeometry(.24, .24, .24), pastel(cols[i]), 0, 0, 0);
        const home = new T.Vector3((i % 3 - 1) * .3 + (i > 2 ? .15 : 0), .12, i > 2 ? .28 : 0), ry = i * .5;
        b.position.copy(home); b.rotation.y = ry; P.blocks.push({m: b, home, ry});
      }
      P.ball = add(new T.SphereGeometry(.13, 14, 10), pastel(favC), -.35, .13, .3);
    } else if (id === 'seesaw') {
      const base = add(new T.CylinderGeometry(.16, .22, .42, 3), wood, 0, .21, 0); base.rotation.y = Math.PI / 6; base.rotation.z = Math.PI / 2;
      const piv = new T.Group(); piv.position.set(0, .44, 0); root.add(piv); P.piv = piv;
      add(new T.BoxGeometry(.3, .06, 2.4), pastel(favC), 0, 0, 0, piv);
      [-1, 1].forEach(e => { const h = add(new T.CylinderGeometry(.03, .03, .26, 6), woodD, 0, .14, e * .95, piv); h.rotation.z = Math.PI / 2; add(new T.CylinderGeometry(.03, .03, .2, 6), woodD, 0, .07, e * .95, piv).position.x = 0; });
    } else if (id === 'bath') {
      const tub = new T.Group(); root.add(tub);
      const wall = add(new T.CylinderGeometry(.85, .75, .6, 36, 1, true), std('#ffffff', .4), 0, .3, 0, tub); wall.material.side = T.DoubleSide; wall.scale.z = .7;
      const lip = add(new T.TorusGeometry(.85, .06, 8, 36), std('#ffffff', .4), 0, .6, 0, tub); lip.rotation.x = Math.PI / 2; lip.scale.y = .7;
      add(new T.CylinderGeometry(.75, .75, .04, 36), std('#e8f4ff'), 0, .06, 0, tub).scale.z = .7;
      const water = add(new T.CylinderGeometry(.82, .82, .02, 36), new T.MeshStandardMaterial({color: '#9fdcff', roughness: .15, transparent: true, opacity: .82}), 0, .48, 0, tub); water.scale.z = .7; P.water = water;
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => add(new T.SphereGeometry(.08, 10, 8), pastel('#ffd27a'), sx * .55, .05, sz * .38)));
      P.foam = [];
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = .45 + (i % 3) * .12; const f = add(new T.SphereGeometry(.09 + (i % 4) * .03, 10, 8), std('#ffffff', .3), Math.cos(a) * r, .5, Math.sin(a) * r * .7, tub); f.scale.y = .6; P.foam.push(f); }
      const duck = new T.Group(); duck.position.set(.35, .5, -.1); tub.add(duck); P.duck = duck;
      add(new T.SphereGeometry(.09, 12, 8), std('#ffd84a', .5), 0, .04, 0, duck); add(new T.SphereGeometry(.06, 12, 8), std('#ffd84a', .5), .05, .12, 0, duck); add(new T.ConeGeometry(.025, .06, 6), std('#ff9a3c'), .12, .12, 0, duck).rotation.z = -Math.PI / 2;
    } else if (id === 'toilet') {
      // ちいさな こや。ドアは まえ(+z)。なかは 見せない(ふさいだ 箱)
      add(new T.BoxGeometry(1.05, 1.45, 1.0), std('#e7c08f'), 0, .73, 0);
      const roof = add(new T.ConeGeometry(.92, .55, 4), std('#c96f5a'), 0, 1.72, 0); roof.rotation.y = Math.PI / 4;
      add(new T.BoxGeometry(.62, 1.1, .03), std('#5a4030'), 0, .56, .505);   // ドアの おく(くらい)
      const hinge = new T.Group(); hinge.position.set(-.31, 0, .52); root.add(hinge); P.door = hinge;
      add(new T.BoxGeometry(.62, 1.1, .05), pastel(favC), .31, .56, 0, hinge);
      const moon = add(new T.TorusGeometry(.08, .025, 6, 12, Math.PI * 1.3), std('#fff4c8'), .31, .9, .03, hinge); moon.rotation.z = .6;
      add(new T.SphereGeometry(.035, 8, 6), std('#ffd27a'), .55, .55, .04, hinge);
    } else if (id === 'otomobed') {
      add(new T.CylinderGeometry(.58, .62, .16, 28), pastel(favC), 0, .08, 0);
      const rim = add(new T.TorusGeometry(.5, .12, 10, 28), pastel('#ffffff'), 0, .2, 0); rim.rotation.x = Math.PI / 2;
      add(new T.CylinderGeometry(.46, .46, .06, 28), std('#fff3e2'), 0, .18, 0);
    } else if (id === 'stool') {
      add(new T.CylinderGeometry(.13, .17, .4, 12), std('#f3e4cc'), 0, .2, 0);
      const cap = add(new T.SphereGeometry(.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e46a5e', .6), 0, .36, 0); cap.scale.y = .45;
      for (let i = 0; i < 5; i++) { const a = i * 1.26; add(new T.SphereGeometry(.05, 8, 6), std('#fff6ea'), Math.cos(a) * .2, .48, Math.sin(a) * .2).scale.y = .4; }
    } else if (id === 'bench') {
      add(new T.BoxGeometry(1.5, .08, .45), wood, 0, .42, 0);
      add(new T.BoxGeometry(1.5, .32, .06), wood, 0, .72, -.22).rotation.x = -.12;
      [-.62, .62].forEach(x => [-.16, .16].forEach(z => add(new T.CylinderGeometry(.04, .04, .42, 6), woodD, x, .21, z)));
      const cols = ['#ff9fb6', '#ffd27a', '#c9a4f2', '#ffffff'];
      for (let i = 0; i < 7; i++) add(new T.SphereGeometry(.06, 8, 6), std(cols[i % 4], .6), -.66 + i * .22, .9 + (i % 2) * .04, -.24);
    }
    root.userData.furn = id;
    return {id, root, P, r: DEFS[id].r};
  }

  // つかう: 近くまで あるいてから start。step(dt) が true を かえしたら おわり。
  // ctx = {T, me(root を うごかす), buddy(いれば), h(キャラの せたけ), fx(t: 'say'|'sound'|'sparks'|'hearts'|'bubbles', v)}
  const APPROACH = {slide: [0, -1.45], swing: [0, 1.15], trampoline: [0, 1.25], blocks: [0, .75], seesaw: [.55, 1.35], bath: [0, 1.05], toilet: [0, 1.1], stool: [0, .55], bench: [-.3, .95], otomobed: [0, .9]};
  function approachXZ(id, x, z, ry) { const a = APPROACH[id] || [0, 1], c = Math.cos(ry || 0), sn = Math.sin(ry || 0); return [x + a[0] * c + a[1] * sn, z - a[0] * sn + a[1] * c]; }
  function approach(T, F) { const a = APPROACH[F.id] || [0, 1]; return F.root.localToWorld(new T.Vector3(a[0], 0, a[1])).setY(0); }

  function start(T, F, ctx) {
    const R = ctx.me.root, W = (x, y, z) => F.root.localToWorld(new T.Vector3(x, y, z));
    const yaw0 = F.root.rotation.y, face = (a) => { R.rotation.y = yaw0 + a; };
    const u = {t: 0, F, done: false, exit: null, kind: DEFS[F.id].kind};
    const h = ctx.h || 1, fx = ctx.fx || (() => {});
    let said = 0;
    const once = (k, fn) => { if (!(said & k)) { said |= k; fn(); } };
    if(F.id==='meadowmat'){
      u.dur=5.1;u.exit=W(0,0,.9);
      u.step=t=>{
        const w=Math.min(1,t/.48,(u.dur-t)/.48);face(0);
        R.position.copy(W(0,.247*w+.19*Math.sin(w*Math.PI),.91*(1-w)));
        ctx.me.setState(w===1?'sit':'idle');
        if(w===1)once(1,()=>{fx('say','ふかふか〜');fx('hearts',2);});
      };
    }else if(F.id==='caplamp'||F.id==='gemclock'||F.id==='pocketboss'){
      u.dur=2.2;u.exit=W(0,0,.92);
      u.step=t=>{
        face(Math.PI);
        once(1,()=>{
          if(F.id==='caplamp'){
            F.P.on=!F.P.on;F.P.light.visible=F.P.on;F.P.cap.material.emissiveIntensity=F.P.on?1:0;
            fx('say',F.P.on?'ぽっ！':'おやすみ');fx('sound','pop');
          }else if(F.id==='gemclock'){
            const time=new Date();fx('say',time.getHours()+'じ '+time.getMinutes()+'ふん！');fx('sound','happy');
          }else{ctx.me.doAct('happy');fx('hearts',3);fx('say','ぎゅ〜っ！');}
        });
        if(F.P.doll){F.P.doll.position.y=Math.abs(Math.sin(t*5))*.165;F.P.doll.rotation.z=.24*Math.sin(t*7);}
      };
      u.end=()=>{if(F.P.doll){F.P.doll.position.y=0;F.P.doll.rotation.z=0;}};
    }else if (F.id === 'slide') {
      u.dur = 3.4; u.exit = W(0, 0, 1.9);
      u.step = (t) => {
        if (t < 1.3) { const k = ease(t / 1.3); R.position.copy(W(0, lerp(0, 1.2, k), lerp(-1.25, -.82, k))); face(0); ctx.me.setState('walk'); }
        else if (t < 1.7) { R.position.copy(W(0, 1.2, -.75)); face(0); ctx.me.setState('idle'); once(1, () => fx('say', 'いくよ〜')); }
        else if (t < 2.5) { const k = (t - 1.7) / .8, kk = k * k; R.position.copy(W(0, lerp(1.2, .12, kk), lerp(-.75, 1.45, kk))); once(2, () => { fx('sound', 'whee'); ctx.me.doAct('happy', .9); }); }
        else { const k = ease((t - 2.5) / .9); R.position.copy(W(0, lerp(.12, 0, Math.min(1, k * 2)), lerp(1.45, 1.9, k))); once(4, () => { fx('say', 'しゅーっ！'); fx('sparks', 5); }); }
      };
    } else if (F.id === 'swing') {
      u.dur = 6; u.exit = W(0, 0, 1.15);
      const seat = (a) => { F.P.piv.rotation.x = a; const p = new T.Vector3(0, -1.42, 0).applyAxisAngle(new T.Vector3(1, 0, 0), a); return W(p.x, 1.92 + p.y, p.z); };
      u.step = (t) => {
        const amp = .55 * ease(t / 1.2) * (1 - ease((t - 4.8) / 1.2)), a = amp * Math.sin(t * 2.6);
        R.position.copy(seat(a)); R.position.y -= .05; face(0); ctx.me.setState('idle');
        once(1, () => fx('say', 'ゆーら ゆーら'));
        if (t > 2.5) once(2, () => { fx('hearts', 1); fx('sound', 'happy'); });
      };
      u.end = () => { F.P.piv.rotation.x = 0; };
    } else if (F.id === 'trampoline') {
      u.dur = 4.6; u.exit = W(0, 0, 1.3);
      u.step = (t) => {
        face(0);
        if (t < .5) { const k = ease(t / .5); R.position.copy(W(0, .4 + Math.sin(k * Math.PI) * .5, lerp(1.2, 0, k))); }
        else if (t < 4.0) { const q = (t - .5) / .62, ph = q % 1, hop = Math.sin(ph * Math.PI) * (.6 + .25 * Math.min(1, q / 2)); R.position.copy(W(0, .4 + hop, 0)); F.P.bed.scale.set(1, 1, 1); F.P.bed.position.y = .38 - (hop < .08 ? (.08 - hop) * 1.2 : 0); if (ph < .1) once(1 << (2 + Math.floor(q)), () => fx('sound', 'boing')); if (q > 2) once(2, () => { ctx.me.doAct('spin', .8); fx('say', 'ぴょーん！'); }); }
        else { const k = ease((t - 4.0) / .6); R.position.copy(W(0, .4 * (1 - k) + Math.sin(k * Math.PI) * .4, lerp(0, 1.3, k))); }
      };
      u.end = () => { F.P.bed.position.y = .38; };
    } else if (F.id === 'blocks') {
      u.dur = 5.2; u.exit = null;
      R.position.copy(W(0, 0, .75)); face(Math.PI);
      const B = F.P.blocks;
      u.step = (t) => {
        B.forEach((b, i) => {
          const t0 = .3 + i * .55, k = ease((t - t0) / .4), fall = ease((t - 4.3) / .6);
          const top = new T.Vector3(0, .12 + i * .25, 0);
          b.m.position.lerpVectors(b.home, top, k * (1 - fall));
          b.m.position.y += Math.sin(Math.min(1, Math.max(0, (t - t0) / .4)) * Math.PI) * .25 * (1 - fall);
          b.m.rotation.y = lerp(b.ry, 0, k * (1 - fall));
          if (t > t0 && t < t0 + .1) once(1 << i, () => fx('sound', 'pop'));
        });
        if (t > 3.2) once(64, () => { ctx.me.doAct('happy'); fx('say', 'たかーい！'); fx('sparks', 4); });
        if (t > 4.3) once(128, () => { fx('say', 'がらがら〜', 1.2); fx('sound', 'giggle'); });
      };
      u.end = () => B.forEach(b => { b.m.position.copy(b.home); b.m.rotation.y = b.ry; });
    } else if (F.id === 'seesaw') {
      const bud = ctx.buddy;
      u.dur = 6; u.exit = W(.6, 0, 1.4);
      u.step = (t) => {
        const amp = .22 * ease(t / .8) * (1 - ease((t - 5.2) / .8)), a = amp * Math.sin(t * 2.4);
        F.P.piv.rotation.x = a;
        const end = (e) => { const p = new T.Vector3(0, .1, e * 1.0).applyAxisAngle(new T.Vector3(1, 0, 0), a); return W(p.x, .44 + p.y, p.z); };
        R.position.copy(end(1)); R.position.y -= .02; face(Math.PI); ctx.me.setState('idle');
        if (bud) { bud.root.position.copy(end(-1)); bud.root.rotation.y = yaw0; }
        once(1, () => fx('say', bud ? 'ぎったん ばったん' : 'ぎったん…'));
        if (t > 3) once(2, () => { fx('hearts', 1); if (bud && bud.hop) bud.hop(); });
      };
      u.end = () => { F.P.piv.rotation.x = 0; };
      u.holdsBuddy = !!bud;
    } else if (F.id === 'bath') {
      u.dur = 6.5; u.exit = W(0, 0, 1.05);
      const sink = .5 - h * .72;   // かたが おゆの すぐ 上
      u.step = (t) => {
        face(0);
        if (t < .8) { const k = ease(t / .8); R.position.copy(W(0, Math.sin(k * Math.PI) * .45 + lerp(0, sink, k * k), lerp(.95, 0, k))); }
        else if (t < 5.6) { R.position.copy(W(0, sink + Math.sin(t * 2) * .02, 0)); once(1, () => { fx('sound', 'splash'); fx('say', 'ぽかぽか〜', 2.4); fx('bubbles', 14); }); if (t > 3.2) once(2, () => { fx('bubbles', 10); fx('hearts', 1); }); }
        else { const k = ease((t - 5.6) / .9); R.position.copy(W(0, lerp(sink, 0, Math.min(1, k * 1.6)) + Math.sin(k * Math.PI) * .4, lerp(0, 1.05, k))); }
        F.P.duck.position.x = .35 * Math.cos(t * .7); F.P.duck.position.z = -.2 * Math.sin(t * .7); F.P.duck.rotation.y = -t * .7;
      };
    } else if (F.id === 'toilet') {
      u.dur = 5.4; u.exit = W(0, 0, 1.1);
      u.step = (t) => {
        const door = t < .5 ? ease(t / .5) : t < 1.3 ? 1 : t < 1.7 ? 1 - ease((t - 1.3) / .4) : t < 3.9 ? 0 : t < 4.3 ? ease((t - 3.9) / .4) : t < 4.9 ? 1 : 1 - ease((t - 4.9) / .4);
        F.P.door.rotation.y = -1.7 * door;
        if (t < .5) { R.position.copy(W(0, 0, 1.0)); face(Math.PI); }
        else if (t < 1.3) { const k = ease((t - .5) / .8); R.position.copy(W(0, 0, lerp(1.0, .1, k))); face(Math.PI); ctx.me.setState('walk'); }
        else if (t < 4.3) { R.visible = false; ctx.me.setState('idle'); if (t > 2.4) once(1, () => fx('say', '…♪', 1.2)); }
        else { R.visible = true; const k = ease((t - 4.3) / .6); R.position.copy(W(0, 0, lerp(.1, 1.1, k))); face(0); ctx.me.setState(k < 1 ? 'walk' : 'idle'); once(2, () => { fx('say', 'すっきり！'); fx('sparks', 3); }); }
      };
      u.end = () => { F.P.door.rotation.y = 0; R.visible = true; };
    } else if (F.id === 'stool' || F.id === 'bench') {
      const sx = F.id === 'bench' ? -.32 : 0, sy = F.id === 'bench' ? .46 : .44, bud = F.id === 'bench' ? ctx.buddy : null;
      u.dur = 6; u.exit = W(sx, 0, .6);
      u.step = (t) => {
        face(0);
        if (t < .45) { const k = ease(t / .45); R.position.copy(W(sx, Math.sin(k * Math.PI) * .25 + sy * k, lerp(.45, .02, k))); }
        else if (t < 5.5) { R.position.copy(W(sx, sy, .02)); ctx.me.setState('sit'); once(1, () => fx('say', bud ? 'いっしょに ひとやすみ' : 'ふぅ〜', 1.8)); if (t > 3) once(2, () => fx('hearts', 1)); }
        else { const k = ease((t - 5.5) / .5); R.position.copy(W(sx, sy * (1 - k) + Math.sin(k * Math.PI) * .2, lerp(.02, .6, k))); }
        if (bud) { bud.root.position.copy(W(.36, .44, 0)); bud.root.rotation.y = yaw0; }
      };
      u.holdsBuddy = !!bud;
    } else { u.dur = .1; u.step = () => {}; }
    return u;
  }

  // おともの ねる場所(ベッドの まんなか)
  function nest(T, F) { return F.root.localToWorld(new T.Vector3(0, .17, 0)); }

  g.Furn = {DEFS, IDS, build, start, approach, approachXZ, nest};
})(typeof window !== 'undefined' ? window : globalThis);
