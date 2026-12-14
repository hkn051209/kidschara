/* おうち: まるいラグの部屋。ベッド・ごはん皿・ドア・たな。持ち帰ったものはかざりとして並ぶ。 */
(function (g) {
  function build(T, chara) {
    const grp = new T.Group();
    const fav = new T.Color(chara.color || '#7fcfb4');
    const std = (c, r = .85) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const add = (geo, mat, x, y, z, parent = grp) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    // 床と壁
    const floor = add(new T.PlaneGeometry(14, 14), std('#d9b98c'), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
    // もくめと織り目。ラグに板の継ぎ目が透けないよう、線は床の絵に描く。
    const texture = (n,draw) => {
      const c=document.createElement('canvas');c.width=c.height=n;
      const pen=c.getContext('2d');if(pen)draw(pen,n);
      const m=new T.CanvasTexture(c); m.encoding=T.sRGBEncoding;m.anisotropy=2;return m;
    };
    let seed=23474;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const wood=texture(1024,(ctx,n)=>{
      ctx.fillStyle='#ac673f';ctx.fillRect(0,0,n,n);
      for(let i=0;i<22;i++){
        const w=n/22,x=i*w;
        for(let y=-rand()*215;y<n;){
          const h=150+rand()*166;
          const wash=ctx.createLinearGradient(x,0,x+w,0);
          wash.addColorStop(0,'#ecad78');wash.addColorStop(.06,'#e3a573');
          wash.addColorStop(.89,['#d8905f','#d9946b','#d59261','#dfa373'][(rand()*4)|0]);wash.addColorStop(1,'#bd7c52');
          ctx.fillStyle=wash;ctx.fillRect(x,y,w-1.3,h-1.2);
          for(let k=0;k<13;k++){
            const q=x+w*(.1+rand()*.8);
            ctx.lineWidth=rand()*1.6+.4;ctx.strokeStyle=rand()<.5?'#86462723':'#fff6bd2e';ctx.beginPath();ctx.moveTo(q,y+4);
            ctx.bezierCurveTo(q-6,y+.36*h,q+6,y+.67*h,q,y+h-4);ctx.stroke();
          }
          y+=h;
        }
      }
    });
    const rug = add(new T.CircleGeometry(3.1, 72),std('#ffffff'),0,.008,.2);rug.rotation.x=-Math.PI/2;
    rug.material.map=texture(768,(ctx,n)=>{
      ctx.fillStyle='#9fd8f0';ctx.fillRect(0,0,n,n);
      ctx.translate(n/2,n/2);
      const band=(r,w,color,dash=[])=>{ctx.beginPath();ctx.setLineDash(dash);ctx.arc(0,0,r,0,Math.PI*2);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();};
      band(376,20,'#56a3bf');band(357,7,'#dff7fa');band(321,3,'#ecffff',[6,4]);
      for(let i=0;i<52;i++){
        ctx.rotate(Math.PI/26);ctx.fillStyle=i%2?'#e8fbff':'#78bedc';ctx.beginPath();
        ctx.moveTo(0,326);ctx.lineTo(6,338);ctx.lineTo(0,349);ctx.lineTo(-6,338);ctx.fill();
      }
      const d=ctx.getImageData(0,0,n,n);
      for(let i=0;i<d.data.length;i+=4){const v=(rand()-.5)*35;for(let j=0;j<3;j++)d.data[i+j]+=v;}
      ctx.putImageData(d,0,0);
    });
    const trim=std('#ac6543'),pine=std('#d49967'),white=std('#fff6dc'),glaze=std('#7bc3b7');
    // 柔らかい接地影
    const aoMap=texture(128,(c,n)=>{const g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#5a301b77');g.addColorStop(.7,'#5a301b55');g.addColorStop(1,'#5a301b00');c.fillStyle=g;c.fillRect(0,0,n,n);});
    for(const [x,z,w,h] of [[0,.2,7.1,7.1],[-3.3,-2.6,3,2.86],[2.2,1.4,.95,.92]]){
      const sh=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false}),x,x===0?.004:.009,z);sh.rotation.x=-Math.PI/2;
    }
    // すきまがあれば出す、若葉のクッション。持ち物や家具の枠は使わない。
    const cushion=new T.Group();grp.add(cushion);
    const seam=std('#ffde88'),fabric=std('#5ab7a4'),stitched=std('#fff2bd');
    const pad=(m,x,y,z,w,h,d)=>{
      const q=add(new T.SphereGeometry(1,16,10),m,x,y,z,cushion);
      q.scale.set(w,h,d);q.userData.noLine=true;return q;
    };
    pad(fabric,0,.115,0,.627,.126,.554);
    pad(seam,0,.109,0,.642,.043,.567);
    pad(fabric,0,.176,0,.587,.105,.513);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      pad(stitched,.145*Math.sin(a),.267,.145*Math.cos(a),.075,.023,.133).rotation.y=a;
    }
    pad(seam,0,.269,0,.076,.034,.076);
    const shade=add(new T.PlaneGeometry(1.52,1.33),new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false}),0,.012,0,cushion);shade.rotation.x=-Math.PI/2;
    const wallMat = std('#fbf3e6');
    add(new T.PlaneGeometry(14, 5), wallMat, 0, 2.5, -4.2);
    const lw = add(new T.PlaneGeometry(14, 5), wallMat, -5.2, 2.5, 0); lw.rotation.y = Math.PI / 2;
    const rw=add(new T.PlaneGeometry(14,5),wallMat,5.2,2.5,0);rw.rotation.y=-Math.PI/2;
    add(new T.BoxGeometry(.06,.25,14), std('#c9a77e'),5.17,.12,0);
    const base = add(new T.BoxGeometry(14, .25, .06), std('#c9a77e'), 0, .12, -4.17);
    const base2 = add(new T.BoxGeometry(.06, .25, 14), std('#c9a77e'), -5.17, .12, 0);
    // まど(そとの空)
    const win = new T.Group(); win.position.set(-1.30, 2.16, -4.16); grp.add(win);
    const glass=texture(256,(pen,n)=>{
      const sky=pen.createLinearGradient(0,0,0,n);sky.addColorStop(0,'#80cef7');sky.addColorStop(.8,'#f4fbf7');
      pen.fillStyle=sky;pen.fillRect(0,0,n,n);
      for(const [x,y,r,c] of [[196,62,29,'#fff6b0'],[56,85,20,'white'],[32,100,14,'white'],[76,99,15,'white'],[20,334,167,'#b6df90'],[221,390,208,'#8bcc78']]){
        pen.fillStyle=c;pen.beginPath();pen.arc(x,y,r,0,6.29);pen.fill();
      }
    });
    const folds=[],pane=add(new T.PlaneGeometry(1.9,1.4),new T.MeshBasicMaterial({map:glass,toneMapped:false}),0,0,.005,win);
    add(new T.BoxGeometry(2.45,.11,.39),pine,0,-.8,.12,win);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++) {
        const fold=add(new T.CylinderGeometry(.115,.071,1.72,10),i%2?std('#8ed8c5'):glaze,side*(.96+i*.102),-.03,.13,win);
        fold.rotation.z=side*.055;folds.push(fold);
      }
      add(new T.BoxGeometry(.52,.115,.21),white,side*1.13,-.24,.15,win);
    }
    const fr = std('#ffffff', .6);
    [[0, .72, 2.06, .1], [0, -.72, 2.06, .1], [-1, 0, .1, 1.54], [1, 0, .1, 1.54], [0, 0, .06, 1.4], [0, 0, 1.9, .06]].forEach(([x, y, w, h]) => add(new T.BoxGeometry(w, h, .06), fr, x, y, .03, win));
    // ドア(おでかけ)
    const door = new T.Group(); door.position.set(2.6, 0, -4.15); grp.add(door);
    const dmat = std('#a35c37', .7);
    const dp = add(new T.BoxGeometry(1.3, 2.1, .08), dmat, 0, 1.05, 0, door);
    const dt = add(new T.CircleGeometry(.65, 24, 0, Math.PI), dmat, 0, 2.1, .041, door);
    const dt2 = add(new T.CircleGeometry(.65, 24, 0, Math.PI), dmat, 0, 2.1, -.041, door); dt2.rotation.y = Math.PI;
    add(new T.SphereGeometry(.07, 12, 8), std('#f2c14e', .3), .42, 1.05, .08, door);
    const sign = add(new T.CircleGeometry(.22, 20), std(fav.clone().lerp(new T.Color('#ffffff'), .25)), 0, 1.75, .05, door);
    // ドアの木枠・小窓
    add(new T.TorusGeometry(.695,.068,8,32,Math.PI),trim,0,2.1,.04,door);
    for(const s of [-1,1]) {
      add(new T.BoxGeometry(.12,2.1,.105),trim,s*.699,1.05,.035,door);
      add(new T.BoxGeometry(.04,1.03,.04),pine,s*.45,.75,.062,door);
    }
    for(const y of [.22,1.265])add(new T.BoxGeometry(.94,.05,.047),pine,0,y,.062,door);
    add(new T.TorusGeometry(.237,.04,7,28),pine,0,1.75,.08,door);
    add(new T.BoxGeometry(.038,.4,.035),white,0,1.75,.087,door);
    add(new T.BoxGeometry(.4,.038,.035),white,0,1.75,.087,door);
    // すみに飾る小さな鉢
    const pot=add(new T.CylinderGeometry(.26,.18,.37,16),std('#db7754'),-3.25,.19,-3.85);
    add(new T.CylinderGeometry(.28,.28,.084,16),white,0,.155,0,pot);
    for(let i=0;i<8;i++){
      const a=i*2.4,r=.13+.1*(i%2);
      const leaf=add(new T.SphereGeometry(1,10,7),std(i%2?'#539e71':'#96bf5c'),r*Math.sin(a),.47+.06*(i%3),r*Math.cos(a),pot);
      leaf.scale.set(.125,.38,.1);leaf.rotation.set(.51+i*.053,a,0,'YXZ');
    }
    // ベッド(ねる)
    const bed = new T.Group(); bed.position.set(-3.3, 0, -2.6); grp.add(bed);
    const bedHit = [];
    function buildBed(style) {
      bed.children.slice().forEach(c => { bed.remove(c); c.geometry.dispose(); (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose()); });
      const W = new T.Color('#ffffff'), sp = (r, c, x, y, z, sx, sy, sz) => { const m = add(new T.SphereGeometry(r, 18, 12), std(c), x, y, z, bed); m.scale.set(sx, sy, sz); return m; };
      if (style === 'leaf') {          // こけの ベッド: まるい こけの おふとんと はっぱ
        sp(1.1, '#9fcf7f', 0, .14, 0, 1, .3, 1); sp(.85, '#b9dfa0', 0, .3, 0, 1, .12, 1);
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = add(new T.SphereGeometry(.34, 12, 8), std(i % 2 ? '#7fbf6a' : '#8fcd78'), Math.cos(a) * 1.05, .12, Math.sin(a) * 1.05, bed); l.scale.set(1, .18, .55); l.rotation.y = -a; }
        sp(.28, '#d9f0c6', -.52, .42, 0, .8, .5, 1.5);
      } else if (style === 'cloud') {  // くもの ベッド: しろい まるが あつまった ふわふわ
        [[0, .2, 0, .75], [.6, .2, .3, .5], [-.55, .2, .35, .5], [.5, .2, -.4, .52], [-.45, .2, -.45, .5], [0, .22, .6, .45], [0, .22, -.62, .45]].forEach(([x, y, z, r]) => sp(r, '#ffffff', x, y, z, 1, .42, 1));
        sp(.7, '#eef6ff', 0, .3, 0, 1.2, .14, 1.2); sp(.28, '#ffffff', -.52, .44, 0, .8, .5, 1.5);
        sp(.08, fav.clone().lerp(W, .3), .75, .38, .45, 1, 1, 1); sp(.06, fav.clone().lerp(W, .3), .85, .36, -.3, 1, 1, 1);
      } else {
        add(new T.CylinderGeometry(1.05, 1.15, .32, 36), std(fav.clone().multiplyScalar(.9)), 0, .16, 0, bed);
        add(new T.CylinderGeometry(.82, .82, .1, 36), std(fav.clone().lerp(W, .55)), 0, .33, 0, bed);
        const roll=add(new T.TorusGeometry(.94,.2,10,40),std('#71cfc1'),0,.3,0,bed);roll.rotation.x=Math.PI/2;
        sp(.28, '#ffffff', -.52, .42, 0, .8, .5, 1.5);   // よこむきに ねるので まくらは 左
        if (style === 'canopy') {      // てんがいつき: 4ほんの はしらと やねの ぬの
          const post = std('#e7cfa6', .6);
          [[.78, .78], [.78, -.78], [-.78, .78], [-.78, -.78]].forEach(([x, z]) => add(new T.CylinderGeometry(.05, .05, 2.3, 10), post, x, 1.15, z, bed));
          const roof = add(new T.ConeGeometry(1.25, .55, 4, 1, true), std(fav.clone().lerp(W, .6)), 0, 2.55, 0, bed); roof.rotation.y = Math.PI / 4; roof.material.side = T.DoubleSide;
          for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; sp(.09, i % 2 ? '#ffffff' : fav.clone().lerp(W, .3), Math.cos(a) * 1.02, 2.27, Math.sin(a) * 1.02, 1, 1, 1); }
          [[1, 0], [0, 1], [0, -1]].forEach(([x, z]) => { const c = add(new T.PlaneGeometry(.5, 1.6), new T.MeshStandardMaterial({color: fav.clone().lerp(W, .7), transparent: true, opacity: .55, side: T.DoubleSide, roughness: .9}), x * .82, 1.5, z * .82, bed); c.rotation.y = x ? Math.PI / 2 : 0; if (x) c.position.z = .55; else c.position.x = .55; });
        }
      }
      bedHit.length = 0; bed.children.forEach(c => bedHit.push(c));
    }
    buildBed('round');
    // ごはん皿
    const bowl = new T.Group(); bowl.position.set(2.2, 0, 1.4); grp.add(bowl);
    add(new T.CylinderGeometry(.34, .24, .16, 24, 1, true), std('#ffffff', .4), 0, .08, 0, bowl).material.side = T.DoubleSide;
    add(new T.CylinderGeometry(.24, .24, .02, 24), std('#f3ece2'), 0, .01, 0, bowl);
    const rim=add(new T.TorusGeometry(.336,.03,7,28),white,0,.16,0,bowl);rim.rotation.x=Math.PI/2;
    const stripe=add(new T.TorusGeometry(.295,.022,7,28),glaze,0,.09,0,bowl);stripe.rotation.x=Math.PI/2;
    // たな
    const shelf = add(new T.BoxGeometry(2.1, .08, .42), std('#c9a77e'), .75, 1.45, -3.95);   // ドアに かからない ように ひだりへ
    [[-1, 1.1], [1, 1.1]].forEach(([x]) => add(new T.BoxGeometry(.06, .3, .3), std('#c9a77e'), .75 + x * .85, 1.3, -3.98));
    // かざりの置き場所(たなの上4つ・左の壁ぎわ4つ・右手前4つ)
    const slots = [];
    for (let i = 0; i < 4; i++) slots.push(new T.Vector3(.05 + i * .53, 1.49, -3.9));
    for (let i = 0; i < 4; i++) slots.push(new T.Vector3(-4.7, 0, -1 + i * .85));
    for (let i = 0; i < 4; i++) slots.push(new T.Vector3(4.2 - i * .1, 0, -2.6 + i * 1.05));
    const decorGrp = new T.Group(); grp.add(decorGrp);
    const lamp = new T.PointLight(0xffd9a0, 0, 6); lamp.position.set(-3.3, 1.6, -2.2); grp.add(lamp);
    // かべがみ・ゆかの きせかえ(look: {wall, floor})。もようは canvas で かいて くりかえす
    let bedStyle = 'round';
    function setLook(look) {
      const b = BEDS.find(x => x.id === (look && look.bed)) || BEDS[0];
      if (b.id !== bedStyle) { bedStyle = b.id; buildBed(b.id); }
      const w = WALLS.find(x => x.id === (look && look.wall)) || WALLS[1], f = FLOORS.find(x => x.id === (look && look.floor)) || FLOORS[0];
      const put = (mat, def, kind, rx, ry) => {
        if (mat.map) { if(mat.map!==wood)mat.map.dispose(); mat.map = null; }
        if(kind==='floor' && def.id==='wood'){mat.color.set('#ffffff');mat.map=wood;mat.needsUpdate=true;return;}
        if (def.plain) mat.color.set(def.plain === 'fav' ? soft(fav, .5) : def.plain);
        else { mat.color.set('#ffffff'); mat.map = paint(T, kind, def.id, fav, rx, ry); }
        mat.needsUpdate = true;
      };
      put(wallMat, w, 'wall', 5.6, 2); put(floor.material, f, 'floor', 7, 7);

      return {wall: w.id, floor: f.id, bed: b.id};
    }
    const roomTick=g.Wonders.room(T,grp,win,pane,folds);
    const restX=folds.map(o=>o.position.x);let openTime=-100,lastTick=0;
    function animate(t,...args){
      const night=roomTick(t,...args);lastTick=t;
      const f=Math.max(0,Math.min(1,t-openTime,8-t+openTime));
      folds.forEach((o,i)=>o.position.x=restX[i]+Math.sign(restX[i])*.27*f);
      return night;
    }
    return {group: grp,animate,openCurtain(){openTime=lastTick},cushion, floor, rug, door, bed, bowl, decorGrp, slots, lamp, setLook,
            doorHit: [dp, dt, sign], bedHit, bounds: {minX: -4.4, maxX: 4.2, minZ: -3.3, maxZ: 3.2},
            bedPos: new T.Vector3(-3.3, .38, -2.6), bowlPos: new T.Vector3(2.2, 0, 1.4), doorPos: new T.Vector3(2.6, 0, -3.2)};
  }
  // ---- かべがみ と ゆか ----
  const WALLS = [
    {id: 'cream', name: 'もとの かべ', plain: '#fbf3e6'},
    {id: 'sprig', name: '小さな おはな'},
    {id: 'fav', name: 'すきな いろ', plain: 'fav'},
    {id: 'dots', name: 'みずたま'},
    {id: 'stripe', name: 'しましま'},
    {id: 'star', name: 'おほしさま', cost: {stone: 2, fluff: 1}},
    {id: 'leaf', name: 'はっぱ', cost: {moss: 2, donguri: 2}},
    {id: 'cloud', name: 'くもと そら', cost: {cloud: 2, fluff: 1}}
  ];
  const FLOORS = [
    {id: 'wood', name: 'もくめ', plain: '#d9b98c'},
    {id: 'carpet', name: 'ふかふか'},
    {id: 'tile', name: 'タイル'},
    {id: 'grass', name: 'しばふ', cost: {moss: 2, kasa: 1}},
    {id: 'pastel', name: 'パステル', cost: {petal: 2, flower: 2}}
  ];
  // ベッドの かたち(cost が ある ものは かりの そざいで ふやす)
  const BEDS = [
    {id: 'round', name: 'まるい ベッド'},
    {id: 'leaf', name: 'こけの ベッド'},
    {id: 'canopy', name: 'てんがいつき', cost: {fur: 3, petal: 1}},
    {id: 'cloud', name: 'くもの ベッド', cost: {cloud: 3, fluff: 2}}
  ];
  const soft = (c, k) => '#' + c.clone().lerp(new (c.constructor)('#ffffff'), k).getHexString();
  function draw(ctx, kind, id, fav, S) {
    const F = soft(fav, .55), F2 = soft(fav, .28), F3 = soft(fav, .1);
    const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const bg = c => { ctx.fillStyle = c; ctx.fillRect(0, 0, S, S); };
    const star = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); };
    const leaf = (x, y, r, a, c) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * .7, 0, 0, r); ctx.quadraticCurveTo(-r * .7, 0, 0, -r); ctx.fill(); ctx.restore(); };
    if (kind === 'wall') {
      if (id==='sprig'){
        bg('#fff2d9');
        for(let i=0;i<4;i++)for(let j=0;j<4;j++){
          const x=S*(i+.36+(j%2)*.36)/4,y=S*(j+.44)/4;
          leaf(x-S*.023,y+S*.035,.027*S,-1.12,'#93c490');
          leaf(x+S*.018,y+S*.036,.022*S,.89,'#83b691');
          for(let k=0;k<5;k++)dot(x+S*.018*Math.cos(k*1.257),y+S*.018*Math.sin(k*1.257),.014*S,(i+j)%2?'#f6ab90':'#f9c15c');
          dot(x,y,.011*S,'#fff9eb');
        }
      }else if (id === 'dots') { bg(F); [[.25, .25], [.75, .75], [.75, .25], [.25, .75]].forEach(([x, y], i) => dot(x * S, y * S, S * (i < 2 ? .07 : .045), i < 2 ? '#ffffff' : F2)); }
      else if (id === 'stripe') { bg('#f6e7d2'); ctx.fillStyle = F; ctx.fillRect(0, 0, S * .5, S); ctx.fillStyle = F2; ctx.fillRect(S * .5 - 3, 0, 6, S); }
      else if (id === 'star') { bg('#e9e4fb'); star(S * .28, S * .3, S * .09, '#fff3b0'); star(S * .74, S * .7, S * .07, '#ffffff'); dot(S * .78, S * .2, S * .02, '#fff3b0'); dot(S * .2, S * .78, S * .02, '#ffffff'); }
      else if (id === 'leaf') { bg('#eef8e8'); leaf(S * .27, S * .3, S * .12, .6, '#b9dfa4'); leaf(S * .73, S * .72, S * .1, -.5, '#a6d49a'); dot(S * .75, S * .25, S * .03, F2); dot(S * .22, S * .8, S * .025, '#ffffff'); }
      else if (id === 'cloud') { bg('#dff0fb'); [[.3, .32, .1], [.42, .3, .12], [.52, .34, .09]].forEach(([x, y, r]) => dot(x * S, y * S, r * S, '#ffffff')); [[.72, .78, .07], [.8, .76, .08], [.87, .8, .06]].forEach(([x, y, r]) => dot(x * S, y * S, r * S, '#ffffff')); }
    } else {
      if (id === 'carpet') { bg(F); for (let i = 0; i < 160; i++) dot(((i * 37) % 97) / 97 * S, ((i * 61) % 89) / 89 * S, S * .012, i % 2 ? F2 : '#ffffff'); }
      else if (id === 'tile') { bg('#f6e7d2'); ctx.fillStyle = F; ctx.fillRect(0, 0, S / 2, S / 2); ctx.fillRect(S / 2, S / 2, S / 2, S / 2); ctx.fillStyle = 'rgba(160,130,100,.25)'; ctx.fillRect(0, 0, S, 3); ctx.fillRect(0, S / 2 - 1, S, 3); ctx.fillRect(0, 0, 3, S); ctx.fillRect(S / 2 - 1, 0, 3, S); }
      else if (id === 'grass') { bg('#cfe8b4'); for (let i = 0; i < 40; i++) leaf(((i * 37) % 97) / 97 * S, ((i * 53) % 89) / 89 * S, S * .035, i, i % 2 ? '#b6db97' : '#e0f0c8'); dot(S * .3, S * .4, S * .025, '#ffffff'); dot(S * .7, S * .8, S * .025, F3); }
      else if (id === 'pastel') { const cs = [F, '#fff4c9', '#dff0fb', '#e9e4fb']; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], i) => { ctx.fillStyle = cs[i]; ctx.fillRect(x * S / 2, y * S / 2, S / 2, S / 2); }); }
    }
  }
  function paint(T, kind, id, fav, rx, ry) {
    const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const ctx = cv.getContext && cv.getContext('2d'); if (ctx) draw(ctx, kind, id, fav, S);
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(rx, ry); tex.anisotropy = 4;
    return tex;
  }
  // 見本の えのぐ(メニューの まるい ボタン用)
  function swatch(kind, id, fav) {
    const d = (kind === 'wall' ? WALLS : FLOORS).find(x => x.id === id);
    if (kind === 'bed') return {color: id === 'leaf' ? '#a9d68c' : id === 'cloud' ? '#ffffff' : id === 'canopy' ? soft(fav, .55) : soft(fav, .2)};
    if (d && d.plain) return {color: d.plain === 'fav' ? soft(fav, .5) : d.plain};
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const ctx = cv.getContext && cv.getContext('2d'); if (!ctx || !cv.toDataURL) return {color: '#ffffff'};
    draw(ctx, kind, id, fav, 64); return {image: cv.toDataURL()};
  }
  // 持ち帰ったものの小さな模型
  function decorMesh(T, kind, seed) {
    const g2 = new T.Group();
    const std = (c, r = .7) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const rnd = (n) => { const x = Math.sin(seed * 91.7 + n * 13.1) * 43758.5; return x - Math.floor(x); };
    if (kind === 'flower') {
      const pot = new T.Mesh(new T.CylinderGeometry(.13, .1, .18, 16), std('#d98b5f')); pot.position.y = .09; g2.add(pot);
      const cols = ['#ff8fb1', '#ffd166', '#a78bfa', '#ff9f68', '#7cc6fe'];
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + rnd(1), h = .32 + rnd(i + 2) * .14;
        const st = new T.Mesh(new T.CylinderGeometry(.012, .012, h, 5), std('#6aa84f')); st.position.set(Math.cos(a) * .05, .18 + h / 2, Math.sin(a) * .05); g2.add(st);
        const fl = new T.Mesh(new T.SphereGeometry(.06, 10, 8), std(cols[Math.floor(rnd(i + 7) * cols.length)])); fl.position.set(Math.cos(a) * .05, .18 + h, Math.sin(a) * .05); fl.scale.set(1, .6, 1); g2.add(fl);
      }
    } else if (kind === 'stone') {
      const cols = ['#9be7ff', '#c9b6ff', '#ffc6e0', '#b8f2c8'];
      const s = new T.Mesh(new T.OctahedronGeometry(.13, 0), new T.MeshStandardMaterial({color: cols[Math.floor(rnd(3) * 4)], roughness: .15, metalness: .1, emissive: cols[Math.floor(rnd(3) * 4)], emissiveIntensity: .25}));
      s.position.y = .13; s.scale.set(1, 1.3, 1); s.rotation.y = rnd(4) * 3; g2.add(s); g2.userData.spin = s;
    } else if (kind === 'fluff') {
      const jar = new T.Mesh(new T.CylinderGeometry(.16, .16, .34, 20), new T.MeshStandardMaterial({color: '#dff3ff', roughness: .1, transparent: true, opacity: .35, depthWrite: false}));
      jar.position.y = .17; g2.add(jar);
      const lid = new T.Mesh(new T.CylinderGeometry(.17, .17, .05, 20), std('#c9a77e')); lid.position.y = .36; g2.add(lid);
      const f = new T.Mesh(new T.SphereGeometry(.09, 14, 10), new T.MeshStandardMaterial({color: '#fffaf0', emissive: '#fff2b0', emissiveIntensity: .5, roughness: 1}));
      f.position.y = .16; g2.add(f); g2.userData.bob = f;
    } else if (kind === 'fur') {
      const cush = new T.Mesh(new T.CylinderGeometry(.17, .19, .07, 18), std('#c86f7a')); cush.position.y = .035; g2.add(cush);
      for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.SphereGeometry(.07, 10, 8), std('#e6c9a3', 1)); b.position.set(Math.cos(i * 1.26) * .07, .12 + (i % 2) * .03, Math.sin(i * 1.26) * .07); g2.add(b); }
    } else if (kind === 'horn') {
      const base = new T.Mesh(new T.CylinderGeometry(.12, .14, .06, 16), std('#7d5636')); base.position.y = .03; g2.add(base);
      const h = new T.Mesh(new T.ConeGeometry(.06, .3, 12), new T.MeshStandardMaterial({color: '#f3e6cf', roughness: .35, emissive: '#fff2d0', emissiveIntensity: .15})); h.position.y = .21; h.rotation.z = .2; g2.add(h);
    } else if (kind === 'goldleaf') {
      const st = new T.Mesh(new T.CylinderGeometry(.015, .02, .24, 6), std('#7d5636')); st.position.y = .12; g2.add(st);
      const l = new T.Mesh(new T.SphereGeometry(.13, 14, 10), new T.MeshStandardMaterial({color: '#f2c14e', roughness: .25, metalness: .4, emissive: '#f2c14e', emissiveIntensity: .3}));
      l.scale.set(1, .22, .6); l.position.y = .3; l.rotation.z = .5; g2.add(l); g2.userData.spin = l;
    }
    return g2;
  }
  g.Home = {build, decorMesh, WALLS, FLOORS, BEDS, swatch};
})(typeof window !== 'undefined' ? window : globalThis);
