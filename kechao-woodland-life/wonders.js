/* 絵本の風景。地図もキャラクターも共有しない飾り。広場ごとに近くの分だけ描画。 */
(function(g){
'use strict';
function kit(T,group) {
  const mats=new Map(), shapes=new Map();
  function mesh(geo,col,x,y,z,par=group){
    if(typeof col==='string'){
      if(!mats.has(col))mats.set(col,col[0]==='!'?new T.MeshBasicMaterial({color:col.slice(1),toneMapped:false}):new T.MeshStandardMaterial({color:col,roughness:.86}));
      col=mats.get(col);
    }
    const m=new T.Mesh(geo,col);m.position.set(x,y,z);m.userData.noLine=true;m.userData.noCast=true;par.add(m);return m;
  }
  function unit(k){if(!shapes.has(k))shapes.set(k,k===0?new T.SphereGeometry(1,12,9):k===1?new T.BoxGeometry():new T.OctahedronGeometry(1));return shapes.get(k);}
  const form=k=>(c,x,y,z,w,h,d,p)=>{const m=mesh(unit(k),c,x,y,z,p);m.scale.set(w,h,d);return m;};
  const groupAt=(x,y,z,par=group)=>{const q=new T.Group();q.position.set(x,y,z);par.add(q);return q;};
  return {mesh,orb:form(0),box:form(1),gem:form(2),groupAt};
}
// 花や房を1つの描画命令にまとめる。
function bunch(T,par,parts) {
  const geo=new T.SphereGeometry(1,parts.length>128?6:10,parts.length>128?4:7);
  const a=geo.attributes.position,paint=[];
  for(let i=0;i<a.count;i++){
    const y=.68+.39*a.getY(i);
    paint.push(y,.93*y+.047,.82*y+.116);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(paint,3));
  const b=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true}),parts.length);
  const p=new T.Object3D();
  parts.forEach(([c,x,y,z,s,h,d,rz,ry,rx],i)=>{
    p.position.set(x,y,z);p.rotation.set(rx||0,ry||0,rz||0,'YXZ');p.scale.set(s,h,d);p.updateMatrix();
    b.setMatrixAt(i,p.matrix);b.setColorAt(i,new T.Color(c));
  }); b.userData.noLine=b.userData.noCast=true; b.frustumCulled=false;par.add(b);
}
// 地面を覆う葉と一緒に房で置く。森を歩く道の中心はあける。
function flowerDrifts(T,parent,patches,colors,leaves) {
  const parts=[];
  patches.forEach(([cx,cz,r,n,seed],ii)=>{
    for(let i=0;i<n;i++){
      const turn=i*2.399+seed, rr=r*Math.sqrt((i+.23)/n), x=cx+rr*Math.cos(turn), z=cz+rr*Math.sin(turn);
      const k=.56+.37*(.5+.5*Math.sin(i*2.77+seed))+.16*(i%5===0), angle=turn*.7+.3, y=(.16+.10*(i%4))*k;
      for(let j=0;j<4;j++){
        const b=j*1.57+angle, d=(.16+.013*(i%7))*k;
        parts.push([leaves[(i+j+ii)%leaves.length],x+Math.cos(b)*d,.043+.03*(j%2),z+Math.sin(b)*d,.218*k,.041*k,.092*k,.19,-b,.08]);
      }
      if((i+ii)%6===0)continue;
      // Short stems end inside their leaves. Upward cupped petals read against the forest floor.
      parts.push([leaves[1],x,y*.48,z,.019*k,y*.55,.021*k,.12,angle]);
      const color=colors[(ii+(i%7===1?1:0))%colors.length];
      for(let j=0;j<5;j++){
        const b=j*1.257+angle;
        parts.push([color,x+.093*k*Math.cos(b),y+.01*k,z+.093*k*Math.sin(b),.088*k,.03*k,.057*k,.21,-b,.05]);
      }
      parts.push(['#d2a357',x,y+.03*k,z,.055*k,.039*k,.057*k]);
    }
  });bunch(T,parent,parts);
}
function fins(T,K,x,z,par) {
  const q=K.groupAt(x,.058,z,par);
  K.orb('#ff9a45',0,0,0,.09,.06,.25,q);
  K.gem('#ffcd78',0,0,-.24,.14,.036,.105,q);
  return q;
}
function butterfly(K,c,p) {
  const q=K.groupAt(0,0,0,p);
  q.wings=[-1,1].map(i=>{
    const w=K.groupAt(0,0,0,q);
    K.orb(c,i*.091,.035,.05,.121,.033,.11,w);
    K.orb('!#ffaf32',i*.065,.023,-.07,.071,.031,.066,w);
    K.orb('!#fffcd9',i*.136,.064,.07,.033,.011,.033,w);
    return w;
  });
  return q;
}
function fly(q,t){q.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*(.45+.68*Math.sin(t*19)));q.rotation.y=t;}
function rainbow(T,K,p,r){
  const b=K.groupAt(0,0,0,p);
  ['#ff947e','#ffcb71','#fff38b','#80e9b8','#7fd6ff','#d5adff'].forEach((c,i)=>{
    const m=K.mesh(new T.RingGeometry(r*(.78+i*.036),r*(.818+i*.036),48,1,0,Math.PI),
      new T.MeshBasicMaterial({color:c,transparent:true,opacity:.74,toneMapped:false,side:T.DoubleSide,depthWrite:false}),0,0,0,b);
    m.renderOrder=1;
  });
  return b;
}
// 小物の色を少しずつ変えて寄せ植えにする。1株ずつ同じ形をまとめて描く。
function berries(T,parent,fruit,large=false){
  const green=[],red=[];
  if(large){
    for(let j=0;j<8;j++){
      const a=j*.785,x=Math.cos(a),z=Math.sin(a),h=2.36+.29*Math.sin(3*a);
      green.push([j%2?'#59963f':'#327046',.69*x,h,.69*z,.677,.623,.68]);
      green.push(['#87b33d',.663*x,h+.343,.691*z,.52,.45,.54]);
      red.push(['#e84335',x*1.31,h-.197,z*1.31,.176,.163,.177],
        ['#a0c54b',x*1.31+.078,h-.03,z*1.31,.111,.046,.06,.44],
        ['#ffddae',x*1.42,h-.119,z*1.42,.045,.038,.046]);
    }
    green.push(['#4f913b',0,2.95,0,1.02,.839,.983]);
  }else{
    green.push(['#2c704b',0,.34,0,.54,.384,.502]);
    for(let j=0;j<9;j++){
      const a=j*2.4,x=Math.cos(a),z=Math.sin(a),h=.265+(j%3)*.105,d=.36+(j%2)*.053;
      green.push([j%2?'#4e8938':'#328159',x*.342,h,z*.342,.292,.226,.278],
        [j%2?'#8fb737':'#709e32',x*d,h+.175,z*d,.169,.088,.154,x*.46],
        ['#97c14d',x*.192,h+.254,z*.192,.132,.104,.155,z*.55]);
      red.push([j%2?'#f14245':'#bf1f47',x*.569,h+.157,z*.569,.098,.111,.096],
        ['#ff6360',x*.547+z*.119,h+.094,z*.547-x*.119,.064,.079,.071],
        ['#ffe2c2',x*.619-.012,h+.236,z*.619,.029,.024,.028]);
    }
  }
  bunch(T,parent,green); bunch(T,fruit,red);
}
function moss(T,parent,x,z,r){
  const clumps=[];
  for(let j=0;j<12;j++){
    const a=j*2.4,d=.477+.175*Math.cos(a*4);
    clumps.push([['#467447','#619139','#86ac42'][j%3],x+Math.sin(a)*r*d,r*(.853-.31*d),z+Math.cos(a)*r*d,r*.321,r*.169,r*.264]);
    if(j%3===0)clumps.push(['#ecd984',x+Math.sin(a)*r*d,r*(1.012-.31*d),z+Math.cos(a)*r*d,.053,.052,.055]);
  }
  bunch(T,parent,clumps);
}
function woods(T,scene,camera) {
  const root=new T.Group();scene.add(root);root.visible=false;
  const K=kit(T,root),{mesh,orb,box,gem,groupAt}=K;
  const zones=[],closeup=[];
  function cover(q,r){
    const v=new T.Vector3();q.getWorldPosition(v);closeup.push({q,r,v});
  }
  function zone(x,z,r=19){const q=groupAt(x,0,z);zones.push([q,x,z,r]);return q;}
  const grass=zone(0,12), pink=zone(22,26),sp=zone(-38,-13),sky=zone(-46,42,24),riv=zone(19,-3),deep=zone(0,-27),sh=zone(-20,-2);
  flowerDrifts(T,grass,[[-4.2,-3.2,1.7,13,2], [4.7,-1.2,1.6,12,7],[-6.5,2.9,2.1,15,12],
    [5.3,3.8,1.5,10,4],[-3.7,6.9,1.5,9,6],[5.4,7.4,1.6,13,8],[6.9,-6.1,1.5,10,9]],
    ['#e9c36e','#f3dd9a','#efdcb9','#e4c2b1'],['#426740','#59824a','#77a057']);
  flowerDrifts(T,pink,[[-5,-3.6,2.6,18,5],[4.9,-3.6,2.3,18,3],[-4.4,2,2.65,21,8],
    [4.7,1.8,2.4,19,14],[1.3,5.6,2.2,15,7]],
    ['#cb889c','#e4a5b0','#eed9ce','#dfa7bb'],['#4a764c','#669355','#81a660']);
  const flowerBow=rainbow(T,K,pink,4.6);
  flowerBow.position.set(0,.23,-8.8);
  const skyArc=rainbow(T,K,sky,9);skyArc.position.set(0,.4,-10);
  const clouds=[];
  for(let j=0;j<8;j++){
    const q=groupAt(Math.sin(j*.91)*13,1+j%4,Math.cos(j*.91)*13,sky);clouds.push(q);
    orb('#88c67d',0,.65,0,1.63,.46,1.5,q);gem('#876d74',0,-.12,0,1.32,1.59,1.24,q);
    for(let i=0;i<5;i++)orb('#fffaff',i*.86-1.8,.12+Math.sin(i*1.79)*.3,.98,.99,.71,.76,q);
  }
  for(let i=0;i<5;i++){
    const a=i*1.28,u=groupAt(Math.cos(a)*5.75,0,Math.sin(a)*5.75,sp);
    cover(u,.64);
    for(let j=-1;j<=1;j++){
      const crystal=gem(j===0?'#88f0fd':'#b798ff',j*.28,.61,.07*j,.32,j===0?1.58:1.1,.32,u);
      crystal.rotation.z=-j*.51;crystal.material.emissive.set('#224878');
      if(!j){const gl=g.Look.glow(T,'#5beeff',1.84,.62);gl.position.set(0,1.19,.09);u.add(gl);}
    }
  }
  for(let j=0;j<4;j++){
    const a=j*1.61+.66;
    const q=groupAt(Math.cos(a)*9.5,0,Math.sin(a)*9.5,deep);q.rotation.y=-a;cover(q,1.4);
    for(let i=-1;i<=1;i+=2){
      box('#587873',i*1.4,1,0,.51,2.2,.64,q);
      box('#96ac83',i*1.4,2,0,.82,.22,.86,q);
      orb('#498c4f',i*1.4,.25,.35,.7,.33,.47,q);
    }
    mesh(new T.TorusGeometry(1.4,.31,6,14,Math.PI),'#628378',0,2.18,0,q);
    gem('!#fbdfa0',0,3.56,.33,.19,.29,.09,q);
  }
  const nightCaps=[],nightGarden=groupAt(0,0,0,sh);
  nightGarden.visible=false;
  const giant=groupAt(0,0,-7.9,sh);
  for(const d of [-1,1]){
    const stalk=groupAt(d*3.82,0,d*.51,giant);
    cover(stalk,1.82);
    stalk.rotation.z=d*.117;
    mesh(new T.CylinderGeometry(.379,.65,3.47,12),'#ffe1ce',0,1.57,0,stalk);
    const fringe=[];
    for(let j=0;j<24;j++){
      const a=j*.261799;
      fringe.push([j%2?'#ffd397':'#ffe7ad',1.39*Math.cos(a),2.471,1.32*Math.sin(a),.252,.15,.229]);
    }
    for(let j=0;j<16;j++){
      const a=j*.392699;
      fringe.push([j%3?'#723e69':'#a24f70',.559*Math.cos(a),.162,.524*Math.sin(a),.29,.246,.292]);
    }
    bunch(T,stalk,fringe);
    orb(d<0?'#9650b4':'#dd5b73',0,3.37,0,2.264,1.199,2.136,stalk);
    orb('#ffd292',0,2.872,0,2.149,.36,2.019,stalk);
    const dots=[];
    for(let j=0;j<14;j++){
      const a=j*2.4;
      dots.push(['#fbeab8',2.219*Math.cos(a),3.224+.18*Math.sin(a*3),2.074*Math.sin(a),.131,.137,.142]);
    }
    for(let j=0;j<11;j++){
      const a=j*2.4,u=.38+j*.049;
      dots.push(['#ffeed5',2.25*u*Math.sin(a),3.37+1.17*Math.sqrt(1-u*u),2.13*u*Math.cos(a),.219,.102,.209]);
    }
    bunch(T,stalk,dots);
    const sparkle=g.Look.glow(T,'#ed94ff',3.41,.65);sparkle.position.set(0,2.3,1.05);stalk.add(sparkle);
  }
  for(let i=0;i<12;i++){
    const q=groupAt(Math.sin(i*2.4)*(5+i%5),0,Math.cos(i*2.4)*(5+i%5),nightGarden);
    orb('#f9d7b7',0,.22,0,.103,.254,.103,q);
    const c=orb('#bf61cb',0,.43,0,.32,.17,.32,q);
    c.material.emissive.set('#ac349e');nightCaps.push(c);
    orb('!#ffeeb5',.09,.55,.124,.064,.024,.053,q);
  }
  const fish=[fins(T,K,0,0,riv),fins(T,K,0,0,riv)];
  const mill=groupAt(10.4,0,-4.6,riv);cover(mill,1.33);
  const wheel=groupAt(-1.04,1.09,0,mill);wheel.rotation.y=-1.34;
  mesh(new T.TorusGeometry(1.03,.082,6,24),'#80452b',0,0,0,wheel);
  for(let i=0;i<8;i++){
    let a=i*Math.PI/4;
    box('#bd743d',Math.cos(a),Math.sin(a),0,.2,.11,.56,wheel).rotation.z=a;
    if(i<4)box('#9a5e37',0,0,0,2.15,.083,.084,wheel).rotation.z=a;
  }
  box('#ffcc86',.6,1.07,0,1.68,2.32,2.2,mill);
  mesh(new T.ConeGeometry(2.16,1.37,4),'#a44e34',.6,2.72,0,mill).rotation.y=.785;
  box('#733d2c',-.259,1.64,0,.13,.66,.71,mill);
  box('!#ffed99',-.335,1.64,0,.036,.48,.54,mill);
  box('#91492e',.71,.57,1.12,.72,1.17,.047,mill);
  orb('!#ffd26d',.92,.49,1.16,.052,.052,.04,mill);
  for(const i of [-1,1]){
    box('#9c5939',.6+i*.75,1.08,1.12,.12,2.12,.139,mill);
    box('#90482d',-.28,1.09,i*.96,.14,2.15,.13,mill);
  }
  box('#9e593b',.6,2.12,0,1.96,.115,2.34,mill);
  const stones=[];
  for(let i=0;i<64;i++){
    const z=i%32*.79-12.25,x=9+.255*z+(i<32?-1:1)*1.65;
    if(Math.abs(z+.75)>1.45)stones.push([['#82a288','#bcb5a4','#7bb774'][i%3],x,.046,z,.214+(i%4)*.048,.12+(i%3)*.035,.45]);
  }
  bunch(T,riv,stones);
  const flier=butterfly(K,'!#ffe361',grass),fairy=butterfly(K,'!#a1ffef',sp);
  gem('!#fff8ad',0,.09,0,.076,.18,.076,fairy);
  const halo=g.Look.glow(T,'#adfffd',1.13,.82);fairy.add(halo);
  orb('!#fff8da',0,.262,0,.093,.103,.093,fairy);
  for(const side of [-1,1])orb('#374561',side*.04,.274,.085,.011,.018,.012,fairy);
  const rockMoss=[];
  for(const [x,z,r] of [[-4,14,.9],[7,11,.7],[-22,-6,1],[21,-6,.9],[-3,-24,1.1],[5,-30,.9],[24,30,.8],[-19,30,.8],[44,-10,.9],[-41,-9,.8]]){
    for(let j=0;j<7;j++)rockMoss.push([j%2?'#418261':'#75a246',x+Math.cos(j*2.4)*r*.77,.085,z+Math.sin(j*2.4)*r*.77,.29,.18,.25]);
  }
  bunch(T,root,rockMoss);
  // リズムの異なる花びら・落ち葉を、1つのメッシュで薄く舞わせる。
  const leafShape=new T.Shape();
  leafShape.moveTo(-1,0);leafShape.quadraticCurveTo(-.18,.97,1,0);leafShape.quadraticCurveTo(.22,-.95,-1,0);
  const leaf=new T.InstancedMesh(new T.ShapeGeometry(leafShape,4),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),26);
  leaf.frustumCulled=false;root.add(leaf);const node=new T.Object3D();
  // おくのもりの大木。うねる根は道のふちにだけ置く。
  const bark=document.createElement('canvas');bark.width=256;bark.height=256;
  const ink=bark.getContext('2d');
  ink.fillStyle='#573839';ink.fillRect(0,0,256,256);
  for(let j=-1;j<29;j++){
    ink.beginPath();
    for(let k=0;k<=256;k+=4)ink.lineTo(j*9+Math.sin(k*.082+j)*2+Math.cos(k*.024+j*.5)*6,k);
    ink.lineWidth=2+(j%3)*1.9;ink.strokeStyle=['#6c4740','#503238','#714d43','#543433'][Math.abs(j)%4];ink.stroke();
  }
  const barkMap=new T.CanvasTexture(bark);barkMap.encoding=T.sRGBEncoding;
  const brown=new T.MeshStandardMaterial({map:barkMap,roughness:.98});
  const roots=new T.BufferGeometry(),verts=[],faces=[],uv=[];
  for(let j=0;j<9;j++){
    const a=j*.698,dx=Math.cos(a),dz=Math.sin(a);
    for(let i=0;i<=12;i++){
      const t=i/12,d=1+3.2*t,dy=1.95*Math.exp(-5*t)-.09;
      for(let k=0;k<=8;k++){
        const v=k*.7854,rad=.59*(1-t)+.025,side=Math.cos(v)*rad+.25*Math.sin(t*6+j);
        const n=verts.length/3;
        verts.push(dx*d-dz*side,dy+rad*Math.sin(v)*1.09,dz*d+dx*side);
        uv.push(k/19,t);
        if(k&&i)faces.push(n-10,n-1,n,n-10,n,n-9);
      }
    }
  }
  roots.setIndex(faces);roots.setAttribute('position',new T.Float32BufferAttribute(verts,3));roots.setAttribute('uv',new T.Float32BufferAttribute(uv,2));roots.computeVertexNormals();
  brown.side=T.DoubleSide;
  for(let i=0;i<3;i++){
    const tree=groupAt([-8.6,8.3,-7][i],0,[-7,-5,9][i],deep);cover(tree,1.8);
    mesh(new T.CylinderGeometry(.91,1.63,13,18),brown,0,6.15,0,tree);
    mesh(roots,brown,0,0,0,tree);
    const parts=[];
    for(let j=0;j<54;j++){
      const a=j*.69,d=1.56+.19*Math.cos(j);
      parts.push([j%3?'#518143':'#8db64b',Math.cos(a)*d,.42+.21*Math.sin(j),Math.sin(a)*d,.34,.31,.27]);
    }
    bunch(T,tree,parts);
  }
  const particleGeo=new T.BufferGeometry(),points=new Float32Array(72*3);
  const pc=new T.BufferAttribute(points,3);particleGeo.setAttribute('position',pc);
  const mat=new T.PointsMaterial({size:.124,color:'#ffdb66',transparent:true,opacity:.84,depthWrite:false,map:g.Look.glowTex(T)});
  const motes=new T.Points(particleGeo,mat);motes.frustumCulled=false;root.add(motes);
  // 天候の変化は冒険ごと、同じ景色の中では繰り返し通知しない。
  let elapsed=0,afterRain=false,golden=false,shower=false;
  const arc=rainbow(T,K,root,8),gold=butterfly(K,'!#ffda26',root);
  const trail=groupAt(0,0,0);
  gem('!#fff8a5',0,0,0,.13,.13,.12,trail);
  for(let i=0;i<6;i++)orb('!#ffe1a1',i*.27,.14*i,0,.16-.019*i,.08-.01*i,.06,trail);
  function reset(bonus,stars){
    root.visible=true;elapsed=0;afterRain=false;golden=bonus;shower=stars;arc.visible=trail.visible=gold.visible=false;
  }
  function update(dt,t,p,area,night,weather,lite,record,clearRain) {
    elapsed+=dt;
    for(const [q,x,z,r] of zones)q.visible=(p.x-x)**2+(p.z-z)**2<r*r;
    const dx=camera.position.x-p.x,dz=camera.position.z-p.z,L=Math.hypot(dx,dz)||1;
    for(const {q,v,r} of closeup){
      if(!q.parent.visible)continue;
      const x=v.x-p.x,z=v.z-p.z,s=(x*dx+z*dz)/L;
      q.visible=!(s>-.32&&s<L+r&&Math.abs(x*dz-z*dx)/L<r+.64);
    }
    clouds.forEach((q,i)=>{q.visible=!lite||i%2===0;q.position.y=1+i%4+.32*Math.sin(t+i);});
    flier.position.set(Math.sin(t)*1.74,1.12+Math.sin(t*3)*.27,1.6+Math.cos(t));fly(flier,t);
    fairy.position.set(Math.sin(t)*2,1.37+Math.sin(t*3)*.3,Math.cos(t)*2);fly(fairy,t);
    wheel.rotation.z+=dt*.66;
    fish.forEach((q,i)=>{const z=4.2*Math.sin(t*.67+i*3.14);q.position.set(9+.25*z+(i?-.5:.4),.052,z);q.rotation.y=.25+(Math.cos(t*.67+i*3.14)>0?0:Math.PI);});
    const pinkness=area==='hana'||area==='hanabiraarena', violet=area==='shroom';
    nightGarden.visible=night>.5;
    if(nightGarden.visible){
      nightGarden.scale.y=Math.min(1,elapsed*.68);
      nightCaps[0].material.emissiveIntensity=1.85+.63*Math.sin(t*2);
    }
    if(violet&&night>.5&&elapsed>2)record('glow');
    leaf.visible=!violet&&weather!=='rain'&&area!=='kumofuwaarena'&&area!=='river';
    if(leaf.visible){
      leaf.count=lite?(pinkness?11:5):pinkness?26:15;
      leaf.material.color.set(pinkness?'#ff9ec5':area==='deep'?'#9ecc6d':'#d8c64e');
      for(let i=0;i<leaf.count;i++){
        const a=i*2.4+t*.81, v=.09+.018*(i%3);
        node.position.set(p.x+((i*17.71-p.x%12+120)%12)-6+.73*Math.sin(a),.09+(i*2.67+6-(t*.72)%6)%6,p.z+((i*3.9-p.z%11+110)%11)-6+.55*Math.cos(a));
        node.rotation.set(a*2,Math.cos(a*1.3),Math.sin(a*1.8)*1.94);
        node.scale.set(v,pinkness?v*1.7:v,1);node.updateMatrix();leaf.setMatrixAt(i,node.matrix);
      }
      leaf.instanceMatrix.needsUpdate=true;
    }
    const n=lite?20:72;particleGeo.setDrawRange(0,n);
    mat.color.set(pinkness?'#ff9abe':violet?'#f8c4ff':area==='spring'?'#77ffff':'#ffeb89');
    mat.size=pinkness?.31:violet?.38:.24;
    motes.visible=weather!=='rain';
    for(let i=0;i<n;i++){
      const x=i*7.61,z=i*13.73;
      pc.setXYZ(i,(x-p.x%18+180)%18+p.x-9+Math.sin(t+i)*.58,
        .14+((i*2.49+(pinkness?6-(t*.55)%6:t*.29))%6),(z-p.z%18+180)%18+p.z-9);
    }
    pc.needsUpdate=true;
    if(weather==='rain'&&elapsed>24&&!afterRain){afterRain=true;clearRain();record('rainbow');}
    arc.visible=afterRain&&elapsed<51;
    if(arc.visible){arc.position.set(p.x-14*dx/L,.6,p.z-14*dz/L);arc.rotation.y=Math.atan2(dx,dz);}
    gold.visible=golden&&elapsed>3&&elapsed<28;
    if(gold.visible){
      gold.position.set(p.x+(dz*Math.sin(t)*1.3-dx*2.36)/L,1.2+Math.sin(3*t)*.3,p.z-(dz*2.36+dx*Math.sin(t)*1.3)/L);fly(gold,t);
      if(elapsed>4)record('gold');
    }
    trail.visible=night>.5&&shower&&elapsed>3&&elapsed<18;
    if(trail.visible){
      const u=(elapsed-3)%5;
      trail.position.set(p.x+((5-u*2.25)*dz-7*dx)/L,4.5-u*.78,p.z-((5-u*2.25)*dx+7*dz)/L);trail.rotation.y=Math.atan2(dx,dz);if(elapsed>4)record('stars');
    }
  }
  return {root,reset,update};
}

