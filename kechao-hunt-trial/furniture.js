/* かぐ・あそびどうぐ: そざいで つくって へやに おく。キャラと おともが かってに つかう。
   ここは かたち(build)と つかいかた(use)だけ。おく場所や ほぞんは main.js。 */
(function (g) {
  // つくるのに いる そざいは care.js の RECIPES。r = ぶつかる はんけい
  const DEFS = {
    caplamp: {name:'クチキバネの ランプ',r:0.42,desc:'はねの あかりを つけたり けしたり',kind:'decor'},
    meadowmat: {name:'ワタマユの はなラグ',r:0.64,desc:'ふんわりした まゆの おはなで ひとやすみ',kind:'sit'},
    gemclock: {name:'ミズカガミの とけい',r:0.43,desc:'みずいろの とけいが じかんを おしえるよ',kind:'decor'},
    pocketboss: {name:'フタツメクラゲの ぬいぐるみ',r:0.41,desc:'ぎゅっとすると、ゆらゆら ゆれるよ',kind:'play'},
    slide:     {name: 'すべりだい',     r: 1.05, desc: 'のぼって しゅーっと すべる', kind: 'play'},
    swing:     {name: 'ブランコ',       r: 1.0,  desc: 'ゆらゆら こぐ', kind: 'play'},
    trampoline:{name: 'トランポリン',   r: .95,  desc: 'ぴょんぴょん はねる', kind: 'play'},
    blocks:    {name: 'つみき',         r: .6,   desc: 'たかく つんで あそぶ', kind: 'play'},
    seesaw:    {name: 'シーソー',       r: 1.2,  desc: 'おともと ぎったん ばったん', kind: 'play'},
    bath:      {name: 'おふろ',         r: .95,  desc: 'あわあわの おゆに かたまで つかる', kind: 'bath'},
    toilet:    {name: 'トイレごや',     r: .75,  desc: 'ちいさな こや。なかは ないしょ', kind: 'toilet'},
    otomobed:  {name: 'おともの ベッド', r: .6,   desc: 'おともが まるくなって ねる', kind: 'buddy'},
    stool:     {name: 'きのこの いす',   r: .45,  desc: 'すわって ひとやすみ', kind: 'sit'},
    bench:     {name: 'はなの ベンチ',   r: .8,   desc: 'おともと ならんで すわる', kind: 'sit'},
    starlamp: {name: 'おやすみの ほしランプ', r: 0.4, desc: 'ほしの あかりを つけたり けしたり', kind: 'decor'},
    cloudpillow: {name: 'くもの まくら', r: 0.59, desc: 'ふわんと しずむ まくらで ひとやすみ', kind: 'sit'},
    bookshelf: {name: 'おやすみの えほんだな', r: 0.6, desc: 'どんな おはなしが とびだすかな？', kind: 'decor'},
    pinwheel: {name: 'にじの かざぐるま', r: 0.43, desc: 'くるくる まわして かぜあそび', kind: 'play'},
    logseat: {name: 'もりの きりかぶ', r: 0.47, desc: 'ちょこんと すわって ひとやすみ', kind: 'sit'},
    gemstand: {name: 'ほうせきの てんじだい', r: 0.46, desc: 'きらきら うかぶ ほうせきを ながめよう', kind: 'decor'}
  };
  const IDS = Object.keys(DEFS);
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const lerp = (a, b, t) => a + (b - a) * t;

  function build(T, id, fav) {
    const root = new T.Group(), P = {};
    const std = (c, r = .8) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
    const add = (geo, mat, x, y, z, p = root) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const wood = std('#d7925c'), woodD = std('#865039');
    const favC = fav ? new T.Color(fav) : new T.Color('#f8a88f');
    const pastel = (c) => std(new T.Color(c).lerp(new T.Color('#fff0cb'), .14));
    // 木のおもちゃの面取り。着座・着地の位置、ぶつかる範囲は変えない。
    const mint=std('#599d83'),milk=std('#fff0cb'),melon=std('#f59267'),gold=std('#ffbf50');
    const K=g.Wonders.kit(T,root);
    function toy(w,h,d){
      const a=w/2,b=h/2,r=Math.min(a*.4,b*.5,.067),bevel=Math.min(.016,r*.37,d*.19);
      const q=new T.Shape();
      q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);
      q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);
      q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);
      return new T.ExtrudeGeometry(q,{depth:d-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:3}).center().scale(w/(w+2*bevel),h/(h+2*bevel),1);
    }
    function bloom(x,y,z,r,par=root,c=milk){
      for(let i=0;i<5;i++){const a=i*Math.PI*.4;
        K.orb(c,x+r*.57*Math.sin(a),y+r*.57*Math.cos(a),z,r*.35,r*.51,r*.21,par).rotation.z=-a;
      }
      K.orb(gold,x,y,z+r*.113,r*.37,r*.37,r*.23,par);
    }
    function hoop(r,y,depth,col,zScale=1,par=root){
      const q=add(new T.TorusGeometry(r,depth,7,28),col,0,y,0,par);
      q.scale.y=zScale;q.rotation.x=Math.PI/2;return q;
    }
    if (['caplamp','gemclock','meadowmat','pocketboss'].includes(id)){
      const {orb,box,gem,mesh,groupAt}=K;
      // 共通の半径、座る高さ、時計の針やタップ用の P は旧家具と同じ。
      // 模様・羽・タッセルはまとめて描画して、小さな家具を並べても重くしない。
      if(id==='caplamp'){
        // クチキバネ：きのこの台に留まった、あめ色の羽の明かり。
        orb(woodD,0,.069,0,.279,.071,.244);hoop(.223,.104,.018,gold,.85);
        orb(milk,0,.244,0,.093,.179,.095);
        orb('#a74c29',0,.342,0,.221,.068,.158);
        const wings=[];
        for (const i of [-1,1]){
          wings.push(['#773e30',i*.204,.706,-.003,.147,.285,.075,-i*.57],
            ['#eeac56',i*.195,.69,.029,.12,.243,.066,-i*.57],
            ['#ffda8c',i*.196,.703,.072,.059,.187,.034,-i*.63],
            ['#b94b23',i*.204,.529,0,.189,.115,.069,-i*.12],
            ['#ff8126',i*.21,.511,.048,.158,.077,.055,-i*.17],
            ['#fff1ad',i*.282,.521,.098,.031,.031,.013],
            ['#6e422b',i*.058,.913,.042,.014,.121,.014,-i*.56],
            ['#e59b53',i*.12,1.01,.042,.025,.028,.024]);
        }
        g.Wonders.bunch(T,root,wings);
        P.cap=orb('#ffcf6c',0,.616,.083,.105,.251,.111);
        hoop(.096,.465,.018,woodD).position.z=.083;
        P.light=Look.glow(T,'#ffbe36',1.88,.6);P.light.position.set(0,.638,.17);root.add(P.light);
        P.on=true;P.cap.material.emissive.set('#e3691b');
      }else if(id==='meadowmat'){
        // ワタマユ：やわらかいわたを束ねた八重の花。
        const petals=[];
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5, x=Math.cos(a), z=Math.sin(a);
          petals.push([i%2?'#e68557':'#f3b368',.411*x,.062,.411*z,.205,.062,.205],
            [i%2?'#fff3d2':'#ffe5af',.385*x,.122,.385*z,.207,.088,.207],
            ['#de783c',.292*x,.207,.292*z,.025,.017,.025]);
        }
        g.Wonders.bunch(T,root,petals);
        orb('#f3aa4f',0,.14,0,.354,.105,.354);hoop(.321,.176,.011,woodD);
        for(const i of [-1,1]){
          orb('#5a3425',i*.095,.233,.071,.021,.017,.046);
          orb('#e6694a',i*.165,.219,.112,.052,.012,.025);
        }
        orb('#eb733f',0,.228,.155,.042,.012,.031);
      }else if(id==='gemclock'){
        // ミズカガミ：波のように広がるひれと、光を映すしずく。
        add(toy(.636,.14,.365),woodD,0,.07,0);add(toy(.564,.048,.329),gold,0,.153,0);
        orb('#246d89',0,.44,0,.295,.315,.157);
        for(const i of [-1,1]){
          orb('#529eb6',i*.265,.433,-.025,.137,.254,.098).rotation.z=-i*.355;
          gem('#88dfe5',i*.341,.545,.035,.072,.174,.052).rotation.z=-i*.39;
          orb('#edf9fc',i*.35,.413,.06,.021,.024,.018);
          orb('#79cdd2',i*.1,.722,.005,.096,.079,.072);
        }
        gem('#58b5c1',0,.796,0,.072,.141,.082);
        mesh(new T.TorusGeometry(.223,.024,7,24),'#e8b04c',0,.449,.151);
        mesh(new T.CircleGeometry(.222,28),'#ecfbf9',0,.449,.152);
        const ticks=[];
        for(let i=0;i<12;i++){
          const r=i%3?.012:.021;
          ticks.push([i%3?'#346177':'#ba6229',.182*Math.cos(i*Math.PI/6),.449+.182*Math.sin(i*Math.PI/6),.159,r,r,.009]);
        }
        g.Wonders.bunch(T,root,ticks);
        P.hour=groupAt(0,.449,.172);P.minute=groupAt(0,.449,.192);
        box('#6c3927',0,.052,0,.03,.121,.016,P.hour);
        box('#155470',0,.072,0,.017,.164,.016,P.minute);
        orb('#db8b29',0,.449,.208,.027,.027,.015);
      }else{
        // フタツメクラゲ：すみれ色の綿を入れた三つの房、二つの水色ボタン。
        const q=P.doll=groupAt(0,0,0);
        const trim=[];
        for(let i=-1;i<=1;i++){
          const z=i?-.07:.139;
          trim.push(['#86416a',i*.15,.283,z,.04,.217,.04,i*.191],
            ['#a95f8f',i*.179,.106,z,.103,.105,.098],
            ['#c483ac',i*.179+.042,.088,z+.055,.056,.067,.055],
            ['#d597b5',i*.179-.038,.109,z+.062,.049,.075,.047]);
        }
        orb('#75385c',0,.431,0,.227,.191,.211,q);
        for(const i of [-1,1]){
          orb('#432f46',i*.083,.431,.177,.083,.086,.05,q);
          orb('!#64e3da',i*.083,.432,.208,.058,.061,.035,q);
          orb('!#f9fcf4',i*.083-.018,.454,.239,.014,.017,.009,q);
        }
        orb('#f8bd73',0,.56,0,.397,.083,.382,q);
        orb('#bd5571',0,.603,0,.378,.163,.364,q);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
          trim.push(['#fcc171',x*.319,.565,z*.307,.084,.043,.079]);
          if(i%2===1)trim.push(['#ffe2a0',x*.255,.722,z*.247,.043,.023,.044]);
        }
        g.Wonders.bunch(T,q,trim);
      }
    } else if(id === 'starlamp') {
      // 木の台に、星形のすりガラス。光のスプライトはタップ判定から除く。
      K.orb(woodD,0,.075,0,.286,.075,.26);hoop(.236,.096,.025,gold,.9);
      add(new T.CylinderGeometry(.053,.081,.35,10),wood,0,.258,0);
      for(const i of [-1,1])K.orb(mint,i*.119,.235,.018,.148,.061,.057).rotation.z=i*.47;
      const shape=new T.Shape();
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,r=i%2?.199:.337;
        shape[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
      }
      shape.closePath();
      const star=new T.ExtrudeGeometry(shape,{depth:.098,bevelSize:.038,bevelThickness:.049,bevelSegments:3});
      P.cap=add(star,std('#ffc655'),0,.666,-.049);
      P.cap.material.emissive.set('#ed8b27');P.on=true;
      for(const i of [-1,1]){
        K.orb('#643425',i*.081,.68,.101,.019,.029,.009);
        K.orb('#ef7a59',i*.124,.624,.101,.034,.016,.009);
      }
      K.mesh(new T.TorusGeometry(.041,.009,6,12,Math.PI),'#643425',0,.65,.103).rotation.z=Math.PI;
      P.light=Look.glow(T,'#ffd15d',1.97,.47);
      P.light.position.set(0,.694,-.135);P.light.raycast=()=>{};root.add(P.light);
    } else if(id === 'cloudpillow'){
      // 中央の座面と縁のふくらみを一緒にわずかに沈ませる。
      const pillow=P.pillow=K.groupAt(0,0,0);
      K.orb('#9ca6e0',0,.102,0,.52,.102,.397,pillow);
      K.orb('#e9f6ff',0,.195,0,.493,.139,.369,pillow);
      const fleece=[];
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        fleece.push([i%2?'#eef8ff':'#c8e2fd',.41*Math.cos(a),.168,.293*Math.sin(a),.151,.121,.141]);
      }
      g.Wonders.bunch(T,pillow,fleece);
      for(const i of [-1,1]){
        K.orb('#574571',i*.122,.192,.421,.04,.013,.015,pillow).rotation.z=i*.13;
        K.orb('#ffa693',i*.166,.153,.403,.043,.021,.013,pillow);
      }
      K.orb('#775984',0,.157,.407,.021,.024,.018,pillow);
    } else if(id === 'bookshelf'){
      // 丸い屋根と星色の引き出し。手前の絵本は独立した可動部。
      add(toy(.952,.93,.089),std('#a16046'),0,.505,-.175);
      for(const j of [-1,1]){
        add(toy(.083,.942,.412),wood,j*.443,.471,0);
        add(toy(.558,.093,.469),mint,j*.233,1.025,0).rotation.z=-j*.403;
      }
      for(const y of [.115,.456,.89])add(toy(.963,.072,.446),wood,0,y,0);
      add(toy(.795,.245,.335),pastel('#e5966b'),0,.287,.052);
      K.orb(gold,0,.287,.237,.06,.047,.044);
      const covers=['#87c8aa','#e66e52','#7f71bb','#ffcb69','#68a5ce'];
      covers.forEach((color,i)=>{
        const h=[.334,.284,.359,.315,.302][i], book=K.groupAt((i-2)*.151,.497,.038);
        if(i===2)P.book=book;
        add(toy(.129,h,.26),std(color),0,h*.5,0,book);
        K.box(milk,0,.076,.13,.101,.023,.009,book);
        K.orb(gold,0,h*.708,.131,.027,.027,.009,book);
      });
      K.orb(gold,0,1.024,-.106,.057,.057,.028);
    } else if(id === 'pinwheel'){
      // 風を送るたびに四枚の折り紙が回る。棒と台座は固定。
      K.orb(woodD,0,.078,0,.262,.078,.22);hoop(.185,.12,.017,gold,.83);
      add(new T.CylinderGeometry(.037,.049,.754,10),wood,0,.502,0);
      for(const i of [-1,1])K.orb(mint,i*.093,.24,.017,.121,.046,.059).rotation.z=i*.63;
      const hub=P.rotor=K.groupAt(0,.852,.072);
      const blade=new T.Shape();blade.moveTo(0,0);blade.lineTo(-.055,.163);
      blade.quadraticCurveTo(-.053,.315,.212,.31);blade.lineTo(.122,.132);blade.closePath();
      const fold=new T.ExtrudeGeometry(blade,{depth:.024,bevelThickness:.007,bevelSize:.006,bevelSegments:1,curveSegments:6});
      ['#ef745e','#f6bb35','#63b38c','#7e9bdb'].forEach((c,i)=>{
        const vane=K.groupAt(0,0,0,hub);vane.rotation.z=Math.PI*.5*i;
        K.mesh(fold,c,0,0,0,vane);
        K.orb(milk,.053,.197,.027,.025,.041,.009,vane).rotation.z=-.52;
      });
      K.orb(gold,0,0,.031,.078,.078,.051,hub);
      K.orb(milk,0,0,.076,.035,.035,.019,hub);
    } else if(id === 'logseat'){
      add(new T.CylinderGeometry(.34,.411,.394,16),woodD,0,.197,0);
      add(new T.CylinderGeometry(.36,.353,.059,24),std('#f8c283'),0,.417,0);
      for(const r of [.104,.224,.308])hoop(r,.444,.008,wood);
      const bark=[];
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        bark.push([i%2?'#b0734b':'#c67c49',.349*Math.sin(a),.196,.349*Math.cos(a),.094,.194,.094]);
      }
      g.Wonders.bunch(T,root,bark);
      for(const i of [-1,1])K.orb(mint,i*.084,.182,.424,.11,.051,.036).rotation.z=i*.66;
      bloom(0,.226,.443,.099);
    } else if(id === 'gemstand'){
      // 透明なケースの代わりに、触れると回る鉱石を載せた八角の展示台。
      const ink=std('#344969'),sky=std('#76bed2');
      for(const [a,b,y,h,m] of [[.34,.403,.064,.128,ink],[.31,.337,.137,.027,gold],
        [.256,.31,.29,.28,mint],[.364,.274,.469,.087,ink],[.36,.361,.526,.035,gold],[.322,.322,.555,.025,sky]]){
        add(new T.CylinderGeometry(a,b,h,8),m,0,y,0).rotation.y=Math.PI/8;
      }
      K.gem('#ffdb73',0,.292,.27,.061,.097,.04);
      const q=P.jewel=K.groupAt(0,.558,0);
      const cut=new T.CylinderGeometry(.076,.149,.156,6);
      for(const i of [-1,0,1]){
        const shard=K.groupAt(i*.103,.008,0,q);shard.rotation.z=-i*.422;
        const m=std(i===0?'#7480de':i<0?'#64d6d9':'#cb8acd',.36),scale=i?.632:1;
        shard.scale.setScalar(scale);m.flatShading=true;
        add(new T.CylinderGeometry(.149,.105,.322,6),m,0,.161,0,shard);
        add(cut,m,0,.4,0,shard);
        K.gem('!#eefeff',.038,.354,.117,.022,.064,.019,shard);
      }
    } else if (id === 'slide') {
      // はしご(うしろ) → だい → すべる ところ(まえ)
      [-.32, .32].forEach(x => { const l = add(new T.CylinderGeometry(.05, .05, 1.35, 8), wood, x, .67, -1.0); l.rotation.x = .12; });
      for (let i = 0; i < 4; i++) { const r = add(new T.CylinderGeometry(.035, .035, .64, 6), woodD, 0, .25 + i * .28, -1.0 + Math.sin(.12) * (.25 + i * .28 - .67)); r.rotation.z = Math.PI / 2; }
      add(toy(.8, .1, .5), wood, 0, 1.15, -.75);
      [-.36, .36].forEach(x => add(new T.CylinderGeometry(.045, .045, 1.15, 8), woodD, x, .58, -.55));
      const L = Math.hypot(1.85, 1.0), sl = new T.Group(); sl.position.set(0, .65, .37); sl.rotation.x = Math.atan2(1.0, 1.85); root.add(sl);
      add(toy(.7, .06, L), mint, 0, 0, 0, sl);
      [-.37, .37].forEach(x => add(toy(.06, .16, L), melon, x, .06, 0, sl));
      add(toy(.7,.06,.35),mint,0,.03,1.42);
      for(const j of [-1,1]){K.orb(gold,j*.32,1.33,-.924,.101,.095,.101);K.orb(milk,j*.37,.065,.984,.049,.096,.087,sl);}
    } else if (id === 'swing') {
      [-1, 1].forEach(sx => { [-.35, .35].forEach(z => { const l = add(new T.CylinderGeometry(.06, .07, 2.05, 8), wood, sx * .95, 1.0, z * .9); l.rotation.x = -z * .45; }); });
      const top = add(new T.CylinderGeometry(.07, .07, 2.05, 10), woodD, 0, 1.95, 0); top.rotation.z = Math.PI / 2;
      for(const j of [-1,1]){
        K.orb(mint,j*.85,1.99,.048,.182,.071,.072).rotation.z=j*.55;bloom(j*.95,1.958,.102,.129);
      }
      const piv = new T.Group(); piv.position.set(0, 1.92, 0); root.add(piv); P.piv = piv;
      [-.32, .32].forEach(x => add(new T.CylinderGeometry(.015, .015, 1.45, 5), std('#8a6a4e'), x, -.72, 0, piv));
      add(toy(.75,.07,.35),mint,0,-1.45,0,piv);add(toy(.738,.035,.042),milk,0,-1.449,.17,piv);
    } else if (id === 'trampoline') {
      add(new T.CylinderGeometry(.9, .9, .1, 32), mint, 0, .32, 0);
      const bed = add(new T.CylinderGeometry(.72, .72, .03, 32), std('#346775',.9), 0, .38, 0); P.bed = bed;hoop(.566,.018,.014,milk,1,bed);
      for(let j=0;j<10;j++)K.orb(gold,.853*Math.sin(j*.628),.425,.853*Math.cos(j*.628),.071,.041,.071);
      const rim = add(new T.TorusGeometry(.86, .07, 8, 32), pastel(favC), 0, .38, 0); rim.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new T.CylinderGeometry(.05, .05, .34, 6), std('#ca9d6b'), Math.cos(a) * .8, .16, Math.sin(a) * .8); }
    } else if (id === 'blocks') {
      const cols = ['#db6b4b','#ffc249','#34977c','#84bc64','#ac7ecb'];
      P.blocks = [];
      for (let i = 0; i < 5; i++) {
        const b = add(toy(.24, .24, .24), pastel(cols[i]), 0, 0, 0);
        const home = new T.Vector3((i % 3 - 1) * .3 + (i > 2 ? .15 : 0), .12, i > 2 ? .28 : 0), ry = i * .5;
        K.orb(milk,0,0,.12,.071,.071,.009,b);K.orb(pastel(cols[i]),0,0,.129,.034,.034,.008,b);
        b.position.copy(home); b.rotation.y = ry; P.blocks.push({m: b, home, ry});
      }
      P.ball = add(new T.SphereGeometry(.13, 14, 10), pastel(favC), -.35, .13, .3);
    } else if (id === 'seesaw') {
      const base = add(new T.CylinderGeometry(.16, .22, .42, 3), wood, 0, .21, 0); base.rotation.y = Math.PI / 6; base.rotation.z = Math.PI / 2;
      for(const j of [-1,1]){K.orb(mint,.17*j,.219,0,.079,.219,.222);bloom(.15*j,.212,.174,.092);}
      const piv = new T.Group(); piv.position.set(0, .44, 0); root.add(piv); P.piv = piv;
      add(toy(.32,.06,2.4),wood,0,0,0,piv);
      for(const j of [-1,1])K.orb(j===1?mint:melon,0,.043,j*1.016,.187,.047,.176,piv);
      [-1, 1].forEach(e => { const h = add(new T.CylinderGeometry(.03, .03, .26, 6), woodD, 0, .14, e * .95, piv); h.rotation.z = Math.PI / 2; add(new T.CylinderGeometry(.03, .03, .2, 6), woodD, 0, .07, e * .95, piv).position.x = 0; });
    } else if (id === 'bath') {
      const tub = new T.Group(); root.add(tub);
      const wall = add(new T.CylinderGeometry(.85, .75, .6, 36, 1, true), std('#ffffff', .4), 0, .3, 0, tub); wall.material.side = T.DoubleSide; wall.scale.z = .7;wall.material.color.set('#7ab7af');hoop(.829,.441,.031,milk,.7);hoop(.771,.096,.033,wood,.7);bloom(0,.28,.573,.113);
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
      add(toy(1.05, 1.45, 1.0), std('#e7c08f'), 0, .73, 0);
      const roof = add(new T.ConeGeometry(.91,.55,4),mint, 0, 1.72, 0); roof.rotation.y = Math.PI / 4;
      add(toy(.62, 1.1, .03), std('#5a4030'), 0, .56, .505);   // ドアの おく(くらい)
      add(toy(1.265,.102,1.266),woodD,0,1.445,0);bloom(0,1.265,.52,.11);
      const hinge = new T.Group(); hinge.position.set(-.31, 0, .52); root.add(hinge); P.door = hinge;
      add(toy(.62, 1.1, .05), melon, .31, .56, 0, hinge);
      const moon = add(new T.TorusGeometry(.08, .025, 6, 12, Math.PI * 1.3), std('#fff4c8'), .31, .9, .03, hinge); moon.rotation.z = .6;
      add(new T.SphereGeometry(.035, 8, 6), std('#ffd27a'), .55, .55, .04, hinge);
    } else if (id === 'otomobed') {
      add(new T.CylinderGeometry(.58,.62,.16,28),wood,0,.08,0);hoop(.602,.066,.022,woodD);
      for(const j of [-1,1])K.orb(melon,j*.172,.32,-.413,.084,.166,.086).rotation.z=-j*.31;
      const rim = add(new T.TorusGeometry(.5, .12, 10, 28), pastel(favC), 0, .2, 0); rim.rotation.x = Math.PI / 2;
      add(new T.CylinderGeometry(.46, .46, .06, 28), std('#fff3e2'), 0, .18, 0);
    } else if (id === 'stool') {
      add(new T.CylinderGeometry(.13, .17, .4, 12), std('#ffe7b9'), 0, .2, 0);
      hoop(.157,.041,.032,mint);K.orb(mint,.122,.111,.135,.102,.046,.054).rotation.z=.42;
      const piping=add(new T.TorusGeometry(.317,.022,7,26),std('#ffbd70'),0,.363,0);
      piping.rotation.x=Math.PI/2;
      const cap = add(new T.SphereGeometry(.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), std('#e45c51',.6), 0, .36, 0); cap.scale.y = .45;
      for (let i = 0; i < 5; i++) { const a = i * 1.26; add(new T.SphereGeometry(.05, 8, 6), std('#fff6ea'), Math.cos(a) * .2, .48, Math.sin(a) * .2).scale.y = .4; }
    } else if (id === 'bench') {
      add(toy(1.5, .08, .45), wood, 0, .42, 0);
      add(toy(1.5,.32,.06),mint,0,.72,-.22).rotation.x = -.12;
      [-.62, .62].forEach(x => [-.16, .16].forEach(z => add(new T.CylinderGeometry(.04, .04, .42, 6), woodD, x, .21, z)));
      const cols = ['#f8a88f', '#ffd27a', '#b6a3d9', '#ffffff'];
      for(const x of [-.57,.57]){
        const leaf=add(new T.SphereGeometry(.065,10,6),std('#7e9f52'),x,.75,-.18);
        leaf.scale.set(1.45,.72,.38);leaf.rotation.z=x<0?.56:-.56;
      }
      for(let i=-1;i<=1;i++)bloom(i*.428,.797,-.174,.123,root,i?milk:melon);
    }
    root.userData.furn = id;
    return {id, root, P, r: DEFS[id].r};
  }

  // つかう: 近くまで あるいてから start。step(dt) が true を かえしたら おわり。
  // ctx = {T, me(root を うごかす), buddy(いれば), h(キャラの せたけ), fx(t: 'say'|'sound'|'sparks'|'hearts'|'bubbles', v)}
  const APPROACH = {slide: [0, -1.45], swing: [0, 1.15], trampoline: [0, 1.25], blocks: [0, .75], seesaw: [.55, 1.35], bath: [0, 1.05], toilet: [0, 1.1], stool: [0, .55], bench: [-.3, .95], logseat: [0,.82], cloudpillow: [0,.91], otomobed: [0, .9]};
  function approachXZ(id, x, z, ry) { const a = APPROACH[id] || [0, 1], c = Math.cos(ry || 0), sn = Math.sin(ry || 0); return [x + a[0] * c + a[1] * sn, z - a[0] * sn + a[1] * c]; }
  function approach(T, F) { const a = APPROACH[F.id] || [0, 1]; return F.root.localToWorld(new T.Vector3(a[0], 0, a[1])).setY(0); }

  function start(T, F, ctx) {
    const R = ctx.me.root, W = (x, y, z) => F.root.localToWorld(new T.Vector3(x, y, z));
    const yaw0 = F.root.rotation.y, face = (a) => { R.rotation.y = yaw0 + a; };
    const u = {t: 0, F, done: false, exit: null, kind: DEFS[F.id].kind};
    const h = ctx.h || 1, fx = ctx.fx || (() => {});
    let said = 0;
    const once = (k, fn) => { if (!(said & k)) { said |= k; fn(); } };
    if(F.id==='pinwheel'||F.id==='gemstand'||F.id==='bookshelf'){
      const p=F.P, wheel=p.rotor, jewel=p.jewel, book=p.book;
      u.dur=wheel?3.1:3.8;u.exit=W(0,0,1);
      u.step=t=>{
        face(Math.PI);
        const k=Math.max(0,Math.min(1,t/u.dur)),rise=Math.sin(Math.PI*ease(k));
        if(wheel)wheel.rotation.z=-Math.PI*10*(1-Math.pow(1-k,3));
        if(jewel){jewel.position.y=.558+.257*rise;jewel.rotation.y=Math.PI*2*ease(k);}
        if(book){book.position.z=.038+.319*rise;book.position.y=.497+.148*rise;book.rotation.z=-.31*rise;}
        once(1,()=>{
          fx('say',wheel?'くるくる〜！':jewel?'きらきら！':'むかし むかし…',2);
          fx('sound',wheel?'whee':jewel?'happy':'pop');
        });
        if(k>.42)once(2,()=>{
          if(book)fx('say',['ほしが おちてきたよ','もりに たまごが ひとつ','くもに のって そらへ！'][Math.floor(Math.random()*3)],2);
          else fx('sparks',jewel?7:3);
        });
      };
      u.end=()=>{
        if(wheel)wheel.rotation.z=0;
        if(jewel){jewel.position.y=.558;jewel.rotation.y=0;}
        if(book){book.position.z=.038;book.position.y=.497;book.rotation.z=0;}
      };
    }else if(F.id==='meadowmat'||F.id==='cloudpillow'){
      const pillow=F.P.pillow;
      u.dur=5.1;u.exit=W(0,0,.9);
      u.step=t=>{
        const w=Math.max(0,Math.min(1,t/.48,(u.dur-t)/.48));face(0);
        if(pillow)pillow.scale.y=1-.17*w;
        R.position.copy(W(0,(pillow?.274:.247)*w+.19*Math.sin(w*Math.PI),.91*(1-w)));
        ctx.me.setState(w===1?'sit':'idle');
        if(w===1)once(1,()=>{fx('say',pillow?'ふわぁ…':'ふかふか〜');fx('hearts',2);});
      };
      if(pillow)u.end=()=>{pillow.scale.y=1;};
    }else if(F.id==='starlamp'||F.id==='caplamp'||F.id==='gemclock'||F.id==='pocketboss'){
      u.dur=2.2;u.exit=W(0,0,.92);
      u.step=t=>{
        face(Math.PI);
        once(1,()=>{
          if(F.id==='caplamp'||F.id==='starlamp'){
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
    } else if (F.id === 'stool' || F.id === 'logseat' || F.id === 'bench') {
      const stepZ=F.id==='logseat'?.82:.6;
      const sx = F.id === 'bench' ? -.32 : 0, sy = F.id === 'bench' ? .46 : .44, bud = F.id === 'bench' ? ctx.buddy : null;
      u.dur = 6; u.exit = W(sx, 0, stepZ);
      u.step = (t) => {
        face(0);
        if (t < .45) { const k = ease(t / .45); R.position.copy(W(sx, Math.sin(k * Math.PI) * .25 + sy * k, lerp(F.id==='logseat'?stepZ:.45, .02, k))); }
        else if (t < 5.5) { R.position.copy(W(sx, sy, .02)); ctx.me.setState('sit'); once(1, () => fx('say', bud ? 'いっしょに ひとやすみ' : 'ふぅ〜', 1.8)); if (t > 3) once(2, () => fx('hearts', 1)); }
        else { const k = ease((t - 5.5) / .5); R.position.copy(W(sx, sy * (1 - k) + Math.sin(k * Math.PI) * .2, lerp(.02, stepZ, k))); }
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
