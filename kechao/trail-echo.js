/* 森のこだま. Three small hand-placed places, not another checklist or
   combat prerequisite. Items and notes are claimed exactly once in the same
   game save as the existing inventory. No date, RNG, audio or skill required. */
(function(g){
'use strict';
const locs=[
 {id:'chime',x:-10.9,z:16.7,name:'風の鈴',where:'かぜの のはら',item:'petal',image:'mugitsuno',
  text:'風が 金の鈴を ならした。ムギツノが ツノを さげたら、よこへ！',col:'#f8cb66'},
 {id:'pool',x:49,z:-9.1,name:'水鏡の石',where:'みずうみのほとり',item:'uroko',image:'mizukagami',
  text:'水の輪が ひろがった。輪の外に よけよう。水の子には 雷が きくよ。',col:'#89e8e8'},
 {id:'caps',x:-24.45,z:4.1,name:'ひかりキノコ',where:'きのこのもり',item:'mushroom',image:'marunokogai',
  text:'かさの 下が ぴかり。ぐるぐるの あとは、わざ１ と わざ２ の チャンス。',col:'#e2b1fb'}
];
const tau=2*Math.PI;
const $=s=>document.getElementById(s);
const gap=(p,l)=>Math.hypot(p.x-l.x,p.z-l.z);
function create(ctx){
  const {X,A,Care,sound}=ctx,{T,scene,me,Sound}=X;
  const root=new T.Group();root.name='KechaoEchoLandmarks';
  const mats={};
  function mat(hex,emit=0){
    const k=hex+'|'+emit;
    return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:emit,roughness:.81,metalness:.02}));
  }
  function mesh(n,g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);o.userData.noLine=true;n.add(o);return o;
  }
  const stone=new T.IcosahedronGeometry(1,2),orb=new T.SphereGeometry(1,12,9),drop=new T.IcosahedronGeometry(1,0);
  const tor=new T.TorusGeometry(1,.022,4,24);
  const twig=new T.CylinderGeometry(.65,1,1,5);
  const bell=new T.LatheGeometry([new T.Vector2(0,.40),new T.Vector2(.067,.384),new T.Vector2(.105,.355),new T.Vector2(.136,.28),new T.Vector2(.149,.153),new T.Vector2(.166,.087),
    new T.Vector2(.184,.054),new T.Vector2(.231,.029),new T.Vector2(.225,.008),new T.Vector2(.175,.018),new T.Vector2(.146,.074),
    new T.Vector2(.113,.23),new T.Vector2(.091,.30),new T.Vector2(0,.332)],20);
  const capShape=[[0,.60],[.18,.586],[.34,.536],[.50,.465],[.643,.365],[.76,.257],
    [.855,.156],[.94,.085],[.99,.032],[1,-.004],[.96,-.043],[.86,-.084],[.59,-.114],[0,-.120]];
  const cap=new T.LatheGeometry(capShape.map(([x,y])=>new T.Vector2(x,y)),24);
  {
    const c=[],v=cap.attributes.position;
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),y=v.getY(i),z=v.getZ(i),r=Math.hypot(x,z),a=Math.atan2(x,z);
      const s=.91+.077*Math.sin(a*7+r*6)*r+.042*Math.cos(15*x+6*z);
      c.push(s, s*(1-.13*r+.13*y), s*(1+.11*r));
    }
    cap.setAttribute('color',new T.Float32BufferAttribute(c,3));
  }
  const gill=new T.LatheGeometry([new T.Vector2(0,.03),new T.Vector2(.28,.065),new T.Vector2(.56,.1),new T.Vector2(.91,.11),
    new T.Vector2(.83,.02),new T.Vector2(.55,-.056),new T.Vector2(0,-.08)],22);
  const leaf=new T.LatheGeometry([new T.Vector2(0,.035),new T.Vector2(.45,.075),new T.Vector2(.91,.037),new T.Vector2(1,.06),
    new T.Vector2(.97,-.015),new T.Vector2(0,-.025)],9,0,tau-.40);
  const m0=mat('#654733'),moss=mat('#82a95d'),linen=mat('#eacc90'),cel=mat('#cde98a',.17),pink=mat('#ef9ba5'),bud=mat('#fff0b3',.49);
  const pave=mat('#9b9487'),iron=mat('#617477'),teal=mat('#599972'),waterlight=mat('#adfcf3',.53),reed=mat('#a4b568');
  const och=mat('#bb8947',.10),gold=mat('#f6cb76',.16),wood=mat('#886149'),shroom=mat('#b5729b',.14),lilac=mat('#cb8da6',.13);
  shroom.vertexColors=lilac.vertexColors=true;
  const wax=mat('#ffe8c3',.14);
  function contact(n,legs){
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 p;void main(){float z=1.-smoothstep(.23,1.,length(p));gl_FragColor=vec4(.12,.14,.096,z*.25);}'});
    for(const [x,z,s,l] of legs){
      const o=mesh(n,new T.CircleGeometry(s,18),m,x,.012,z);o.rotation.x=-Math.PI/2;o.scale.y=l||.66;
    }
  }
  function rock(n,x,z,s=.4,m=pave){
    const q=mesh(n,stone,m,x,.11*s,z);q.scale.set(s,s*.53,s*.83);q.rotation.y=x*5.1+z*4.1;return q;
  }
  function stick(n,a,b,r,m){
    const v=new T.Vector3(...a),w=new T.Vector3(...b).sub(v);
    const o=mesh(n,twig,m,v.x+w.x*.5,v.y+w.y*.5,v.z+w.z*.5);
    o.scale.set(r,w.length(),r);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.normalize());return o;
  }
  function seed(n,x,z,h,bend,i){
    stick(n,[x,0,z],[x+bend*.44,h*.52,z],.026,reed);
    stick(n,[x+bend*.44,h*.52,z],[x+bend,h,z+.07],.018,reed);
    for(let j=0;j<5;j++){
      const l=mesh(n,orb,i%2?linen:gold,x+bend+(j%2?.038:-.038),h-j*.085,z+.051);
      l.scale.set(.055,.114,.046);l.rotation.z=(j%2?.59:-.63)+bend;
    }
  }
  function flower(n,x,y,z,si,cl){
    const ylo=mesh(n,orb,gold,x,y,z);ylo.scale.set(si*.38,si*.24,si*.38);
    for(let i=0;i<6;i++){
      const a=i*tau/6,l=mesh(n,orb,cl,x+si*.6*Math.sin(a),y+.045,z+si*.6*Math.cos(a));
      l.rotation.y=a;l.rotation.x=.3;l.scale.set(si*.29,si*.15,si*.54);
    }
  }
  function tidyDraws(n,except=null){
    const batch=new Map();
    for(const o of n.children){
      if(o===except||!o.isMesh||o.isInstancedMesh)continue;
      const k=o.geometry.uuid+o.material.uuid,bin=batch.get(k)||[];
      bin.push(o);batch.set(k,bin);
    }
    for(const list of batch.values()){
      if(list.length<3)continue;
      const sample=list[0],ink=new T.InstancedMesh(sample.geometry,sample.material,list.length);
      ink.name='landmark-static';ink.userData.noLine=true;ink.frustumCulled=false;
      list.forEach((o,i)=>{o.updateMatrix();ink.setMatrixAt(i,o.matrix);n.remove(o);});
      ink.instanceMatrix.needsUpdate=true;n.add(ink);
    }
  }
  function marker(n,y,col){
    // Small in-world "sound" icon made of lit crystal, not a printed card.
    const a=mesh(n,drop,mat(col,.48),0,y,0);a.scale.set(.115,.145,.105);
    return {a,y};
  }
  function musicTree(n,res){
    const points=[[-.48,.04,-.48],[-.61,.35,-.49],[-.61,.84,-.49],[-.53,1.37,-.46],[-.33,1.98,-.39],[.06,2.34,-.28],[.62,2.42,-.13],[.93,2.27,.04]];
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    contact(n,[[-.48,-.48,.76],[.77,-.68,.42]]);
    mesh(n,new T.TubeGeometry(curve,22,.095,10,false),wood);
    stick(n,[-.52,.58,-.48],[-.21,.95,-.59],.048,wood);
    stick(n,[-.2,.94,-.59],[-.11,1.17,-.67],.034,wood);
    const path=new T.CatmullRomCurve3(points.slice(1).map(([x,y,z])=>new T.Vector3(x-.04,y,z+.045)));
    mesh(n,new T.TubeGeometry(path,17,.016,6,false),m0);
    const loc=[[-.28,2.07,-.38],[.15,2.36,-.25],[.59,2.40,-.14]];
    loc.forEach(([x,y,z],i)=>{
      const q=new T.Group();q.position.set(x,y-.075,z);n.add(q);
      const l=.31+i*.16;
      stick(q,[0,0,0],[0,-l,0],.017,linen);
      const b=mesh(q,bell,i===1?och:gold,0,-l-.28,0);
      b.scale.setScalar(.84+.08*i);
      const r=mesh(q,tor,och,0,-l-.263,0);
      r.rotation.x=Math.PI/2;r.scale.setScalar((.84+.08*i)*.219);
      stick(q,[0,-l-.16,0],[0,-l-.35,0],.014,m0);
      mesh(q,drop,gold,0,-l-.35,0).scale.set(.042,.055,.042);
      res.swing.push(q);
    });
    for(let i=0;i<12;i++){
      const aa=i*2.40,r=.64+(i%4)*.23,xx=-.29+Math.cos(aa)*r,zz=-.38+Math.sin(aa)*r;
      if(zz>.45&&xx>.22)continue;
      seed(n,xx,zz,.55+(i%5)*.117,.09+(i%4)*.046,i);
    }
    rock(n,-.63,-.48,.43,moss);
    flower(n,-.85,.095,.17,.22,pink);flower(n,.81,.079,-.71,.18,pink);
    res.signal=marker(n,1.41,'#fff3ae');
  }
  function pool(n,res){
    for(let i=0;i<8;i++){
      const a=i*2.4,r=i===0?0:.53+(i%4)*.23,xx=Math.cos(a)*r,zz=Math.sin(a)*r;
      const q=rock(n,xx,zz,i===0?.85:.20+(i%3)*.10,i===0?iron:i%2?moss:pave);
      if(i===0){q.rotation.z=-.19;q.position.y=.27;q.scale.set(.79,.48,.61);}
    }
    contact(n,[[0,0,1.08],[.52,-.67,.45]]);
    const top=mesh(n,drop,waterlight,.04,.80,-.01);top.scale.set(.18,.32,.16);top.rotation.z=.25;
    for(let j=0;j<3;j++){
      const etch=mesh(n,tor,mat('#b8dad4',.18),-.015+.16*j,.573-.036*j,.02+.043*j);
      etch.rotation.set(-Math.PI*.48,0,.35);etch.scale.setScalar(.15-.033*j);
    }
    const pad=mesh(n,leaf,teal,.59,.13,-.85);pad.rotation.y=-1.3;pad.scale.set(.43,.86,.40);
    flower(n,.59,.20,-.85,.21,pink);
    for(let i=0;i<10;i++){
      const x=.75+Math.sin(i*2.1)*.73,z=-.76+Math.cos(i*1.21)*.48,y=.58+(i%4)*.13;
      stick(n,[x,0,z],[x-.16,y,z+.08],.018,reed);
      const o=mesh(n,orb,och,x-.16,y,z+.08);o.scale.set(.043,.104,.044);o.rotation.z=.19;
    }
    // Stone at the walking edge; real lily pads and wavelets just beyond it.
    const pond=new T.Group();pond.position.set(3.17,.027,.48);n.add(pond);
    for(let i=0;i<5;i++){
      const x=.87+Math.sin(i*2.4)*.79,z=Math.cos(i*2.4)*.54,s=.18+(i%3)*.16;
      const p=mesh(pond,leaf,i%2?moss:teal,x,.03,z);p.scale.set(s,1,s*.95);p.rotation.y=i*2.3;
      if(i%2===0)flower(pond,x,.062,z,.17,i===0?lilac:pink);
    }
    res.pool=pond;res.signal=marker(n,1.50,'#bafaf4');
  }
  function fungi(n,res){
    const cups=[[-.96,.18,.56,.67],[-.36,-.34,1.29,1.21],[.78,-.64,.79,.67],[.63,.39,.45,.48],[-1.3,-.64,.37,.35],[-.37,.81,.34,.41]];
    contact(n,cups.map(([x,z,h,s])=>[x,z,s*.46+.14,.82]));
    for(let i=0;i<cups.length;i++){
      const [x,z,h,s]=cups[i],q=new T.Group();
      q.position.set(x,i===0?.08:0,z);q.rotation.z=(i%2===0?-.075:.10);q.rotation.x=.03*(i-2);n.add(q);
      const stem=mesh(q,orb,linen,0,h*.48,0);stem.scale.set(.21*s,h*.57,.21*s);
      mesh(q,cap,i%2?shroom:lilac,0,h,0).scale.set(s,s*.85,s);
      const underside=mesh(q,gill,mat(i%2?'#fbcfaf':'#fbd8d8',.23),0,h-.122*s,0);
      underside.scale.set(s*.98,s*.36,s);
      for(let j=0;j<7;j++){
        const t=j%3,a=j*tau/7+i,r=[.29,.54,.71][t],spotW=[.062,.091,.077][t]*s;
        const f=[.55,.434,.30][t];
        const d=mesh(q,orb,wax,r*s*Math.cos(a),h+s*(f*.85+.006),r*s*Math.sin(a));
        d.scale.set(spotW,.021*s,spotW*.80);
        d.rotation.y=a;d.rotation.x=-.31-r*.53;
      }
      res.swing.push(q);
    }
    rock(n,-.83,.46,.59,moss);
    rock(n,1.03,.71,.36,pave);
    res.signal=marker(n,2.21,'#efd3ff');
  }
  const realms=locs.map((l,i)=>{
    const n=new T.Group();n.name=l.id;n.position.set(l.x,0,l.z);root.add(n);
    const r={l,n,i,swing:[],ripples:[],dots:[],seen:false,blush:0};
    [musicTree,pool,fungi][i](n,r);
    // Batch static leaves, seed heads and cap flecks once. The three little
    // groups sleep completely outside of view range, including their meshes.
    tidyDraws(n,r.signal.a);
    for(const q of r.swing)tidyDraws(q);
    if(r.pool)tidyDraws(r.pool);
    for(let j=0;j<3;j++){
      const m=new T.MeshBasicMaterial({color:l.col,transparent:true,opacity:0,depthWrite:false});
      r.ripples.push(mesh(n,tor,m,0,.048+j*.011,0));r.ripples[j].rotation.x=-Math.PI/2;
    }
    for(let j=0;j<12;j++)r.dots.push(mesh(n,drop,mat(j%3===0?'#fff4c4':l.col,.64)));
    return r;
  });
  let current=null,curDist=Infinity,clock=0,cinema=0,last=null,tag=null,area=null,calm=0;
  const action=$('echoListen'),flag=$('echoFlag');
  const saved=()=>{
    const a=ctx.advData().starEcho;
    return a&&typeof a==='object'&&!Array.isArray(a)?a:{};
  };
  const count=()=>locs.filter(l=>saved()[l.id]===1).length;
  function sync(){
    const got=saved();
    for(const r of realms)r.seen=got[r.l.id]===1;
  }
  function prepare(){
    sync();
    const list=$('echoCards'),total=count();
    list.replaceChildren();$('echoTotal').textContent=total+' / '+locs.length;
    locs.forEach(l=>{
      const b=document.createElement('li'),t=document.createElement('b'),p=document.createElement('span');
      const got=saved()[l.id]===1;b.classList.toggle('got',got);
      t.textContent=(got?'♪ '+l.name:'○ まだ 聞いていない')+'　｜　'+l.where;
      p.textContent=got?l.text:'小さな音を さがしてみよう。';
      b.append(t,p);list.append(b);
    });
  }
  function listen(){
    if(!A.active||A.paused||!root.parent||!current||cinema>.1||curDist>2.84||A.target?.aggro&&A.target.hp>0||ctx.P().hp<=0)return;
    const {l}=current;
    Sound.unlock();sound('echo-'+l.id);last=l;current.blush=2.55;
    const s=saved(),first=s[l.id]!==1,t=ctx.trip();if(!t)return;
    let result=l.text;
    if(first){
      s[l.id]=1;ctx.advData().starEcho=s;current.seen=true;
      Care.take(X.s(),l.item);t.items[l.item]=(t.items[l.item]||0)+1;
      const gain=X.itemName(l.item)+' ＋1',howMany=count(),done=howMany===locs.length;
      ctx.addNote({id:'echo-'+l.id,echo:1,count:howMany,title:l.name,image:l.image,
          text:l.name+'　'+gain,earned:done?'森の３つの おとが そろった！':l.text});
      X.save();
      result=l.text+'　'+gain;
      if(done)sound('echo-done');
    }
    $('echoName').textContent=(first?'♪ '+count()+' / '+locs.length+'　':'♪ ')+l.name;
    $('echoWords').textContent=result;
    cinema=first?4.25:2.65;flag.hidden=false;action.hidden=true;
  }
  action.onclick=listen;
  function enter(){
    sync();scene.add(root);current=null;last=tag=area=null;clock=cinema=calm=0;
    for(const r of realms)r.blush=0;
    action.hidden=true;flag.hidden=true;
  }
  function exit(){root.removeFromParent();action.hidden=true;flag.hidden=true;current=null;tag=area=null;}
  function step(dt,p,combat){
    clock+=dt;cinema=Math.max(0,cinema-dt);
    if(!cinema||combat)flag.hidden=true;
    if(combat)calm=.55;else calm=Math.max(0,calm-dt);
    const near=realms.map(r=>[r,gap(p,r.l)]).sort((a,b)=>a[1]-b[1]);
    [current,curDist]=near[0];
    const seen=curDist<2.68&&calm<=0&&cinema<.1&&ctx.P().hp>0;
    const key=seen?current.l.id+current.seen:null;
    action.hidden=!seen;
    if(tag!==key){
      tag=key;
      if(seen){
        action.dataset.site=current.l.id;
        $('echoAct').textContent=current.seen?'もういちど 聞く':'耳を すます';
        $('echoPlace').textContent=current.l.name;
        action.setAttribute('aria-label',current.l.name+'　'+$('echoAct').textContent);
      }
    }
    for(const [r,d] of near){
      r.n.visible=d<26;
      if(!r.n.visible)continue;
      r.blush=Math.max(0,r.blush-dt);
      const t=clock+r.i*3.86;
      const bloom=r.blush>0?Math.sin(Math.PI*Math.max(0,Math.min(1,1-r.blush/2.55))):0;
      for(let k=0;k<r.swing.length;k++) {
        const q=r.swing[k];
        if(r.i===0)q.rotation.x=Math.cos(t*1.79+k*.832)*(.16+bloom*.21);
        else q.rotation.z=.10*(k%2?1:-1)+.032*Math.sin(t*1.32+k)+.073*bloom*Math.cos(t*3.2+k);
      }
      if(r.pool)r.pool.position.y=.025+.018*Math.sin(clock*1.45);
      const m=r.signal.a;m.visible=!r.seen||r.blush>0;
      if(m.visible){
        m.position.y=r.signal.y+.105*Math.sin(t*2.03);m.rotation.set(t*.40,t*.78,.26);
      }
      for(let j=0;j<r.ripples.length;j++){
        const a=r.ripples[j],f=(t*(r.i===1?.62:.43)+j/3)%1;
        a.material.opacity=(.17+bloom*.72)*(1-f)*(r.i===1?1:.78);
        a.scale.setScalar(.40+f*(r.i===0?1.22:1.74));
        a.position.x=r.i===1?3.92:0;a.position.z=r.i===1?.56:0;
      }
      for(let j=0;j<r.dots.length;j++){
        const v=r.dots[j],a=j*tau/12+t*(r.i===0?1.08:.57),c=(t*.23+j*.381)%1;
        v.visible=(j<5||bloom>.16)&&d<14;
        if(v.visible){
          const rad=.34+(r.i===0?c*1.81:.64+c*.52)+bloom*.61;
          v.position.set(rad*Math.cos(a)+(r.i===1?.8:0),.20+c*(r.i===1?.96:1.89)+bloom*.46,rad*Math.sin(a));
          v.rotation.set(a*.55,a,.7);v.scale.setScalar((.025+.010*(j%3))*(.6+.65*Math.sin(Math.PI*c))*(1+1.05*bloom));
        }
      }
    }
    if(curDist<(area?12.8:10.3))area=current.l.id;
    else area=null;
    return area;
  }
  function map(c,x,y){
    c.save();
    for(const l of locs){
      if(!saved()[l.id]&&gap(me.root.position,l)>17.5)continue;
      const u=x(l.x),v=y(l.z);
      c.beginPath();c.arc(u,v,8.5,0,tau);c.fillStyle=l.col;c.fill();
      c.lineWidth=1.5;c.strokeStyle='#33282c';c.stroke();
      c.fillStyle='#3c3541';c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';
      c.fillText('♪',u,v+.7);
    }
    c.restore();
  }
  return {prepare,enter,exit,step,map,quietSpot:p=>locs.some(l=>gap(p,l)<3.82),status:()=>({heard:count(),near:tag?current.l.id:null,last:last?.id||null,area})};
}
g.StarEcho={create};
})(window);

