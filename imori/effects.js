/* 森の演出。小さな固定プールを使い回し、わざの当たり判定には影響させない。 */
(function(g){
// 小さな絵本のスタンプ。絵は初回に1枚にまとめ、場面ごとに粒を使い回す。
let stampSheet;
function sheet(T) {
  if(stampSheet)return stampSheet;
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const pen=cv.getContext('2d');
  function paint(i,c1,c2,path,detail) {
    pen.save();pen.translate(i%4*128+64,Math.floor(i/4)*128+64);
    pen.lineJoin=pen.lineCap='round';
    const p=new Path2D(path),g=pen.createLinearGradient(-9,-42,6,40);
    g.addColorStop(0,c1);g.addColorStop(1,c2);
    pen.strokeStyle='#fffbe6';pen.lineWidth=10;pen.stroke(p);
    pen.fillStyle=g;pen.fill(p);
    pen.lineWidth=3;pen.strokeStyle=c2;pen.stroke(p);
    if(detail){pen.lineWidth=5;pen.strokeStyle='#fffff1';pen.stroke(new Path2D(detail));}
    pen.restore();
  }
  paint(0,'#fff892','#ff9b12','M0 -49 Q7 -48 17 -18 L48 -12 Q54 -9 29 14 L33 43 Q32 51 0 33 Q-32 51 -33 43 L-29 14 Q-54 -9 -48 -12 L-17 -18 Q-7 -48 0 -49','M-21 -5 L-10 -8 L-2 -25');
  paint(1,'#fffef3','#ffb416','M0 -51 Q5 -6 36 0 Q5 6 0 51 Q-5 6 -36 0 Q-5 -6 0 -51');
  paint(2,'#ffadc1','#f74172','M0 46 C-93 -11 -31 -68 0 -29 C31 -68 93 -11 0 46Z','M-32 -9 Q-33 -22 -21 -23');
  paint(3,'#cffe5c','#36ac67','M-35 35 Q-51 -38 42 -41 Q38 51 -35 35Z','M-38 39 Q-16 8 18 -15 M-8 6 L-11 -11');
  paint(4,'#cbf8ff','#3486eb','M0 -48 Q23 -34 44 -33 Q44 25 0 49 Q-44 25 -44 -33 Q-23 -34 0 -48Z','M-18 -4 L-3 12 L20 -13');
  paint(5,'#ddbdff','#8354df','M0 -44 A44 44 0 1 0 .01 -44Z','M-29 -8 Q-24 -24 -9 -28 M22 20 L17 24');
  paint(6,'#fffaf9','#7fc8f0','M-35 36 Q-47 -27 43 -45 Q41 -11 25 -1 L34 -1 Q13 35 -35 36Z','M-42 46 Q-27 24 12 -15');
  paint(7,'#d1ffff','#29bede','M0 -49 L35 -10 L18 29 L0 47 L-18 29 L-35 -10Z','M-31 -10 L31 -10 M0 -42 L-11 -9 L0 40');
  paint(8,'#ffd3dd','#fc668e','M0 43 Q-69 -10 -26 -40 Q-9 -50 0 -30 Q9 -50 26 -40 Q69 -10 0 43Z','M-21 -10 L-18 -19');
  paint(9,'#fff6a6','#ef7323','M-9 24 Q0 -132 9 24 Q8 48 0 48 Q-8 48 -9 24Z');
  paint(10,'#eaffff','#71c6df','M0 -51 Q5 -6 36 0 Q5 6 0 51 Q-5 6 -36 0 Q-5 -6 0 -51');
  paint(11,'#ffdfa6','#ff8939','M-35 35 Q-51 -38 42 -41 Q38 51 -35 35Z','M-38 39 Q-16 8 18 -15');
  // 外側に向かって伸びる一筆の光。左右は同じ絵を反転して使う。
  ['#ffab2e','#72ec88','#d387f4','#63ccff'].forEach((color,i)=>{
    pen.save();pen.translate(i*128,384);
    const path=new Path2D('M8 117 Q104 103 113 14 Q122 101 8 117Z');
    const grad=pen.createLinearGradient(10,110,110,15);
    grad.addColorStop(0,color+'00');grad.addColorStop(.62,color);grad.addColorStop(1,'#ffffff44');
    pen.shadowBlur=10;pen.shadowColor=color;pen.fillStyle=grad;pen.fill(path);
    pen.shadowBlur=0;pen.lineWidth=2;pen.strokeStyle='#fffdebc4';
    pen.stroke(new Path2D('M19 115 Q102 98 113 17 M59 112 Q111 96 118 54'));
    pen.restore();
  });
  stampSheet=new T.CanvasTexture(cv);stampSheet.generateMipmaps=false;stampSheet.minFilter=T.LinearFilter;
  return stampSheet;
}
const motifs={
  power:[0,1,0,1],heal:[3,2,3,1],slow:[5,10,5,5],guard:[4,10,7,10],
  friend:[2,1,2,8],pat:[2,1,2],treasure:[0,7,1,0],flower:[8,1,8,3],find:[3,1,11,1],
  mist:[7,10,7,1],step:[6,10,6],boss:[3,11,3,1],hit:[9,1],weak:[9,0],hard:[10,7]
};
function ink(T,parent) {
  const N=60,list=Array.from({length:N},()=>({life:0}));
  const geo=new T.BufferGeometry(),idx=[];
  function stream(name,n){
    const a=new T.BufferAttribute(new Float32Array(N*4*n),n);a.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  }
  const pos=stream('position',3),corner=stream('offset',3),uv=stream('uv',2);
  for(let i=0;i<N*4;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3);
  geo.setIndex(idx);
  const mat=new T.ShaderMaterial({
    uniforms:{atlas:{value:sheet(T)}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 offset;varying vec2 st;varying float opacity;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        v.xy+=offset.xy;
        gl_Position=projectionMatrix*v;
        st=uv;opacity=offset.z*smoothstep(.58,1.7,-v.z);
      }`,
    fragmentShader:`uniform sampler2D atlas;varying vec2 st;varying float opacity;
      void main(){vec4 stamp=texture2D(atlas,st);gl_FragColor=vec4(stamp.rgb,stamp.a*opacity);}`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='storybook-stamps';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;
  mesh.userData.sh=mesh.userData.noLine=mesh.userData.noCast=true;mesh.raycast=()=>{};parent.add(mesh);
  let cursor=0,serial=0,live=false;
  function pop(p,kind,lite,scale=1,yaw=0){
    const hit=kind==='hit'||kind==='weak'||kind==='hard',run=kind==='step',boss=kind==='boss';
    const cast=['power','heal','slow','guard'].includes(kind),big=kind==='friend'||kind==='treasure';
    const count=lite?(hit||cast||big?4:2):boss?15:cast?12:big?6:hit?8:run?5:6;
    const icons=motifs[kind],phase=(serial++%31)*2.39;
    live=true;
    for(let i=0;i<count;i++){
      const u=list[cursor++%N],s=i%2?1:-1,f=i/count,theta=f*6.283+phase;
      u.curl=!lite&&cast&&i>=10;
      u.follow=kind==='friend'?p:null;u.index=i;u.kind=kind;u.icon=u.curl?12+['power','heal','slow','guard'].indexOf(kind):icons[(i+Math.floor(i/2)*3)%icons.length];u.hit=hit;u.boss=boss;u.cast=cast;u.big=big;u.run=run;
      u.t=hit||run||u.curl?0:cast?-Math.floor(i/2)*.017:-(i%4)*.035;u.life=hit?.36:run?.47:big?1.21:boss?1.04:cast?.91:.84;
      u.x=p.x;u.z=p.z;u.y=p.y;u.s=scale;u.a=theta;u.yaw=yaw;u.dir=s;
      u.turn=kind==='guard'||u.icon===2?0:kind==='slow'?.16:(i%3+1)*.61;
      u.r=.76+.28*((i*7%11)/11);
      u.w=(cast?.12:hit?.144:u.follow?.101:big?.135:boss?.155:.113)*u.r*scale;
      if(u.icon===1||u.icon===10)u.w*=.74;
    }
  }
  function update(dt,lite){
    if(!live)return;
    let q=0;live=false;
    for(let i=0;i<N;i++){
      const u=list[(cursor+N-1-i)%N];
      if(!u.life)continue;
      u.t+=dt;
      if(u.t>=u.life){u.life=0;u.follow=null;continue;}
      live=true;if(u.t<0 || (lite&&q>=48))continue;
      const t=u.t/u.life,rise=t*(2-t),a=u.a+(u.cast?rise*1.62:u.hit?0:.51*t),r=u.r;
      let x=u.x,y=u.y,z=u.z,turn=u.dir*(.19+t*u.turn);
      let sx=0,sy=0;
      if(u.hit){
        // 光の筋は常にカメラ側を向き、中心を空ける。
        const d=(.24+.57*rise)*u.s*r;
        sx=Math.sin(a)*d;sy=Math.cos(a)*d;turn=u.icon===9?-a:turn;
      }else if(u.curl){
        turn=0;sx=u.dir*(.45+.29*rise)*u.s;sy=.25+t*.87;
      }else if(u.cast||u.big||u.kind==='pat'){
        // 手前を横切らず、左右から順番に咲く。仲間になった子が跳ねたら一緒に追う。
        if(u.follow){x=u.follow.x;y=u.follow.y;z=u.follow.z;}
        const band=Math.floor(u.index/2),pat=u.kind==='pat',theta=-.54+band*.457+t*.34;
        const wing=(.27+.82*rise)*u.s;
        sx=u.dir*(u.cast?.37*u.s+wing*Math.cos(theta):
          (pat?.36:u.follow?.49:.68)+(.11+.17*rise)*Math.sin(.47+band*1.15+t*1.9));
        sy=u.cast?.34+t*.67+wing*.94*Math.sin(theta):.14+band*(pat?.19:.3)+t*(pat?1.02:1.29);
        if(u.icon===4)turn=0;
      }else if(u.run){
        const d=.42+rise*.55;
        x+=Math.sin(u.yaw)*d+Math.cos(u.yaw)*u.dir*r*.43;
        z+=Math.cos(u.yaw)*d-Math.sin(u.yaw)*u.dir*r*.43;
        y+=.12+t*.39;turn=-.9+u.dir*t*.64;
      }else{
        const d=u.s*r*(u.boss?.68+rise*1.31:.11+rise*.68);
        x+=Math.cos(a)*d;z+=Math.sin(a)*d;
        y+=u.boss?.2+1.23*u.s*t*(2.-2.1*t):.12+1.05*t*(r+.15);
      }
      const size=u.curl?(.23+.58*rise)*u.s:u.w*Math.min(1,.47+t*7,3.3*(1-t))*(u.icon===1||u.icon===10?.85+.22*Math.sin(u.t*14):1);
      const cs=Math.cos(turn)*size,sn=Math.sin(turn)*size,alpha=u.curl?.86*Math.sin(Math.PI*t):Math.min(1,(1-t)*3.18);
      const col=u.icon%4,row=3-Math.floor(u.icon/4);
      for(let j=0;j<4;j++,q++){
        const vx=j===1||j===2?1:-1,vy=j>=2?1:-1;
        pos.setXYZ(q,x,y,z);
        corner.setXYZ(q,sx+vx*cs-vy*sn,sy+vx*sn+vy*cs,alpha);
        uv.setXY(q,(col+.5+vx*.486*(u.curl?u.dir:1))*.25,(row+.5+vy*.486)*.25);
      }
    }
    mesh.visible=q>0;geo.setDrawRange(0,q*1.5);
    if(q)pos.needsUpdate=corner.needsUpdate=uv.needsUpdate=true;
  }
  function clear(){for(const u of list){u.life=0;u.follow=null;}live=mesh.visible=false;}
  return {pop,update,clear};
}
function loot(key){return key==='flower'||key==='hana'?'flower':/gem|stone|crystal|kira/.test(key)?'mist':'find';}

function create(T,scene,camera){
  const root=new T.Group();scene.add(root);root.visible=false;
  const K=Wonders.kit(T,root), stamps=ink(T,root);
  const rings=[],sprites=[];
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const d=i%2?.46:1,a=i*.62832;
    star[i?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a));
  }
  const geo=new T.ShapeGeometry(star),ring=new T.RingGeometry(.934,1,36);
  for(let i=0;i<4;i++){
    const m=K.mesh(ring,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),0,0,0);
    m.rotation.x=-Math.PI/2;m.visible=false;rings.push(m);
  }
  for(let i=0;i<16;i++){
    const m=K.mesh(geo,i%2?'!#ffd845':'!#fffcbb',0,0,0);
    m.visible=false;sprites.push(m);m.userData.v=new T.Vector3();
  }
  let idx=0,ri=0;
  function burst(p,r,color,n,h=0){
    const q=rings[ri++%rings.length];q.material.color.set(color);q.visible=true;q.position.copy(p);q.position.y=.068;q.userData.r=r;q.userData.t=0;
    for(let i=0;i<n;i++){
      const m=sprites[idx++%sprites.length],a=i*6.28/n,u=m.userData;
      u.v.set(Math.cos(a)*2.4,2+i%3,Math.sin(a)*2.4);u.t=0;
      m.position.copy(p);m.position.y+=h+.23;m.visible=true;
    }
  }
  // 草の絵を森と共有。近づいた子の手前にだけ描く。
  const mat=new T.ShaderMaterial({
    uniforms:{leaf:{value:null}},side:T.DoubleSide,
    vertexShader:'varying vec2 st;varying float altitude;void main(){st=uv;altitude=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 st;varying float altitude;uniform sampler2D leaf;void main(){if(altitude<.013)discard;vec4 b=texture2D(leaf,st);if(b.a<.48)discard;gl_FragColor=vec4(b.rgb*vec3(.83,.94,.86),1.);}'
  });
  g.StoryForest.pictures(T).then(o=>{mat.uniforms.leaf.value=o.bank;}).catch(()=>{});
  const screen=new T.PlaneGeometry(1,1),thickets=[],pings=[];
  const c=document.createElement('canvas');c.width=96;c.height=128;
  const pen=c.getContext('2d');
  pen.lineCap='round';
  for(const [w,color] of [[41,'#633322'],[31,'#fff4cf'],[20,'#ffab10']]){
    pen.strokeStyle=color;pen.lineWidth=w;pen.beginPath();pen.moveTo(48,26);pen.lineTo(48,65);pen.moveTo(48,101);pen.lineTo(48,102);pen.stroke();
  }
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
  for(let i=0;i<7;i++){
    const bush=K.mesh(screen,mat,0,0,0);bush.visible=false;thickets.push(bush);
    const ping=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
    ping.visible=false;root.add(ping);pings.push(ping);
  }
  let bushes=0,alerts=0;
  function peek(m,d){
    const D=m.def, strong=D.boss||m.kind==='mokodon',ready=m.st==='wander'&&!m.aggro;
    if(!ready&&m.st!=='intro')return;
    const h=strong?.45:.06,u=ready?0:Math.max(0,Math.min(1,(m.t-h)/(strong?.55:.38)));
    const f=u*u*(3-2*u),range=(D.shy?D.aggro*.6:D.aggro);
    if(!ready&&alerts<pings.length&&m.t>h&&m.t<h+.67){
      const ping=pings[alerts++],s=(strong?1.08:.84)*(.87+.2*Math.sin(6*(m.t-h)));
      ping.visible=true;ping.position.copy(m.pos);ping.position.y=m.y+(D.top||D.cy*2)+(D.fly||0)+.28+s*.45;
      ping.scale.set(s*.75,s,1);
    }
    if(f===1||d>range+5||bushes>=thickets.length||!mat.uniforms.leaf.value)return;
    const fade=Math.min(1,Math.max(0,(range+5-d)/3)),obj=thickets[bushes++];
    const a=Math.atan2(camera.position.x-m.pos.x,camera.position.z-m.pos.z);
    const height=(strong?D.cy*1.62:D.cy*.93)*fade*(1-f);
    const fullH=Math.max(height,D.r*1.48);
    obj.visible=height>.07;obj.position.copy(m.pos);obj.rotation.set(0,a,0);obj.translateZ(Math.min(D.r*1.16,d*.48));
    obj.position.y=height*.97-fullH*.5;obj.rotateZ(ready?.025*Math.sin(m.t*3):.082*Math.sin(m.t*42));
    obj.scale.set(D.r*(strong?3.35:3.1)*(1-f*.27),fullH,1);
    // ボスは茂みから少し待って登場。見た目だけ動かし、判定は変えない。
    m.parts.body.position.y-=(1-f)*D.cy*(strong?.94:.35)*fade;
    if(!ready)m.parts.body.position.y+=Math.sin(Math.PI*f)*(strong?.56:.25);
  }
  // 跡の星も使い回す。
  function trail(p){
    const m=sprites[idx++%sprites.length];m.userData.v.set(0,.63,0);m.userData.t=.235;
    m.position.copy(p);m.visible=true;
  }
  let joined=null;
  function hop(obj){
    if(joined)joined.obj.visible=false;
    joined={obj,y:obj.position.y,t:0};obj.visible=true;
  }
  const birds=[];
  for(let i=0;i<5;i++){
    const b=K.groupAt(0,0,0);birds.push(b);b.visible=false;
    for(let d of [-1,1])K.orb('!#203647',.117*d,0,0,.165,.037,.076,b);
  }
  let intro=null;
  function greet(m,lite){
    const strong=m.def.boss||m.kind==='mokodon';
    if(intro&&intro.strong&&!strong)return;
    intro={m,strong,t:0,lite};

  }
  function update(dt,lite){
    root.visible=true;stamps.update(dt,lite);
    for(const q of rings)if(q.visible){
      const u=q.userData;u.t+=dt*2.35;
      q.scale.setScalar(.16+u.r*(1-(1-u.t)**2));q.material.opacity=Math.max(0,.85-u.t);
      q.visible=u.t<1;
    }
    for(const m of sprites)if(m.visible){
      const u=m.userData;u.t+=dt;u.v.y-=dt*10;
      m.position.addScaledVector(u.v,dt);m.quaternion.copy(camera.quaternion);m.rotateZ(u.t*6);
      m.scale.setScalar(.17*Math.max(0,1-u.t*1.68));m.visible=u.t<.59;
    }
    while(bushes)thickets[--bushes].visible=false;
    while(alerts)pings[--alerts].visible=false;
    if(joined){
      const j=joined;j.t+=dt;
      j.obj.position.y=j.y+.69*Math.abs(Math.sin(Math.min(1,j.t/.81)*6.283));
      if(j.t>.81){j.obj.visible=false;joined=null;}
    }
    if(!intro)return;
    const {m,strong}=intro,t=intro.t+=dt;
    if(strong&&t>=.45&&t-dt<.45){
      burst(m.pos,3.2,'#ffe685',lite?1:4,1);
      stamps.pop(m.pos,'boss',lite,m.def.big?1.85:1.27);
    }
    birds.forEach((b,i)=>{
      b.visible=strong&&t>.11&&t<1.22&&(!lite||i<2);
      if(!b.visible)return;
      b.position.copy(m.pos);b.position.x+=(i%2?1:-1)*(.73+t*2.5+i*.35);b.position.y=1.43+t*(1.98+.4*i);
      b.quaternion.copy(camera.quaternion);b.scale.setScalar(Math.min(1,(1.22-t)*4)*1.45);
      b.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*Math.sin(22*t+i)*.93);
    });
    if(t>=1.22)intro=null;
  }
  function clear(){stamps.clear();root.visible=false;intro=null;if(joined)joined.obj.visible=false;joined=null;for(const m of [...birds,...rings,...sprites,...thickets,...pings])m.visible=false;}
  return {clear,burst,greet,update,peek,trail,hop,pop:stamps.pop};
}
g.ForestEffects={create,ink,loot};
})(window);
