/* おうちの別室。設置・移動は本体が担当。固定物を置かない範囲:
   x -4.3〜4.15 / z -3.3〜3.2。床はすべて y=0。 */
(function (g) {
  'use strict';
  function build(T, C) {
    const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
    let seed = 70621;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const palette = (a) => a[Math.floor(rnd() * a.length)];
    const group = name => { const q = new T.Group(); q.name = name; q.visible = false; return q; };
    const yard = group('あそび庭'), upstairs = group('ほしあかりの屋根裏'), cellar = group('みなもの地下室');
    const col = C && C.color || '#8ed0b3';
    const point = new T.Object3D(), pigment = new T.Color();
    const props = new T.MeshLambertMaterial({vertexColors:true});
    const glow = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    const models = {
      orb: new T.SphereGeometry(1,10,7), bud: new T.SphereGeometry(1,6,4),
      box: new T.BoxGeometry(1,1,1), cone: new T.ConeGeometry(1,1,12),
      bar: new T.CylinderGeometry(1,1,1,12), bell: new T.CylinderGeometry(.54,1,1,16),
      bead: new T.TorusGeometry(1,.048,6,48), rim: new T.TorusGeometry(1,.094,8,48)
    };
    const star = new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5, r=(i%2)?.49:1;
      if(!i)star.moveTo(0,1); else star.lineTo(r*sin(a),r*cos(a));
    }
    star.closePath();
    models.star=new T.ExtrudeGeometry(star,{depth:.175,bevelThickness:.054,bevelSize:.055,bevelSegments:1});
    for(const geo of Object.values(models)){
      const p=geo.attributes.position, a=[];
      for(let i=0;i<p.count;i++){
        const k=.886+.114*p.getY(i);
        a.push(k,k*.988+.012,k*.943+.057);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(a,3));
    }
    const noHit = ()=>{};
    function mount(parent,m,name){
      m.userData.noCast=m.userData.noLine=true;
      m.raycast=noHit; m.name=name;parent.add(m);
      return m;
    }
    // 庭の花や柱のような同じ形は、色を変えても一度に描く。
    function parts(parent){
      const batches={};
      function add(shape,color,x,y,z,w,h=w,d=w,rz=0,ry=0,rx=0) {
        const k=shape+(color[0]==='!'?'!':'');
        (batches[k]||(batches[k]=[])).push([color,x,y,z,w,h,d,rz,ry,rx]);
      }
      function flush(){
        for(const [key,rows] of Object.entries(batches)){
          const lit=key.endsWith('!');
          const inst=new T.InstancedMesh(models[key.replace('!','')],lit?glow:props,rows.length);
          rows.forEach(([color,x,y,z,w,h,d,rz,ry,rx],i)=>{
            point.position.set(x,y,z);point.scale.set(w,h,d);point.rotation.set(rx,ry,rz,'YXZ');point.updateMatrix();
            inst.setColorAt(i,pigment.set(lit?color.slice(1):color));inst.setMatrixAt(i,point.matrix);
          });
          inst.frustumCulled=false;mount(parent,inst,key);
        }
      }
      return {add,flush};
    }
    function texture(w,h,paint){
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const c=cv.getContext('2d');paint(c,w,h);
      const m=new T.CanvasTexture(cv); m.encoding=T.sRGBEncoding;m.anisotropy=2;return m;
    }
    function panel(stage,name,shape,tex,x,y,z,angle=0,lit=false){
      const mat=lit?new T.MeshBasicMaterial({map:tex,toneMapped:false}):new T.MeshLambertMaterial({map:tex});
      const p=mount(stage,new T.Mesh(shape,mat),name);
      p.position.set(x,y,z);p.rotation.y=angle;return p;
    }
    function disk(c,x,y,w,h,color,angle=0){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
    }
    function bar(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
    function shine(c,x,y,r,color){
      c.fillStyle=color;c.beginPath();
      for(let k=0;k<8;k++){
        const t=k*Math.PI/4, l=k%2?.26:1;
        c.lineTo(x+l*r*sin(t)*.74,y+l*r*cos(t));
      }
      c.closePath();c.fill();
    }
    function line(c,pts,w,color){
      c.lineCap='round';c.lineWidth=w;c.strokeStyle=color;c.beginPath();
      for(const [x,y] of pts)c.lineTo(x,y);c.stroke();
    }
    function wash(c,h,colors){
      const grad=c.createLinearGradient(0,0,0,h);
      colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color));
      return grad;
    }
    function smudge(c,x,y,r,a,b){
      const grad=c.createRadialGradient(x,y,r*.1,x,y,r);
      grad.addColorStop(0,a);grad.addColorStop(1,b);
      disk(c,x,y,r,r,grad);
    }
    function arc(c,x,y,r,width,color){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
    }
    function floor(stage,paint){
      const tex=texture(1024,1024,(c,w,h)=>{
        paint(c,w,h);
        // 床に接地影を描き込み、プレイヤーの家具を常にその手前に置く。
        for(const [x,z,w,h] of [[-5.21,-4.22,.988,12],[5.21,-4.22,-.988,12],[-5.21,-4.22,10.42,1.6]]){
          const ix=512+x*80,iy=512+z*80;
          const grad=c.createLinearGradient(ix,iy,ix+(h===12?w*80:0),iy+(h===12?0:h*80));
          grad.addColorStop(0,stage===yard?'#345f5469':'#4e25374d');grad.addColorStop(.36,'#58443318');grad.addColorStop(1,'#67543d00');
          bar(c,ix,iy,w*80,h*80,grad);
        }
      });
      const p=panel(stage,'床',new T.PlaneGeometry(12.8,12.8),tex,0,0,0);
      p.rotation.x=-Math.PI/2;p.receiveShadow=true;
    }
    function meadow(){
      const {add,flush}=parts(yard);
      floor(yard,(c,w,h)=>{
        bar(c,0,0,w,h,'#a9d97a');
        smudge(c,515,438,435,'#e1ee9d','#c2e88400');
        for(let i=0;i<215;i++){
          const x=rnd()*w,y=rnd()*h;
          disk(c,x,y,8+rnd()*47,5+rnd()*21,palette(['#81ab6222','#fff8983e','#a4dd7a45','#f8f6b93b']),rnd()*.28);
        }
        for(let i=0;i<680;i++){
          const x=rnd()*w,y=rnd()*h;
          disk(c,x,y,3,7,'#5c9c4c37',-.55);disk(c,x+5,y,2,5,'#4a9d5a45',.55);
          if(i%7===0)disk(c,x+6,y+4,3,2,'#fdf5b7');
        }
        // 花びらを縫うように、うすい草色のけんけんぱ。
        for(let i=0;i<7;i++){
          const x=462+(i%3===1?55:0)-i*21, y=764-i*51;
          disk(c,x,y,29,19,'#729d5f47');disk(c,x,y-3,29,18,'#eee39988');
          disk(c,x-10,y-6,11,5,'#fffaba8a',-.2);
        }
      });
      const sky=texture(16,256,(c,w,h)=>bar(c,0,0,w,h,wash(c,h,['#6eb6eb','#8fd2f8','#e5faef','#fff6d7'])));
      const skyMat=new T.MeshBasicMaterial({map:sky,toneMapped:false,side:T.BackSide});
      const dome=mount(yard,new T.Mesh(new T.SphereGeometry(68,32,18),skyMat),'青空');
      dome.position.y=-19;
      const hillColors=['!#acdadb','!#b6dfd6','!#a5d5c7','!#89c6b2'];
      for(let i=-4;i<=4;i++){
        add('orb',hillColors[(i+5)%4],i*5,-.89,-15-rnd()*4,6,3.4+rnd()*1.85,5.6);
        add('orb',palette(['#a8cd67','#95ba67','#b7d879']),i*3,-.43,-8-rnd()*2,4.3,1.4+rnd(),3.18);
        const x=i*4.7, y=4+rnd()*3;
        for(let k=-2;k<=2;k++)add('orb','!#fcfff6',x+k*.6,y-Math.abs(k)*.094,-14,.85,.67-.15*Math.abs(k),.57);
      }
      for(let i=-10;i<11;i++){
        const x=i*.88,z=-7.4-rnd()*3,y=.68+rnd()*1.24;
        add('bar','#906441',x,.73,z,.085,1.71,.085);
        add('orb',palette(['#68a971','#79b16b','#68b99b']),x,y,z,.66,.9+rnd()*.59,.57);
        add('orb','#87ce7d',x-.24,y+.15,z+.13,.49,.651,.46);
      }
      // 丘の粉ひき小屋。赤い屋根と四枚の帆が柵の向こうに見える。
      const mx=-.95;
      add('bell','#ffedc0',mx,1.975,-9.2,.901,3.58,.901);
      add('cone','#dc5b39',mx,4.209,-9.2,.938,1.37,.938);
      add('orb','#fac057',mx,4.94,-9.2,.145);
      add('box','#8e5637',mx,1.848,-8.405,.547,.881,.086);
      add('orb','#805033',mx,3.561,-8.318,.207);
      for(let i=0;i<4;i++){
        const t=Math.PI*.141+i*Math.PI/2;
        const blade=(c,d,w,l,z)=>add('box',c,mx+sin(t)*d,3.561+cos(t)*d,z,w,l,.069,-t);
        blade('#915836',.872,.087,1.74,-8.335);blade('#fff3c6',1.163,.381,1.077,-8.34);
        blade('#ea7950',1.56,.386,.122,-8.292);
      }
      for(const x of [-4.08,4.16]){
        add('bar','#865632',x,1.286,-5.619,.194,2.71,.194);
        for(let k=0;k<6;k++){
          const t=k*tau/6;
          add('orb',palette(['#61b473','#a6d75e','#72ba59']),x+sin(t)*.677,2.96+.85*cos(t),-5.52+.431*sin(t*4),1.259,1.04,.96);
        }
        for(let i=0;i<9;i++)add('orb',i%2?'#ff9f40':'#f66c43',x+rnd()*1.66-.814,2.08+rnd()*1.567,-4.393,.137,.141,.126);
      }
      for(const s of [-1,1]){
        for(let i=0;i<11;i++){
          const x=s*(5.54+rnd()*.336),z=i*.905-4.87;
          add('orb',palette(['#5ca779','#8ac26b','#62b783']),x,.345,z,.82,.845+rnd()*.39,.825);
          add('orb','#a4cd72',x-.398*s,.353,z-.218,.475,.577,.463);
        }
        for(const y of [.321,.828])add('box','#b5854d',4.938*s,y,0,.135,.14,8.8);
      }
      for(const y of [.321,.83])add('box','#bd834d',0,y,-4.124,10.04,.124,.12);
      function fence(x,z,side){
        const h=.96+rnd()*.2;
        add('box','#ffefd2',x,.5*h,z,side?.123:.302,h,side?.302:.123);
        add('orb','#ffefd2',x,h-.008,z,side?.062:.151,.126,side?.151:.062);
        if(!side)add('bud','#b57540',x,.824,z+.065,.034,.037,.033);
      }
      for(let j=-10;j<=10;j++)fence(j*.468,-4.003,false);
      for(let j=-8;j<=7;j++)for(const s of [-1,1])fence(4.822*s,.472*j,true);
      // 两端の柱の間に、三角旗と丸い木の実飾りをつるす。
      for(const s of [-1,1]){
        add('bar','#b47745',s*2.844,1.412,-4.032,.082,2.826,.082);
        add('orb','#ffcd51',s*2.844,2.866,-4.032,.157);
      }
      for(let j=-6;j<=6;j++){
        const x=.435*j,y=2.163+.569*(x/2.86)**2,a=.137*x;
        add('box','#885b3b',x,y,-3.938,.477,.033,.043,a);
        add('cone',[col,'#ff904c','#fff1c7','#eb6372','#ffc33c','#62b7ae'][(j+6)%6],x+.154*sin(a),y-.162,-3.954,.211,.378,.054,Math.PI+a);
      }
      const flowers=['#fff7dd','#ff8b91','#ffb847','#e5cdff'];
      for(let i=0;i<45;i++){
        const x=i<26?-4.55+i*.359:(i%2?4.59:-4.63),z=i<26?-3.813+.091*sin(i*8.1):-3.2+(i-26)*.395;
        add('bud',i%2?'#77b754':'#479667',x,.161,z,.315,.188,.27);
        if(i%4===2)continue;
        const y=.32+rnd()*.309,r=.067+rnd()*.041;
        add('bud','#499860',x,y*.462,z,.036,y*.51,.036);
        for(let j=0;j<5;j++)add('bud',flowers[(i+1)%4],x+r*sin(j*tau/5),y+r*cos(j*tau/5),z+.013,r*.856,r*.86,r*.628);
        add('bud','#ffb530',x,y,z+.068,r*.766);
      }
      flush();
    }
    function loftFloor(c,w,h){
      // 蜂蜜色の幅広板、さねと木目。
      bar(c,0,0,w,h,'#a2634d');
      for(let j=0;j<23;j++){
        const y=j*46;
        for(let x=-rnd()*211;x<w;){
          const length=151+rnd()*161;
          const stripe=c.createLinearGradient(0,y,0,y+46);
          stripe.addColorStop(0,'#fad7ac');stripe.addColorStop(.1,'#f1c49b');
          stripe.addColorStop(.95,palette(['#d69371','#da9d78','#e8ac7c','#e2a985']));
          stripe.addColorStop(1,'#bd825c');bar(c,x,y,length-1,45,stripe);
          for(let k=0;k<6;k++){
            const a=y+6+rnd()*33;c.strokeStyle=k%2?'#ffe5c043':'#89412c22';c.lineWidth=.75+rnd();
            c.beginPath();c.moveTo(x+3,a);c.bezierCurveTo(x+length*.267,a+3,x+length*.79,a-6,x+length-3,a);c.stroke();
          }
          if(rnd()<.4)disk(c,x+.37*length,y+23,8,3,'#a7614125');x+=length;
        }
      }
      smudge(c,485,327,285,'#ffefbc70','#ffda8400');
      // 丸窓の反射。敷物を置いたときは自然に隠れる。
      c.save();c.translate(458,321);c.transform(1,0,-.416,.72,0,0);
      c.beginPath();c.arc(0,0,112,0,tau);c.clip();
      for(const x of [-118,5])for(const y of [-118,5])bar(c,x,y,113,113,'#fff9cd55');c.restore();
    }
    function poolFloor(c,w,h){
      // 淡い水色の焼きタイルと、寄せ木の縁どり。
      bar(c,0,0,w,h,'#a2bec0');
      for(let j=-1;j<15;j++)for(let i=-1;i<15;i++){
        const x=i*80-8,y=j*80+24;
        bar(c,x+1,y+1,78,78,palette(['#cee0d3','#c6dcd2','#c5dad5','#bfd7d5']));
        bar(c,x+3,y+3,74,1.8,'#fffee489');bar(c,x+3,y+4,1.8,73,'#fdffdf75');
        if((i+j)%2===0){disk(c,x+40,y+40,21,21,'#86acb017');arc(c,x+40,y+40,19,1,'#85a7a535');}
      }
      smudge(c,484,355,311,'#fff9cf84','#e9efce00');
      for(let i=0;i<41;i++){
        const x=rnd()*612+182,y=rnd()*247+164;
        c.strokeStyle='#fffee348';c.lineWidth=1+rnd()*3;c.beginPath();
        c.moveTo(x,y);c.quadraticCurveTo(x+41,y+12,x+65,y-3);c.stroke();
      }
      for(let i=0;i<20;i++)shine(c,243+rnd()*519,210+rnd()*247,4+rnd()*8,'#fffde887');
    }
    function wallPaint(sea){
      return texture(1024,512,(c,w,h)=>{
        bar(c,0,0,w,h,wash(c,h,sea?['#405d71','#709b9f','#a4c6b6']:['#8a789f','#d4bbce','#ffe2c1']));
        if(!sea){
          for(let x=0;x<1024;x+=43)bar(c,x,0,10,512,'#fff2e414');
          for(let i=0;i<123;i++){
            const x=rnd()*w,y=rnd()*h;
            if(i%3===0)shine(c,x,y,4+rnd()*6,'#ffefc292');
            else disk(c,x,y,2.1,2.1,'#fff4d8bb');
          }
          for(let x=0;x<1024;x+=64){
            bar(c,x,420,63,94,'#b68060');bar(c,x+2,422,5,91,'#d79a71');
            bar(c,x,420,63,8,'#7a443453');
          }
        } else {
          for(let j=0;j<10;j++)for(let k=-1;k<10;k++){
            const x=k*112+(j%2)*56,y=j*56;
            bar(c,x+1,y+1,110,54,palette(['#aacbd228','#e2e8d51b','#26486819']));
            bar(c,x+2,y+2,109,2,'#f7fce737');bar(c,x,y+55,113,1,'#3c676832');
          }
          for(let i=0;i<64;i++)arc(c,rnd()*w,rnd()*h,3+rnd()*13,1.6,'#c6fdf433');
          bar(c,0,456,1024,56,'#496d74');
        }
        const base=sea?456:420;
        bar(c,0,base-6,1024,12,sea?'#355164':'#74482e');
        bar(c,0,base-7,1024,5,sea?'#e8b771':'#f2c28d');
        bar(c,0,498,1024,14,sea?'#254457':'#754730');
      });
    }
    function roomWalls(stage,sea,add){
      const tex=wallPaint(sea);
      panel(stage,'奥の壁',new T.PlaneGeometry(10.42,5.2),tex,0,2.6,-4.2);
      const sides=tex.clone();sides.wrapS=T.RepeatWrapping;sides.repeat.set(1.35,1);sides.needsUpdate=true;
      for(const s of [-1,1])panel(stage,'横の壁',new T.PlaneGeometry(14.04,5.2),sides,5.2*s,2.6,2.8,-s*Math.PI/2);
      const trim=sea?'#355164':'#925033',edge=sea?'#e7a954':'#d9955b';
      add('box',trim,0,.091,-4.133,10.41,.182,.116);
      add('box',edge,0,.19,-4.122,10.4,.044,.135);
      for(const s of [-1,1]){
        add('box',trim,s*5.141,.091,2.8,.115,.182,14);
        add('box',edge,s*5.138,.19,2.8,.129,.042,14);
        add('box',trim,s*5.045,2.6,-4.046,.273,5.2,.266);
        add('box',edge,s*5.045,2.6,-3.903,.084,5.2,.024);
      }
      // 額縁の外側は、低いカメラでも壁の終端を見せない。
      const roof=mount(stage,new T.Mesh(new T.PlaneGeometry(10.41,14.04),
        new T.MeshBasicMaterial({color:sea?'#354f64':'#9e7292',toneMapped:false})),'天井');
      roof.position.set(0,5.199,2.8);roof.rotation.x=Math.PI/2;
    }
    function evening(c,w,h){
      bar(c,0,0,w,h,wash(c,h,['#443a79','#7068ae','#f5b0ac','#ffdcaa']));
      smudge(c,316,153,138,'#ffde8791','#f7dd8700');
      disk(c,316,145,62,62,'#fff0a6');
      // 一筆の三日月。空の色が欠けた部分に透ける。
      const sky=wash(c,h,['#443a79','#7068ae','#f5b0ac','#ffdcaa']);
      disk(c,337,125,56,56,sky);
      for(let i=0;i<79;i++){
        const x=rnd()*w,y=rnd()*.661*h;
        if(Math.hypot(x-316,y-145)<68)continue;
        if(i%4===1)shine(c,x,y,6+rnd()*9,'#fff7c4');else disk(c,x,y,1.8,1.8,'#fffbce');
      }
      for(const [x,y] of [[150,252],[447,294],[-7,175]]){
        for(let j=-2;j<=2;j++)disk(c,x+29*j,y+Math.abs(j)*6,39,25-Math.abs(j)*6,'#ffe6d8ab');
      }
      for(let k=0;k<3;k++)for(let i=0;i<7;i++){
        disk(c,i*98-38,421+52*k+sin(k+i)*41,159,105,['#8e80b2','#545780','#273b66'][k]);
      }
      for(let i=0;i<25;i++)disk(c,96+rnd()*313,388+rnd()*36,2.6,3.5,'#ffce80');
    }
    function attic(){
      const {add,flush}=parts(upstairs);floor(upstairs,loftFloor);roomWalls(upstairs,false,add);
      for(const s of [-1,1]){
        add('box','#914627',s*2.595,4.227,-4.03,5.736,.23,.24,-s*.393);
        add('box','#e6a76e',s*2.595,4.23,-3.9,5.736,.064,.042,-s*.393);
        add('box','#ab6942',s*2.44,2.25,-4.079,.182,4.45,.191);
        add('box','#eab679',s*2.44,2.25,-3.974,.044,4.45,.044);
      }
      panel(upstairs,'おやすみの空',new T.CircleGeometry(1.338,64),texture(512,512,evening),0,2.577,-4.144,0,true);
      add('rim','#734334',0,2.577,-4.08,1.385,1.385,1.177);
      add('bead','#ffcb78',0,2.577,-3.995,1.30,1.30,.94);
      add('box','#efb975',0,1.109,-3.968,3.22,.124,.373);
      add('box','#865033',0,1.026,-3.963,3.05,.065,.239);
      add('box','#ffd394',0,2.577,-4.058,.069,2.567,.08);
      add('box','#ffd394',0,2.28,-4.053,2.547,.07,.08);
      for(const s of [-1,1]){
        // 波の形に落ちる布と房。窓台は背面に収め、左奥の寝床をよける。
        for(let i=0;i<4;i++){
          const x=s*(1.58+i*.117);
          add('orb',i%2?'#a392cb':'#8d78b1',x,3.18,-3.948,.19,1.05,.113,s*.145);
          add('orb',i%2?'#9885be':'#a995cc',x,.5+1.22,-3.935,.163,.713,.168,-s*.138);
        }
        add('orb','#fec266',s*1.85,2.142,-3.807,.395,.081,.133);
        add('star','!#ffdb72',s*1.854,2.15,-3.666,.152);
        for(let i=0;i<3;i++){
          const x=(2.922+i*.697)*s,y=[2.482,1.954,2.748][i];
          const top=5.191-Math.abs(x)*.409;
          add('bar','#ffd688',x,(y+top)/2,-3.956,.018,top-y,.018);
          add('orb','#ffd078',x,y+.315,-3.956,.058);
          add('star',i%2?'!#fff2ac':'!#ffca64',x,y,-3.916,i===1?.267:.182);
          const tex=glimmer();
          panel(upstairs,'星の灯',new T.PlaneGeometry(1.36,1.36),tex,x,y,-4.12,0,true).material.transparent=true;
        }
      }
      flush();
    }
    let haze;
    function glimmer(){
      return haze || (haze=texture(64,64,c=>smudge(c,32,32,32,'#ffdf8fb9','#ffe48700')));
    }
    function deepSea(c,w,h){
      bar(c,0,0,w,h,wash(c,h,['#b3f2dd','#51bfce','#397d9d','#294765']));
      // 水面から差しこむ光。設置した水槽より控えめな色で魚の影を流す。
      for(let i=0;i<10;i++){
        const x=rnd()*w*1.3;
        c.fillStyle=wash(c,h,['#f6ffd757','#faffc600']);
        c.beginPath();c.moveTo(x,0);c.lineTo(x+11+rnd()*50,0);
        c.lineTo(x-110,h);c.lineTo(x-254,h);c.fill();
      }
      for(let i=0;i<28;i++){
        const x=rnd()*w,y=rnd()*h*.83;
        arc(c,x,y,3+rnd()*9,1.5,'#dbfff780');
        disk(c,x-2,y-2,1.75,1.45,'#f3ffffb0');
      }
      for(let j=0;j<14;j++){
        const x=66+rnd()*(w-126),y=111+sin(x*.009)*54+rnd()*146,r=(j%5+4)*2;
        const color=j%3===2?'#dbfff3be':'#16506b84';
        c.save();c.translate(x,y);c.rotate(.12*sin(j*.714));
        disk(c,0,0,r,r*.411,color);c.fillStyle=color;
        c.beginPath();c.moveTo(-r*.64,0);c.lineTo(-r*1.44,-r*.47);c.lineTo(-r*1.44,r*.47);c.fill();c.restore();
      }
      for(let j=0;j<2;j++)for(let i=0;i<21;i++){
        const x=i*56-40;
        const y=h-(58+.132*Math.abs(x-w/2)+rnd()*33)+42*j;
        disk(c,x,y+48,78,65,j?'#234766':'#2d687e');
        for(let k=-1;k<=1;k++)disk(c,x+k*19,y,9,37+rnd()*52,j?'#234766':'#2d687e',k*.365);
      }
    }
    function gallery(){
      const {add,flush}=parts(cellar);
      floor(cellar,poolFloor);roomWalls(cellar,true,add);
      const glass=texture(1024,512,deepSea);
      panel(cellar,'海の回廊',new T.CircleGeometry(1,64),glass,0,2.588,-4.116,0,true).scale.set(2.026,1.057,1);
      add('rim','#22485a',0,2.588,-4.055,2.128,1.142,.991);
      add('bead','#dfa458',0,2.588,-3.972,2.154,1.169,.878);
      add('bead','#448884',0,2.588,-3.926,2.04,1.092,.71);
      for(let k=0;k<16;k++)add('orb','#ffdc8f',2.158*sin(k*tau/16),2.588+1.178*cos(k*tau/16),-3.926,.056,.056,.047);
      for(const s of [-1,1]){
        const x=3.137*s;
        add('box','#2d4f60',x,2.6,-4.064,.31,5.19,.222);
        add('bar','#53847a',x,2.6,-3.967,.158,5.2,.158);
        for(const h of [.27,1.5,3.12,4.67])add('bar','#de9656',x,h,-3.967,.17,.107,.17);
        add('bell','#a06b44',x,2.74,-3.749,.258,.207,.258);
        add('bar','!#ffdf92',x,2.384,-3.754,.184,.549,.184);
        add('bar','#945432',x,2.07,-3.753,.247,.11,.247);
        for(const i of [-1,1])add('bar','#af693d',x+i*.148,2.361,-3.627,.024,.56,.024);
        const p=panel(cellar,'ランタンの灯',new T.PlaneGeometry(2.1,2.1),glimmer(),x,2.38,-3.793,0,true);
        p.material.transparent=true;p.material.depthWrite=false;
        for(let i=0;i<4;i++){
          const y=1.45+i*.575,z=-3.95,a=i*.687;
          add('bead',i%2?'#8bd4cb':'#7bb4b1',s*(4.01+.32*sin(3*a)),y,z,.132+i*.029);
        }
      }
      add('box','#e8ae67',0,4.249,-4.04,10.21,.124,.161);
      add('box','#3e635e',0,4.38,-4.056,10.23,.137,.148);
      flush();
    }
    meadow();attic();gallery();
    return {yard,upstairs,cellar};
  }
  g.AdditionRooms={build};
})(typeof window!=='undefined'?window:globalThis);
