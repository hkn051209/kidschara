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
      ctx.fillStyle='#b6795e';ctx.fillRect(0,0,n,n);
      ctx.translate(n,0);ctx.rotate(Math.PI/2);
      for(let i=0;i<23;i++){
        const w=n/23,x=i*w;
        for(let y=-rand()*215;y<n;){
          const h=150+rand()*166;
          const wash=ctx.createLinearGradient(x,0,x+w,0);
          wash.addColorStop(0,'#eac7a2');wash.addColorStop(.06,'#e2b896');
          wash.addColorStop(.89,['#d59371','#c88c69','#dda680','#eab892'][(rand()*4)|0]);wash.addColorStop(1,'#bb866b');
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
    // 布と額は一度だけ織り、壁紙を着せ替える時は参照だけ切り替える。
    // 小さい画面でも縁の刺繍まで見えるように。置き場所や歩ける範囲は変えない。
    // 花びらの外周にも刺繍が沿うように UV は丸いまま保つ。
    const petalRug = new T.CircleGeometry(2.03,180), edge=petalRug.attributes.position;
    for(let i=1;i<edge.count;i++){
      const a=Math.atan2(edge.getY(i),edge.getX(i)),r=.965+.035*Math.cos(18*a);
      edge.setXY(i,edge.getX(i)*r,edge.getY(i)*r);
    }
    const rug=add(petalRug,std('#ffffff'),0,.008,.2);rug.rotation.x=-Math.PI/2;
    function petal(c,x,y,a,length,width,color){
      c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color;c.beginPath();
      c.moveTo(0,0);c.bezierCurveTo(length*.38,-width,length*.86,-width*.52,length,0);
      c.bezierCurveTo(length*.72,width*.78,length*.35,width,0,0);c.fill();c.restore();
    }
    function twinkle(c,x,y,r,color){
      c.fillStyle=color;c.beginPath();
      for(let j=0;j<10;j++){const a=(j*2-5)*Math.PI/10,b=j%2?r*.49:r;c.lineTo(x+Math.cos(a)*b,y+Math.sin(a)*b)}
      c.closePath();c.fill();
    }
    function rugWeave(night){return texture(640,(c,n)=>{
      const cream='#fff4d6',dark=night?'#4c5a8d':'#357e71',base=night?'#8778b1':'#91c9af';
      const sky=c.createRadialGradient(312,250,38,320,320,305);
      sky.addColorStop(0,night?'#b0a1ce':'#bee2c6');sky.addColorStop(1,base);
      c.fillStyle=sky;c.fillRect(0,0,n,n);
      c.save();c.translate(n/2,n/2);
      const band=(r,w,color,dash=[])=>{c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()};
      band(310,26,dark);band(313,4,'#ffd888');band(302,3,cream,[7,5]);band(267,56,cream);
      band(239,4,dark);band(229,3,cream,[9,7]);
      for(let i=0;i<18;i++){
        c.rotate(Math.PI/9);
        if(night) twinkle(c,0,268,i%3===0?20:14,i%3===0?'#ef964d':'#7867a2');
        else if(i%3===0){
          for(let k=0;k<5;k++)petal(c,0,267,k*1.257,23,16,'#ee8461');
          c.fillStyle='#ffcf6c';c.beginPath();c.arc(0,267,8,0,6.29);c.fill();
        }else{
          petal(c,-3,270,-2.63,29,15,'#368571');petal(c,-4,270,-.56,34,17,'#81ad6b');
          petal(c,0,269,.34,27,15,'#5c9974');
        }
      }
      c.restore();
      const d=c.getImageData(0,0,n,n);
      for(let i=0;i<d.data.length;i+=4){const v=(rand()-.5)*26;for(let j=0;j<3;j++)d.data[i+j]+=v;}
      c.putImageData(d,0,0);
    })};
    const gardenRug=rugWeave(false),moonRug=rugWeave(true);
    rug.material.map=gardenRug;
    const trim=std('#82472f'),pine=std('#d39361'),white=std('#fff4d8'),glaze=std('#d36a51');
    const curtainLight=std('#fa9870');
    // 柔らかい接地影
    const aoMap=texture(128,(c,n)=>{const g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#5a301b77');g.addColorStop(.7,'#5a301b55');g.addColorStop(1,'#5a301b00');c.fillStyle=g;c.fillRect(0,0,n,n);});
    for(const [x,z,w,h] of [[0,.2,4.7,4.7],[-3.3,-2.6,3,2.86],[2.2,1.4,.95,.92]]){
      const sh=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false}),x,x===0?.004:.009,z);sh.rotation.x=-Math.PI/2;
    }
    // すきまがあれば出す、若葉のクッション。持ち物や家具の枠は使わない。
    const cushion=new T.Group();grp.add(cushion);
    const seam=std('#e6854d'),fabric=std('#ffb849'),stitched=std('#fff6d6');
    const pad=(m,x,y,z,w,h,d)=>{
      const q=add(new T.SphereGeometry(1,16,10),m,x,y,z,cushion);
      q.scale.set(w,h,d);q.userData.noLine=true;return q;
    };
    // デイジー型のクッション。中央の座面の高さを元のクッションと合わせる。
    pad(seam,0,.09,0,.516,.091,.516);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      pad(stitched,.39*Math.sin(a),.134,.39*Math.cos(a),.177,.124,.26).rotation.y=a;
    }
    pad(seam,0,.161,0,.34,.096,.34);
    pad(fabric,0,.194,0,.312,.112,.312);
    pad(seam,0,.288,0,.059,.021,.059);
    const shade=add(new T.PlaneGeometry(1.52,1.33),new T.MeshBasicMaterial({map:aoMap,transparent:true,depthWrite:false}),0,.012,0,cushion);shade.rotation.x=-Math.PI/2;
    const wallMat = std('#fbf3e6');
    add(new T.PlaneGeometry(14, 6.9), wallMat, 0, 3.45, -4.2);
    const lw = add(new T.PlaneGeometry(14, 6.9), wallMat, -5.2, 3.45, 0); lw.rotation.y = Math.PI / 2;
    const rw=add(new T.PlaneGeometry(14,6.9),wallMat,5.2,3.45,0);rw.rotation.y=-Math.PI/2;
    // Honey-oak framing and tactile sage panels give the cutaway a room edge.
    // All are against the shell: the doorway, routes and movable items are untouched.
    const wainscot=std('#b3c5a9'), rim=std('#b18359'), rail=std('#e1b788'), woodEdge=std('#f5d4a7');
    for(const side of [-1,1]){
      add(new T.BoxGeometry(.065,.84,10.8),wainscot,side*5.15,.42,1.14);
      add(new T.BoxGeometry(.10,.10,10.8),rail,side*5.15,.84,1.14);
      for(let z=-3.9;z<6;z+=1.3){
        add(new T.BoxGeometry(.036,.61,.047),rim,side*5.102,.40,z);
        add(new T.BoxGeometry(.035,.61,.027),woodEdge,side*5.10,.4,z+.036);
      }
      add(new T.BoxGeometry(.18,6.8,.19),rim,side*5.055,3.41,-4.04);
      add(new T.BoxGeometry(.036,6.8,.15),rail,side*5.03,3.41,-3.996);
      add(new T.BoxGeometry(.14,.19,10.9),rim,side*5.1,4.40,1.2);
      add(new T.BoxGeometry(.063,.043,10.92),rail,side*5.02,4.436,1.2);
    }
    add(new T.BoxGeometry(10.27,.21,.15),rim,0,4.4,-4.10);
    add(new T.BoxGeometry(10.27,.041,.048),rail,0,4.44,-4.00);
    const wallPoem=texture(320,(p,n)=>{
      p.fillStyle='#f8edcf';p.fillRect(0,0,n,n);
      let r=88237;const rnd=()=> (r=r*16807%2147483647)/2147483647;
      for(let i=0;i<4400;i++){p.fillStyle=i%2?'#96674517':'#fffdf035';p.fillRect(rnd()*n,rnd()*n,1+rnd()*3,1);}
      p.strokeStyle='#d8a977';p.lineWidth=3;p.strokeRect(18,18,n-36,n-36);
      p.strokeStyle='#637854';p.lineWidth=5;p.beginPath();p.moveTo(142,282);p.quadraticCurveTo(128,175,190,56);p.stroke();
      for(let i=0;i<9;i++){
        p.save();p.translate(147+i*4.8,258-i*22.2);p.rotate((i%2?-.85:.79)+.36);
        p.fillStyle=['#79966a','#a9ab68','#588573'][i%3];
        p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-38,-23,-26,-58,0,-65);p.bezierCurveTo(28,-41,38,-22,0,0);p.fill();
        p.strokeStyle='#f6e7ae77';p.lineWidth=1.6;p.beginPath();p.moveTo(0,-5);p.lineTo(0,-55);p.stroke();p.restore();
      }
    });
    const frame=add(new T.BoxGeometry(.070,1.03,.89),rim,-5.14,2.21,-1.90);
    const panel=add(new T.PlaneGeometry(.80,.92),new T.MeshStandardMaterial({map:wallPoem,roughness:1}),-5.097,2.21,-1.90);panel.rotation.y=Math.PI/2;
    frame.userData.noLine=panel.userData.noLine=true;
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
    // はちみつ色の窓枠、リボンで絞ったカーテンと小さなひさし。
    const kit=g.Wonders.kit(T,win);
    kit.box(pine,0,-.80,.12,2.51,.12,.37);
    kit.box(trim,0,.846,.09,2.94,.075,.11);
    for(const side of [-1,1]){
      kit.orb(pine,side*1.48,.85,.09,.087,.087,.087);
      for(let i=0;i<4;i++) {
        const pleat=new T.LatheGeometry([[.12,-.84],[.05,-.25],[.064,-.13],[.11,.37],[.135,.83]].map(([r,y])=>new T.Vector2(r,y)),10);
        const fold=add(pleat,i%2?curtainLight:glaze,side*(.96+i*.099),0,.13,win);
        folds.push(fold);
      }
      kit.orb(white,side*1.132,-.214,.15,.27,.075,.107);
      kit.orb('#ffcf47',side*1.132,-.214,.253,.061,.061,.036);
    }
    for(let i=-5;i<=5;i++)kit.orb(i%2?white:glaze,.247*i,.745,.21,.149,.124,.113);
    const fr = std('#f4cf94', .6);
    [[0, .72, 2.06, .1], [0, -.72, 2.06, .1], [-1, 0, .1, 1.54], [1, 0, .1, 1.54], [0, 0, .06, 1.4], [0, 0, 1.9, .06]].forEach(([x, y, w, h]) => add(new T.BoxGeometry(w, h, .06), fr, x, y, .03, win));
    // 窓辺の植物標本。おみやげ用の棚から離して、かざりを隠さない。
    function wallPrint(night){return texture(192,(c,n)=>{
      c.fillStyle=night?'#706698':'#fff1cd';c.fillRect(0,0,n,n);
      c.strokeStyle=night?'#ead49b':'#879157';c.lineWidth=5;c.beginPath();
      if(night){
        const pts=[[38,61],[65,101],[124,66],[144,106],[78,149]];
        pts.forEach(([x,y])=>c.lineTo(x,y));c.stroke();
        for(const [x,y] of pts)twinkle(c,x,y,12,'#ffe1a1');
        twinkle(c,143,30,9,'#fff2b2');twinkle(c,31,146,8,'#fff2b2');
      }else{
        c.moveTo(96,165);c.quadraticCurveTo(101,115,95,66);c.stroke();
        for(let i=0;i<3;i++){
          petal(c,98,144-i*30,-2.64,61-i*7,24,'#82934d');
          petal(c,98,140-i*30,-.51,58-i*7,23,'#a1ab60');
        }
        petal(c,95,73,-1.57,51,24,'#748944');
      }
    })};
    const botanical=wallPrint(false),constellation=wallPrint(true);
    const print=std('#ffffff');print.map=botanical;
    const artFrame=add(new T.BoxGeometry(.83,1.00,.085),pine,.82,2.54,-4.135);
    add(new T.PlaneGeometry(.69,.85),print,0,0,.046,artFrame);
    // 太陽の光は一枚の透ける面。夜と軽量モードでは消し、当たり判定にも影にも含めない。
    const shaft=texture(384,(c,n)=>{
      c.translate(192,192);c.transform(1,0,.32,1,0,0);
      c.shadowColor='#fff4b6';c.shadowBlur=15;c.fillStyle='#fff1af';
      for(const x of [-101,7])for(const y of [-133,7])c.fillRect(x,y,94,126);
      c.shadowBlur=0;c.globalCompositeOperation='destination-out';
      for(let i=0;i<65;i++)petal(c,rand()*300-150,rand()*300-150,rand()*6.28,11+rand()*34,8+rand()*11,'rgba(0,0,0,.51)');
    });
    const beam=add(new T.PlaneGeometry(3.3,2.5),new T.MeshBasicMaterial({map:shaft,transparent:true,depthWrite:false,opacity:.19,blending:T.AdditiveBlending}),-.91,.011,-2.14);
    beam.rotation.x=-Math.PI/2;beam.userData.noLine=beam.userData.noCast=beam.userData.sh=true;beam.raycast=()=>{};
    // ドア(おでかけ)
    const door = new T.Group(); door.position.set(2.6, 0, -4.15); grp.add(door);
    // 森の工房の丸屋根扉。タップ対象は元の長方形・半円・小窓のまま。
    const dmat = std('#357f73', .7), brass=std('#ffbd54');
    const dp = add(new T.BoxGeometry(1.3, 2.1, .08), dmat, 0, 1.05, 0, door);
    const dt = add(new T.CircleGeometry(.65, 28, 0, Math.PI), dmat, 0, 2.1, .041, door);
    const sign = add(new T.CircleGeometry(.22,28),std('#ffeca9'),0,1.91,.075,door);
    const D=g.Wonders.kit(T,door);
    D.mesh(new T.TorusGeometry(.695,.085,8,32,Math.PI),trim,0,2.1,.04);
    D.mesh(new T.TorusGeometry(.605,.025,7,28,Math.PI),pine,0,2.1,.055);
    for(const s of [-1,1]){
      D.box(trim,s*.699,1.05,.035,.16,2.1,.115);D.box(pine,s*.605,1.05,.055,.05,2.1,.062);
      for(let i=0;i<2;i++){
        const x=s*(i?.45:.15),h=2.08+Math.sqrt(.36-x*x);
        D.box('#2d645b',x,h/2,.044,.018,h,.011);
      }
    }
    D.mesh(new T.TorusGeometry(.246,.047,8,32),brass,0,1.91,.085);
    D.box(white,0,1.91,.104,.043,.418,.039);D.box(white,0,1.91,.104,.418,.043,.039);
    D.box(pine,0,.53,.07,1.2,.088,.062);D.box(pine,0,.165,.07,1.2,.088,.062);
    D.orb(trim,.41,1.05,.092,.107,.125,.063);D.orb(brass,.41,1.05,.155,.078,.079,.07);
    for(const side of [-1,1])D.orb('#aedb83',side*.113,1.48,.1,.123,.056,.043).rotation.z=side*.53;
    D.orb('#feac50',0,1.34,.098,.10,.129,.061);D.orb('#864830',0,1.415,.109,.117,.065,.06);
    // すみに飾る小さな鉢
    const pot=add(new T.CylinderGeometry(.26,.18,.37,16),std('#ff926d'),-3.25,.19,-3.85);
    add(new T.CylinderGeometry(.28,.28,.084,16),white,0,.155,0,pot);
    for(let i=0;i<8;i++){
      const a=i*2.4,r=.13+.1*(i%2);
      const leaf=add(new T.SphereGeometry(1,10,7),std(i%2?'#3a9783':'#94c667'),r*Math.sin(a),.47+.06*(i%3),r*Math.cos(a),pot);
      leaf.scale.set(.125,.38,.1);leaf.rotation.set(.51+i*.053,a,0,'YXZ');
    }
    // ベッド(ねる)
    const bed = new T.Group(); bed.position.set(-3.3, 0, -2.6); grp.add(bed);
    const bedHit = [];
    function buildBed(style) {
      bed.children.slice().forEach(c => { bed.remove(c); c.geometry.dispose(); (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => m.dispose()); });
      const W = new T.Color('#ffffff');
      const strap=(r,y,c,k)=>{
        const seam=add(new T.TorusGeometry(r,k,8,44),std(c),0,y,0,bed);
        seam.rotation.x=Math.PI/2;
      };
      const sp = (r, c, x, y, z, sx, sy, sz) => { const m = add(new T.SphereGeometry(r, 18, 12), std(c), x, y, z, bed); m.scale.set(sx, sy, sz); return m; };
      if (style === 'leaf') {          // こけの ベッド: まるい こけの おふとんと はっぱ
        sp(1.1, '#9fcf7f', 0, .14, 0, 1, .3, 1); sp(.85, '#b9dfa0', 0, .3, 0, 1, .12, 1);
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = add(new T.SphereGeometry(.34, 12, 8), std(i % 2 ? '#7fbf6a' : '#8fcd78'), Math.cos(a) * 1.05, .12, Math.sin(a) * 1.05, bed); l.scale.set(1, .18, .55); l.rotation.y = -a; }
        strap(.91,.291,'#72aa70',.039);sp(.28, '#d9f0c6', -.52, .42, 0, .8, .5, 1.5);
      } else if (style === 'cloud') {  // くもの ベッド: しろい まるが あつまった ふわふわ
        [[0, .2, 0, .75], [.6, .2, .3, .5], [-.55, .2, .35, .5], [.5, .2, -.4, .52], [-.45, .2, -.45, .5], [0, .22, .6, .45], [0, .22, -.62, .45]].forEach(([x, y, z, r]) => sp(r, '#ffffff', x, y, z, 1, .42, 1));
        strap(.92,.112,'#80c4df',.077);sp(.7, '#eef6ff', 0, .3, 0, 1.2, .14, 1.2); sp(.28, '#ffffff', -.52, .44, 0, .8, .5, 1.5);
        sp(.08, fav.clone().lerp(W, .3), .75, .38, .45, 1, 1, 1); sp(.06, fav.clone().lerp(W, .3), .85, .36, -.3, 1, 1, 1);
      } else {
        // 編み籠のベッド。眠る面 y=.38、枕の軸、外径は従来どおり。
        add(new T.CylinderGeometry(1.05,1.15,.32,36),std('#bb7747'),0,.16,0,bed);
        strap(1.094,.14,'#ffe3a9',.038);
        strap(1.108,.066,'#875237',.033);
        add(new T.CylinderGeometry(.82,.82,.1,36),std('#ffeed3'),0,.33,0,bed);
        const roll=add(new T.TorusGeometry(.94,.2,12,48),std('#5fab94'),0,.30,0,bed);
        roll.rotation.x=Math.PI/2;
        strap(1.12,.37,'#c5e3ac',.021);
        for(let i=0;i<14;i++){
          const a=i*Math.PI/7, m=sp(.112,i%2?'#fff1bc':'#acd9ac',Math.cos(a)*.939,.484,Math.sin(a)*.939,1,.22,.52);
          m.rotation.y=-a+.4;
        }
        sp(.28,'#fffaf2',-.52,.42,0,.8,.5,1.5);
        for(const z of [-.355,.355])sp(.106,fav.clone().lerp(W,.25),-.52,.43,z,1.45,.77,.68);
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
    const dish=g.Wonders.kit(T,bowl);
    dish.mesh(new T.CylinderGeometry(.34,.24,.16,28,1,true),'#68b199',0,.08,0).material.side=T.DoubleSide;
    dish.mesh(new T.CylinderGeometry(.24,.24,.02,24),'#fff4d8',0,.01,0);
    dish.mesh(new T.TorusGeometry(.336,.03,7,28),white,0,.16,0).rotation.x=Math.PI/2;
    dish.mesh(new T.TorusGeometry(.274,.021,7,28),'#b6633e',0,.043,0).rotation.x=Math.PI/2;
    for(const side of [-1,1])dish.orb('#e48459',side*.335,.113,0,.08,.045,.101);
    for(let i=0;i<10;i++)dish.orb('#ffe2a4',.311*Math.sin(i*.628),.103,.311*Math.cos(i*.628),.027,.031,.027);
    // たな
    const shelf = add(new T.BoxGeometry(2.1, .08, .42), pine, .75, 1.45, -3.95);   // ドアに かからない ように ひだりへ
    [[-1, 1.1], [1, 1.1]].forEach(([x]) => add(new T.BoxGeometry(.06, .3, .3), trim, .75 + x * .85, 1.3, -3.98));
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
      const w = WALLS.find(x => x.id === (look && look.wall)) || WALLS.find(x => x.id === 'komorebi'), f = FLOORS.find(x => x.id === (look && look.floor)) || FLOORS[0];
      const put = (mat, def, kind, rx, ry) => {
        if (mat.map) { if(mat.map!==wood)mat.map.dispose(); mat.map = null; }
        if(kind==='floor' && def.id==='wood'){mat.color.set('#ffffff');mat.map=wood;mat.needsUpdate=true;return;}
        if (def.plain) mat.color.set(def.plain === 'fav' ? soft(fav, .5) : def.plain);
        else { mat.color.set('#ffffff'); mat.map = paint(T, kind, def.id, fav, rx, ry); }
        mat.needsUpdate = true;
      };
      const stars=w.id==='star';
      rug.material.map=stars?moonRug:gardenRug;
      print.map=stars?constellation:botanical;
      glaze.color.set(stars?'#638e95':'#d36a51');curtainLight.color.set(stars?'#86adaf':'#fa9870');
      fabric.color.set(stars?'#a191be':'#ffb849');
      put(wallMat, w, 'wall', 5.6, 2); put(floor.material, f, 'floor', 7, 7);

      return {wall: w.id, floor: f.id, bed: b.id};
    }
    const roomTick=g.Wonders.room(T,grp,win,pane,folds);
    const ties=win.children.filter(o=>Math.abs(o.position.y+.214)<.001);const moving=folds.concat(ties);
    const restX=moving.map(o=>o.position.x);let openTime=-100,lastTick=0;
    function animate(t,...args){
      const night=roomTick(t,...args);lastTick=t;beam.visible=!night&&!args[1];
      const f=Math.max(0,Math.min(1,t-openTime,8-t+openTime));
      moving.forEach((o,i)=>o.position.x=restX[i]+Math.sign(restX[i])*.27*f);
      return night;
    }
    return {group: grp,animate,openCurtain(){openTime=lastTick},cushion, floor, rug, door, bed, bowl, decorGrp, slots, lamp, setLook,
            doorHit: [dp, dt, sign], bedHit, bounds: {minX: -4.4, maxX: 4.2, minZ: -3.3, maxZ: 3.2},
            bedPos: new T.Vector3(-3.3, .38, -2.6), bowlPos: new T.Vector3(2.2, 0, 1.4), doorPos: new T.Vector3(2.6, 0, -3.2)};
  }
  // ---- かべがみ と ゆか ----
  const WALLS = [
    {id: 'komorebi', name: 'こもれび', plain:'#ffecc8'},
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
    const {orb,mesh}=g.Wonders.kit(T,g2);
    function ring(r,y,c){mesh(new T.TorusGeometry(r,.012,6,20),c,0,y,0).rotation.x=Math.PI/2;}
    if(kind==='flower'){
      mesh(new T.CylinderGeometry(.126,.086,.177,16),'#e57b59',0,.089,0);
      ring(.12,.153,'#ffdaa1');
      for(const j of [-1,0,1]){
        const x=j*.109,h=.33+.086*rnd(4+j)+(j===0?.09:0);
        mesh(new T.CylinderGeometry(.011,.012,h-.14,5),'#559361',x*.53,.14+(h-.14)/2,0).rotation.z=-.31*j;
        orb(['#ffb648','#ff8e8c','#fff1cb'][j+1],x,h,0,.069,.085,.059);
        orb('#6aa269',x+.029*j,h-.075,.019,.052,.024,.023).rotation.z=j*.69;
      }
    }else if(kind==='stone'){
      orb('#6b928a',0,.062,0,.169,.064,.14);
      const c=['#52cdd3','#bc9bd8','#f791a8','#8bcea0'][Math.floor(rnd(3)*4)];
      g2.userData.spin=mesh(new T.OctahedronGeometry(.124,0),c,0,.25,0);
      g2.userData.spin.scale.y=1.39;
      for(const j of [-1,1])mesh(new T.OctahedronGeometry(.069,0),'#ffe090',j*.118,.136,0).rotation.z=j*.5;
    }else if(kind==='fluff'){
      orb(new T.MeshStandardMaterial({color:'#80c8be',transparent:true,opacity:.33,depthWrite:false}),0,.169,0,.167,.166,.167);
      mesh(new T.CylinderGeometry(.105,.114,.067,16),'#c2814c',0,.32,0);
      ring(.109,.285,'#ffe4a9');
      g2.userData.bob=orb('!#fff3b3',0,.16,0,.093,.092,.09);
      orb('#72ae70',.045,.385,0,.062,.028,.032).rotation.z=.45;
    }else if(kind==='fur'){
      orb('#d87162',0,.057,0,.189,.057,.176);ring(.166,.061,'#fff1bf');
      for(const j of [-1,1])orb('#e1a479',j*.09,.222,0,.068,.064,.061);
      orb('#ffe2b4',0,.156,0,.135,.111,.134);
      orb('#9c5b42',0,.144,.132,.031,.024,.016);
    }else if(kind==='horn'){
      mesh(new T.CylinderGeometry(.12,.154,.088,16),'#904627',0,.044,0);
      ring(.123,.085,'#ffc462');
      for(const j of [-1,1])mesh(new T.ConeGeometry(.06,.257,12),'#ffe4b2',j*.079,.194,0).rotation.z=-j*.35;
      orb('#ed9954',0,.119,.065,.055,.055,.039);
    }else if(kind==='goldleaf'){
      orb('#409788',0,.053,0,.161,.056,.128);
      mesh(new T.CylinderGeometry(.012,.017,.206,7),'#855135',0,.151,0);
      g2.userData.spin=orb('#ffbf41',0,.306,0,.132,.052,.084);g2.userData.spin.rotation.z=.57;
      orb('#fad477',-.066,.22,0,.085,.036,.052).rotation.z=-.45;
    }
    return g2;
  }
  g.Home = {build, decorMesh, WALLS, FLOORS, BEDS, swatch};
})(typeof window !== 'undefined' ? window : globalThis);