function outing(T,F) {
  const K=kit(T,F.group),{mesh,box,orb,groupAt}=K;
  const mill=groupAt(-7.1,0,3.1);
  mill.rotation.y=.33;
  mesh(new T.CylinderGeometry(.83,1.16,3.02,14),'#edd4a4',0,1.5,0,mill);
  mesh(new T.ConeGeometry(1.33,1.24,14),'#6b8564',0,3.47,0,mill);
  box('#8e482c',0,.55,1.045,.63,1.13,.15,mill);
  for(const side of [-1,1]){
    orb('#723929',.69*side,1.3,.717,.197,.255,.083,mill).rotation.y=.73*side;
    orb('!#ffeb9b',.69*side,1.3,.759,.151,.214,.082,mill).rotation.y=.73*side;
    box('#bf633b',.71*side,1.01,.812,.493,.11,.148,mill).rotation.y=.73*side;
  }
  mesh(new T.TorusGeometry(1.143,.068,5,22),'#b66742',0,.23,0,mill).rotation.x=Math.PI/2;
  const rotor=groupAt(0,2.47,1.18,mill);
  for(let j=0;j<4;j++){
    const q=groupAt(0,0,0,rotor);q.rotation.z=j*Math.PI/2;
    box('#875029',0,.96,0,.095,1.98,.117,q);
    box('#ffefd2',.231,1.27,0,.4,1.38,.07,q);
    box('#d7a267',.23,1.79,.043,.404,.14,.02,q);
  }
  orb('#f9ad39',0,0,.08,.21,.21,.13,rotor);
  F.colliders.push({x:-7.1,z:3.1,r:1.1});
  // 風車の軒下に、手紙の投函口と花。これらは風車の既存当たり判定内。
  box('#a26143',.67,.64,.74,.35,.39,.33,mill);
  box('#d88868',.67,.868,.79,.49,.087,.47,mill);
  box('#754b36',.67,.75,.917,.22,.039,.019,mill);
  box('#fff0c7',.67,.655,.916,.12,.073,.021,mill).rotation.z=.1;
  const millFlowers=[];
  for(let j=0;j<13;j++){
    const a=-.88+j*.151,x=Math.sin(a)*.89,z=Math.cos(a)*.91;
    millFlowers.push([j%3?'#809d62':'#537954',x,.115,z,.092,.129,.084]);
    millFlowers.push([['#f6bf77','#f4dbab','#e7a0a8'][j%3],x,.239+(j%3)*.04,z,.058,.062,.059]);
  }
  bunch(T,mill,millFlowers);

  // 浅い小川と、どこからでも渡れる低い板橋。水面も地面のタップを遮らない。
  const h=g.Field.BROOK;
  const brook=groupAt(h.x,.021,h.z);brook.rotation.y=h.yaw;
  const water=mesh(new T.PlaneGeometry(2*h.halfLength,2*h.halfWidth),'#5abbb1',h.mid,0,0,brook);
  water.rotation.x=-Math.PI/2;water.userData.noLine=true;
  water.material=new T.ShaderMaterial({
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{time:{value:0}}]),fog:true,
    vertexShader:`varying vec2 coord;varying vec2 worldXZ;
      #include <fog_pars_vertex>
      void main(){coord=uv;worldXZ=(modelMatrix*vec4(position,1.)).xz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader:`uniform float time;varying vec2 coord;varying vec2 worldXZ;
      #include <fog_pars_fragment>
      void main(){
        if(length(worldXZ-vec2(9.,-5.))<2.98)discard;
        float side=smoothstep(.59,1.,abs(coord.y-.5)*2.+sin(coord.x*52.)*.04);
        float bend=sin(coord.x*38.-time*1.3+sin(coord.y*16.)*.94);
        float wisps=smoothstep(.82,.99,sin(coord.y*86.+sin(coord.x*32.-time)*.8))*smoothstep(.5,.95,bend);
        vec3 col=mix(vec3(.078,.37,.40),vec3(.34,.57,.43),side)+wisps*vec3(.16,.20,.18);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        #include <fog_fragment>
      }`
  });
  // Older crossing is a low stone ford. The nearby repairable wooden bridge
  // keeps its own coordinates/collision and reads as the thing to build.
  const ford=groupAt(h.bridgeX,.019,0,brook);
  const stone=new T.SphereGeometry(1,9,5);
  for(let i=-3;i<=3;i++){
    const z=i*.294, x=(i%2?.037:-.042), w=.77+Math.cos(i*1.8)*.045;
    const b=mesh(stone,['#a4aa95','#c1b7a0','#9aa896'][Math.abs(i)%3],x,.043,z,ford);
    b.scale.set(w,.126,.208);b.rotation.y=.075*Math.sin(i*2.7);
    const moss=mesh(stone,i%2?'#7b8f58':'#879849',x+(i%2?.48:-.47),.104,z+.026,ford);
    moss.scale.set(.19,.027,.091);
  }
  const ripples=groupAt(0,.025,0,brook);
  const foam=[];
  for(let i=0;i<24;i++){
    const x=-2.56+(i*2.41)%6.99;if(Math.abs(x-1.7)<.94)continue;
    foam.push([i%2?'#aaffee':'#6ce5df',x,0,.521*Math.cos(i*6.82),.118+.068*(i%3),.012,.028]);
  }
  bunch(T,ripples,foam);
  const pebbles=[];
  for(let i=0;i<28;i++) {
    const x=11.5+.48*(i>>1);
    if(Math.abs(x-13.7)<1)continue;
    pebbles.push([i%3?'#92a796':'#d2bda1',x,.066,-5+.19*(x-12)+(i%2?.77:-.77),.29,.123,.2]);
  }
  bunch(T,F.group,pebbles);
  const fish=fins(T,K,0,0,F.group);
  const gate=groupAt(-11.3,0,-8.9);gate.scale.y=1.58;
  mesh(new T.TorusGeometry(1.62,.16,7,24,Math.PI),'#805732',0,.12,0,gate);
  const arch=[];
  for(let j=0;j<26;j++){
    const a=Math.PI*j/25;arch.push([j%3?'#58934b':'#84c34d',Math.cos(a)*1.62,.17+Math.sin(a)*1.62,0,.27,.26,.23]);
    if(j%2)arch.push([j%4===1?'#fff1ad':'#ff93a4',Math.cos(a)*1.62,.15+Math.sin(a)*1.62,.23,.12,.12,.095]);
  }
  // アーチの表と裏に花、てっぺんだけ淡いクリームのリボン。
  for(let j=0;j<21;j++){
    const a=Math.PI*j/20;
    arch.push([['#efd4c8','#f2ba99','#fff1cf'][j%3],Math.cos(a)*1.58,.16+Math.sin(a)*1.61,-.19,.15,.122,.083]);
    if(j%4===0)arch.push(['#fff1cf',Math.cos(a)*1.63,.17+Math.sin(a)*1.61,.29,.09,.078,.078]);
  }
  bunch(T,gate,arch);
  orb('#ffe8b3',0,1.71,.27,.105,.082,.052,gate);
  const knot1=orb('#f9d397',-.17,1.74,.25,.143,.065,.038,gate);
  const knot2=orb('#f9d397',.17,1.74,.25,.143,.065,.038,gate);
  knot1.rotation.z=-.41;knot2.rotation.z=.41;

  // 小さな飛び石と花がアーチの先のたからばこまで続く。
  const trail=[],seeds=[];
  for(let i=0;i<19;i++){
    const f=i/18,x=-9.84-f*2.97+.359*Math.sin(f*6.283),z=-6.23-5.2*f;
    trail.push([['#e1b577','#e6cd94','#cfab7b'][i%3],x,.017,z,.268,.029,.192]);
    for(let side of [-1,1]){
      const X=x+side*(.449+.136*Math.sin(3*i));
      trail.push([i%2?'#75a339':'#528b56',X,.063,z,.141,.129,.156]);
      if(i%2)trail.push([side===1?'#ffc887':'#fff4bd',X,.186,z,.088,.061,.092]);
    }
    if(i%3===1)seeds.push(orb('!#fff4a7',x,.21,z,.05,.059,.05,F.group));
  }
  bunch(T,F.group,trail);
  const secret=butterfly(K,'!#fff08c',gate);
  let seen=false;
  return (dt,t,p,record)=>{
    ripples.position.x=.155*Math.sin(t*2);
    seeds.forEach((m,j)=>{const a=.5+.5*Math.sin(3*t-j*1.13);m.position.y=.148+.16*a;m.scale.setScalar(.032+.022*a);});
    rotor.rotation.z-=dt*.48;fish.position.set(9+1.6*Math.cos(t),.076,-5+.89*Math.sin(t));fish.rotation.y=-t;
    secret.position.set(Math.sin(t)*.52,1+Math.sin(t*2.76)*.28,.12);fly(secret,t);
    const near=Math.hypot(p.x+11.3,p.z+8.9)<1.7;
    if(near&&!seen)record('path');
    seen=near;
    water.material.uniforms.time.value=t;
  };
}
function room(T,grp,win,pane,folds){
  const K=kit(T,grp),{orb,box,mesh,groupAt}=K;
  const wall=groupAt(0,0,-4.02);
  // 壁ぎわの絵本とぬいぐるみ。もともとの棚と家具のおける床を空ける。
  const shelf=groupAt(-1.14,0,.056,wall);
  const wood='#a66240', maple='#d69059';
  function softBoard(w,h,d,round,y,col){
    const l=-w/2,b=-h/2,r=w/2,u=h/2,a=round;
    const edge=new T.Shape();edge.moveTo(l+a,b);edge.lineTo(r-a,b);edge.quadraticCurveTo(r,b,r,b+a);
    edge.lineTo(r,u-a);edge.quadraticCurveTo(r,u,r-a,u);edge.lineTo(l+a,u);edge.quadraticCurveTo(l,u,l,u-a);
    edge.lineTo(l,b+a);edge.quadraticCurveTo(l,b,l+a,b);
    mesh(new T.ExtrudeGeometry(edge,{depth:d-.032,curveSegments:4,bevelThickness:.016,bevelSize:.014,bevelSegments:2}),col,0,y,.016-d/2,shelf);
  }
  softBoard(2.36,.88,.37,.1,.49,wood);
  softBoard(2.55,.125,.53,.057,.966,maple);
  softBoard(2.44,.096,.45,.044,.118,maple);
  box('#79402c',0,.49,.189,2.17,.69,.032,shelf);

  for(const x of [-1.12,1.12])orb(maple,x,.5,.163,.071,.45,.093,shelf);
  // 絵本のとなりは工房の小引き出し。
  for(let i=0;i<5;i++){
    const col=['#f19c69','#69b29d','#ffd47d','#5794a4','#f38462'][i],h=.47+.064*(i%3);
    const book=groupAt(-.926+i*.174,.17+h/2,.253,shelf);
    box(col,0,0,0,.157,h,.211,book);box('#ffedb7',0,.12,.108,.116,.052,.016,book);
    if(i===4)book.rotation.z=-.21;
  }
  box(wood,.049,.494,.241,.061,.691,.263,shelf);
  for(let i=0;i<2;i++){
    const drawer=groupAt(.578,.328+i*.331,.264,shelf);
    box(i?'#86c6aa':'#41877b',0,0,0,.94,.31,.196,drawer);
    orb('#ffeead',0,0,.108,.071,.062,.056,drawer);
  }
  const vase=groupAt(-.33,1.03,.17,wall);
  orb('#f48b62',0,.119,0,.16,.135,.142,vase);
  mesh(new T.CylinderGeometry(.088,.056,.128,12),'#ffeabd',0,.236,0,vase);
  for(const j of [-1,1])orb('#539363',j*.06,.337,0,.099,.044,.064,vase).rotation.z=j*.62;
  orb('#ffd15c',0,.433,0,.079,.086,.072,vase);
  function teddy(x,y,z,k){
    const q=groupAt(x,y,z,wall); q.scale.setScalar(k);
    orb('#bb6e39',0,.27,0,.24,.27,.15,q);
    orb('#db914e',0,.57,0,.285,.26,.225,q);
    for(const i of [-1,1]){
      orb('#a6613a',i*.214,.764,0,.103,.104,.089,q);orb('#ffd1a7',i*.214,.764,.062,.06,.06,.042,q);
      orb('#462925',i*.117,.594,.218,.028,.034,.03,q);orb('#dc9047',i*.17,.116,.124,.112,.102,.115,q);
    }
    orb('#fff1cc',0,.49,.195,.12,.083,.052,q);orb('#562e21',0,.538,.248,.044,.03,.022,q);
    orb('#349985',0,.345,0,.258,.056,.176,q);return q;
  }
  teddy(-2.02,1.019,.15,.72);
  const light=groupAt(.91,0,.122,wall);
  // どんぐりのランプ。光源とシェーダーの中心は従来の位置。
  mesh(new T.CylinderGeometry(.049,.087,.824,10),'#945434',0,.437,0,light);
  orb(wood,0,.087,0,.299,.091,.241,light);
  orb('!#ffdd8e',0,.919,0,.282,.317,.277,light);
  orb('#8b4e34',0,1.122,0,.321,.169,.31,light);
  mesh(new T.TorusGeometry(.297,.031,8,22),'#d58342',0,1.082,0,light).rotation.x=Math.PI/2;
  for(const j of [-1,1])orb('#61ab79',j*.091,1.304,0,.118,.049,.062,light).rotation.z=j*.47;
  const halo=g.Look.glow(T,'#ffae42',2.33,.52);halo.position.set(0,.97,-.13);light.add(halo);
  // 既存のランプ・窓の位置で光を床と壁に投影。家具・タップの当たり判定には加えない。
  const daylight={value:1},clock={value:0};
  function spill(x,y,z,width,height,vertical,windowLight) {
    const mat=new T.ShaderMaterial({
      defines:{PANE:windowLight?1:0},uniforms:{daylight,clock},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 st;
        void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;uniform float daylight,clock;
        void main(){
          #if PANE == 1
          vec2 p=vec2(st.x*1.32+.36*st.y,st.y);
          vec2 edge=(1.-smoothstep(vec2(.65),vec2(.93),abs(p)))*(.35+.65*smoothstep(vec2(.012),vec2(.12),abs(p)));
          float a=edge.x*edge.y*(.135+.024*sin(clock*.8+p.x*4.+p.y));
          vec3 c=mix(vec3(.33,.57,.97),vec3(1.,.865,.52),daylight);
          #else
          float a=pow(max(0.,1.-dot(st,st)),2.)*(.36-.22*daylight+.015*sin(2.*clock));
          vec3 c=vec3(1.,.49,.15);
          #endif
          gl_FragColor=vec4(c,a);
        }`
    });
    const m=new T.Mesh(new T.PlaneGeometry(width,height),mat);
    if(!vertical)m.rotation.x=-Math.PI/2;
    m.position.set(x,y,z);m.userData.noLine=m.userData.noCast=m.userData.sh=true;
    m.raycast=()=>{};grp.add(m);return m;
  }
  const bounce=[spill(.91,1.14,-4.188,3.64,2.5,true,false),spill(.91,.009,-3.69,3.71,3.21,false,false),
    spill(win.position.x+.37,.0105,-1.75,3.3,2.44,false,true)];
  const trim=groupAt(0,.25,-.15,wall);
  box('#93c6ac',0,.111,0,11,.644,.06,trim);
  box('#f6dc9a',0,.43,0,11,.067,.095,trim);
  box('#46917e',0,-.21,0,11,.072,.09,trim);
  const dots=[];
  for(let j=0;j<15;j++){
    const a=j/14; dots.push([j%2?'#ffd780':'#8ddac8',-4.9+a*2,2.42-.43*Math.sin(a*3.14),.06,.049,.076,.04]);
  }
  bunch(T,wall,dots);
  // 夜の青い陰と、ランプの届く範囲。壁紙を替えても下地の色は書き換えない。
  // 家具の配置前に、部屋の造り付け部分だけに設定する。主人公やおともは対象外。
  const treated=new Set();
  grp.traverse(o=>{
    const m=o.material;
    if(!m?.isMeshStandardMaterial || treated.has(m))return;
    treated.add(m);
    m.customProgramCacheKey=()=> 'storybook-room-v1';
    m.onBeforeCompile=sh=>{
      sh.uniforms.day=daylight;
      sh.vertexShader='varying vec3 roomPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nroomPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader='varying vec3 roomPoint;uniform float day;\n'+sh.fragmentShader.replace('#include <output_fragment>',`
        if(day<.999){
          vec3 delta=roomPoint-vec3(.91,1.07,-3.88);
          float pool=1./(1.+.83*dot(delta,delta));
          vec3 moon=vec3(.26,.34,.57)+pool*vec3(1.08,.54,.14);
          outgoingLight*=mix(moon,vec3(1.),day);
        }
        #include <output_fragment>`);
    };
  });
  const image=new Image(); image.src='story/vistas.webp';
  const c=document.createElement('canvas');c.width=384;c.height=256;
  const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
  const draw=(t,night)=>{
    ctx.fillStyle='#182751';ctx.fillRect(0,0,384,256);
    if(night){
      for(let i=0;i<33;i++){
        ctx.fillStyle=i%2?'#ffedb4':'#fcfaff';ctx.beginPath();ctx.arc(i*157%384,22+i*39%211,1.65+.75*Math.cos(i+t*1.3),0,6.29);ctx.fill();
      }
      ctx.fillStyle='#fff1b5';ctx.beginPath();ctx.arc(287,76,40,0,6.29);ctx.fill();
      ctx.fillStyle='#182751';ctx.beginPath();ctx.arc(305,61,36,0,6.29);ctx.fill();
      ctx.fillStyle='#255168';
      for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(i*59,266,48+18*Math.cos(i),0,6.29);ctx.fill();}
    }else{
      if(!image.naturalWidth)return;
      ctx.drawImage(image,31+19*Math.sin(t*.16),2,448,282,0,0,384,256);
    }
    if(pane.material.map!==tex){pane.material.map=tex;pane.material.needsUpdate=true;}
    tex.needsUpdate=true;
  };
  let last=-9,prev;
  return (t,sleep,lite)=>{
    const h=new Date().getHours(), night=sleep||h>=18||h<6;
    if(t-last>(lite?.85:.27)||prev!==night){draw(t,night);last=t;prev=night;}
    folds.forEach((q,i)=>{q.rotation.z=(i<4?-1:1)*(.068+.032*Math.sin(t*1.6+i*.27));q.position.z=.13+.035*Math.cos(t*1.2+i*.36);});
    halo.material.opacity=(night?.9:.46)+.04*Math.sin(2*t);
    for(const patch of bounce)patch.visible=!lite;
    clock.value=t;daylight.value=night?0:1;
    return night;
  };
}
g.Wonders={woods,outing,room,kit,bunch,berries,moss};
})(window);
