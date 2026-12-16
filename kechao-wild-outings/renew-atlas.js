/* Maps drawn from the same world coordinates as movement. The player selects
   a destination, then explicitly asks for guidance. No move or save happens
   on map tap. The painted area is not a second source of game collision. */
(function (g) {
'use strict';
const TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const rand=(a,b,s=0)=>{const x=Math.sin(a*33.535+b*79.347+s*11.172)*41742.8719;return x-Math.floor(x);};
const len=Math.hypot;
const palette={
 camp:'#c88155',field:'#8d9e50',windmeadow:'#9d9f55',sunnybank:'#b78946',hana:'#c2717e',
 hill:'#a9825b',shroom:'#9c627e',river:'#4b8f8d',lake:'#4d8fa7',spring:'#6596a2',deep:'#456f65',
 kamearena:'#6b8760',suirenarena:'#58a2a6',hanabiraarena:'#bb788c',kumofuwaarena:'#748fa5',honooarena:'#bf7351'
};
const titles={
 camp:'キャンプ',field:'はらっぱ',windmeadow:'かぜの原',sunnybank:'ひだまり',hana:'花ばたけ',
 hill:'おか',shroom:'きのこの森',river:'川べり',lake:'みずうみ',spring:'いずみ',deep:'おくの森',
 kamearena:'こけの大地',suirenarena:'すいれんの池',hanabiraarena:'花びらの丘',kumofuwaarena:'くもの原',honooarena:'ほのおの谷'
};
const priority=new Set(['camp','field','shroom','river','lake','deep','spring','suirenarena','honooarena']);
function path(c,L,color,w,fill){
  if(L.length===0)return;
  c.beginPath();c.moveTo(L[0][0],L[0][1]);for(let i=1;i<L.length;i++)c.lineTo(...L[i]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(color){c.lineWidth=w;c.strokeStyle=color;c.stroke();}
}
function poly(c,L,f,s,w=1){path(c,L,s,w,f);}
function dot(c,x,y,r,ry,f,s,w=1){
  c.beginPath(); c.ellipse(x,y,Math.max(.05,r),Math.max(.05,ry),0,0,TAU);
  c.fillStyle=f;c.fill();if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke();}
}
function curve(c,s,w,L){
  c.beginPath();c.moveTo(...L[0]);for(const q of L.slice(1))q.length===4?c.quadraticCurveTo(...q):c.bezierCurveTo(...q);
  c.lineWidth=w;c.strokeStyle=s;c.stroke();
}
function label(c,t,x,y,f,s='#4f5b3b',cl='#fff4d7',bold=true,pt=12){
  c.font=(bold?'800 ':'')+pt+'px system-ui,sans-serif'; const r=c.measureText(t).width*.5+6,b=pt*.50+4;
  c.beginPath();c.roundRect(x-r,y-b,r*2,b*2,6);c.fillStyle=f;c.fill();c.strokeStyle=s;c.lineWidth=1.15;c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=cl;c.fillText(t,x,y-.25);
}
function tree(c,x,y,sz,seed,spike=false){
  c.save();c.translate(x,y);c.scale(sz,sz);
  dot(c,.12,.32,.82,.26,'#415e4230');path(c,[[0,.34],[0,-.19]],'#746348',.23);
  const cs=spike?['#4c7a63','#416d60','#678b5d']:['#719163','#7d9b65','#5e876b'];
  if(spike){
    for(let j=0;j<3;j++){
      const a=1-j*.24,k=.10-j*.47;
      poly(c,[[-.5*a,k+.17],[0,k-.81*a],[.5*a,k+.17],[.21,k+.28],[-.34,k+.26]],cs[(seed+j)%3]);
    }
    path(c,[[.04,-1.21],[-.28,-.5],[-.18,-.51]],'#adbb809c',.12);
  }else{
    dot(c,-.23,-.43,.46,.44,cs[(seed+1)%3]);dot(c,.29,-.42,.4,.46,cs[(seed+2)%3]);dot(c,-.05,-.69,.49,.56,cs[seed%3]);
    curve(c,'#c0c98990',.12,[[-.39,-.72],[-.21,-1.09,.13,-.96]]);
  }
  c.restore();
}
function blob(c,x,y,rx,ry,col,edge,seed){
  c.beginPath();
  for(let i=0;i<=32;i++){
    const a=TAU*i/32, r=1+.062*Math.sin(a*3+seed)+.053*Math.cos(a*5-seed*.3)+.020*Math.sin(a*8+seed*1.7);
    const p=[x+Math.cos(a)*r*rx,y+Math.sin(a)*r*ry]; i?c.lineTo(...p):c.moveTo(...p);
  }
  c.closePath();c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke();}
}
function glyph(c,kind,x,y,size){
  size/=18;c.save();c.translate(x,y);c.scale(size,size);c.lineCap='round';c.lineJoin='round';
  const b='#705742',i='#513d35',w='#fff0d2',green='#649377',gold='#e8b760',teal='#6797a3',r='#c47265';
  if(kind==='camp'||kind==='house'||kind==='base'){
    if(kind==='camp'){
      poly(c,[[-11,6],[-2,-9],[8,-5],[12,6]],'#e3a368',b,1.3);
      poly(c,[[-11,6],[-2,-9],[3,6]],'#f9d491',b,1.09);
      poly(c,[[-5,6],[-2,.6],[.3,6]],b);
      path(c,[[-2,-10],[-2,-14],[3,-13],[-2,-11]],r,1.05);
    }else{
      poly(c,[[-9,-3],[-7,-3],[-7,8],[8,8],[8,-3]],w,b,1.1);
      poly(c,[[-11,-1],[-2,-10],[11,-2],[-1,1]],kind==='base'?r:green,b,1.1);
      path(c,[[6,-3],[6,-9],[8,-9],[8,-2]],b,1.7);
      dot(c,2,3,2.5,2.3,teal,b,.9);curve(c,b,1,[[-4,8],[-5,-1,0,1,0,8]]);
    }
  }else if(kind==='shroom'||kind==='mushroom'){
    dot(c,0,3,3.9,5.8,w,b,1.1);
    c.beginPath();c.moveTo(-10,-.5);c.bezierCurveTo(-8,-13,8,-13,10,-.5);c.quadraticCurveTo(0,2,-10,-.5);c.closePath();
    c.fillStyle=r;c.fill();c.lineWidth=1.3;c.strokeStyle=b;c.stroke();
    dot(c,-4.6,-3.4,1.8,1.3,w);dot(c,.6,-7.1,2.1,1.8,w);dot(c,5.8,-3,1.45,1.4,w);
  }else if(kind==='field'||kind==='flower'||kind==='petal'){
    for(let j=0;j<5;j++){
      const a=j*TAU/5;
      dot(c,Math.cos(a)*5.1,Math.sin(a)*5.1,3.7,3.9,kind==='field'?w:'#efb7b8',b,.75);
    }
    dot(c,0,0,3.45,3.45,gold,b,1);
  }else if(kind==='wind'){
    for(let j=0;j<3;j++)curve(c,['#729283','#4e786f','#81a084'][j],1.55,[[-9,-4+j*4],[1,-6+j*4,6,-1+j*4],[11,j*4,9,-9+j*4,5,-6+j*4]]);
  }else if(kind==='hill'||kind==='sun'||kind==='stone'||kind==='fire'||kind==='cloud'){
    poly(c,[[-10,7],[-3,-3],[.3,-1.3],[5,-8],[11,6],[7,8]],kind==='fire'?'#bd8563':kind==='cloud'?'#9baebb':'#a0af77',b,1.12);
    poly(c,[[2,-3.9],[5,-8],[7.7,-3.1],[5,-3.65],[3.9,-2.6]],kind==='fire'?'#ef8c59':w);
    if(kind==='sun')dot(c,-8,-6,3,3,'#f7c75f',b,.7);
    else if(kind==='cloud')for(let j=0;j<3;j++)dot(c,-3+j*3.8,-5+(j%2)*1.5,3.4,2.2,'#fff4d9');
  }else if(kind==='river'||kind==='water'||kind==='spring'||kind==='lotus'){
    if(kind==='lotus'){
      poly(c,[[-9,3],[-6,-3],[-1,0],[1,-7],[5,-1],[9,-4],[7,3],[3,6],[-3,6]],'#e9a2ad',b,1);
      curve(c,teal,1.3,[[-8,7],[-3,5,3,9],[6,9,10,6]]);
    }else{
      for(let j=0;j<3;j++)curve(c,j===1?teal:'#84b7ba',1.6,[[-10,-5+j*4],[-6,0+j*4,-2,-4+j*4],[1,-7+j*4,6,0+j*4,10,-3+j*4]]);
      if(kind==='spring')dot(c,5,-8,2.4,2.7,'#cce7dc',b,.9);
    }
  }else if(kind==='fish'){
    dot(c,-1,0,6.8,4.9,teal,b,1);poly(c,[[4,0],[10,-5],[10,5]],'#82b5af',b,1);dot(c,-4,-.7,1.05,1.05,i);
    path(c,[[-.1,-5],[.5,-8],[4,-4]],b,1.0);
  }else if(kind==='bug'){
    dot(c,-5,-2,4.5,6,'#e99a8d',b,1);dot(c,5,-2,4.5,6,'#e8b46c',b,1);
    dot(c,0,1,2,5,b);curve(c,b,1,[[0,-4],[-2,-8,-4,-7]]);curve(c,b,1,[[0,-4],[2,-8,4,-7]]);
  }else if(kind==='bag'||kind==='picnic'){
    poly(c,[[-9,-1],[9,-1],[7.2,7],[-7.2,7]],'#d7a862',b,1.4);
    curve(c,b,1.7,[[-5,-1],[-5,-13,6,-13,5,-1]]);
    path(c,[[-5,1],[5,1]],w,1.7);path(c,[[-4,4],[4,4]],w,1.1);
  }else if(kind==='boat'){
    poly(c,[[-10,2],[10,2],[6,7],[-5,7]],'#b99665',b,1.1);
    poly(c,[[-2,2],[-2,-9],[6,0]],green,b,1.05);
    curve(c,teal,1,[[-9,9],[-4,7,-.5,10],[5,11,8,8]]);
  }else if(kind==='note'){
    c.fillStyle=w;c.strokeStyle=b;c.lineWidth=1.1;c.beginPath();c.roundRect(-9,-6,18,13,2);c.fill();c.stroke();
    path(c,[[-8,-5],[0,1],[8,-5]],b,1.2);dot(c,0,1,2.1,2.1,r,b,.6);
  }else if(kind==='camera'){
    c.fillStyle=teal;c.strokeStyle=b;c.lineWidth=1.2;c.beginPath();c.roundRect(-10,-5,20,12,3);c.fill();c.stroke();
    poly(c,[[-5,-5],[-3,-8],[3,-8],[6,-5]],teal,b,.9);dot(c,0,1,4.6,4.6,w,b,1.4);dot(c,0,1,2.7,2.7,'#9acbd1',b,.6);
  }else if(kind==='lock'){
    curve(c,'#627267',1.7,[[-4,-2],[-6,-10,6,-10,4,-2]]);poly(c,[[-6,-2],[6,-2],[5,6],[-5,6]],'#829287','#536451',1);
    dot(c,0,2,1.1,1.1,'#ecedd3');
  }else if(kind==='bridge'){
    poly(c,[[-10,-6],[-10,5],[10,5],[10,-6]],'#d3b17a',b,1.2);
    for(const j of [-6,-2,2,6])path(c,[[j,-5],[j,4]],b,.9);
    path(c,[[-11,-6],[11,-6]],b,1.9);
  }else if(kind==='treasure'){
    poly(c,[[-8,-3],[8,-3],[8,6],[-8,6]],'#c99664',b,1.2);
    curve(c,b,1.4,[[-8,-3],[-6,-9,6,-9,8,-3]]);
    path(c,[[-9,0],[9,0]],b,1.1);dot(c,0,0,2.6,2.1,gold,b,.8);
  }else if(kind==='friend'){
    dot(c,0,0,7.5,6,'#f6edcf',b,1.15);dot(c,-4.8,-6,2.5,2.7,'#f5d4ce',b,.9);dot(c,4.8,-6,2.5,2.7,'#f5d4ce',b,.9);
    dot(c,-2.6,-.8,.9,.95,i);dot(c,2.6,-.8,.9,.95,i);curve(c,b,.9,[[-1,2],[0,4,1,2]]);
  }else{
    tree(c,-3,5,7.6,0,true);tree(c,4,5,6.1,1,kind==='deep');
  }
  c.restore();
}
const geom=Math;
function distSeg(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],p=clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(.000001,dx*dx+dz*dz),0,1);
  return len(x-a[0]-dx*p,z-a[1]-dz*p);
}
// An illustrated travel guide, not a second collision map. First pair = the
// landmark on the painting; second pair = the clear patch for its name.
// IDs are still those of main.routes. The image, guide and hit boxes use
// exactly the same camera on both short and tall phones.
const valleyKeys=[
 [.670,.265,.605,.300,'つり'],[.138,.566,.150,.668,'むしとり'],
 [.568,.593,.494,.669,'花ばたけ'],[.225,.430,.156,.478,'たから'],
 [.585,.370,.567,.418,'おやつ'],[.843,.271,.853,.220,'ふね'],
 [.354,.177,.339,.228,'まいご'],[.152,.133,.165,.060,'しゃしん'],
 [.365,.551,.377,.487,'手がみ'],[.850,.555,.829,.673,'ひみつきち'],
 [.894,.353,.863,.412,'はし'],[.562,.161,.548,.093,'きのみ']
];
const valleyHome=[.497,.812,.500,.883,'おうち'];
function valleyPoint(nodes){
  // Continuous interpolation of the illustrated proportions, with exact
  // matches at the real activity positions. Route generation stays in Field.
  const refs=nodes.map(n=>[n.x,n.z,...(valleyKeys[n.id]||valleyHome)]).concat([
    [-16,-16,.025,.02],[0,-16,.5,.018],[17,-16,.976,.025],
    [-16,0,.037,.374],[17,0,.964,.38],[-16,16,.036,.95],
    [0,18,.468,.94],[17,16,.968,.95],[0,10,.36,.678],
    [-1,8,.343,.612],[-1,1,.434,.332],[5.5,4.4,.670,.47]
  ]);
  const affine=(x,z)=>[.469+x*.031,.405+z*.032];
  return (x,z)=>{
    let sum=0,du=0,dv=0;
    for(const [X,Z,u,v] of refs){
      const dist=(x-X)**2+(z-Z)**2;
      if(dist<.001)return [u,v];
      const [a,b]=affine(X,Z),weight=1/dist;
      sum+=weight;du+=(u-a)*weight;dv+=(v-b)*weight;
    }
    const [a,b]=affine(x,z);
    return [clamp(a+du/sum,.043,.957),clamp(b+dv/sum,.038,.945)];
  };
}
function paintValley(c,w,h,P,paper,zoom,panX,panY){
  const touch=[],compact=w<336||h<375,low=h<260;
  const W=w*zoom,H=h*zoom,dx=(w-W)/2+panX,dy=(h-H)/2+panY;
  const uv=(u,v)=>[dx+u*W,dy+v*H];
  const world=valleyPoint(P.nodes),q=(x,z)=>uv(...world(x,z));
  const [px,py]=q(...P.position);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality=zoom>1?'medium':'high';
  c.drawImage(paper,dx,dy,W,H);
  // A selected trail only. Permanent paths, clearings, lake and landmarks
  // are part of the drawing and don't repeat the old circles-and-lines graph.
  if(P.path?.length){
    const pts=[P.position,...P.path];
    if(P.pathEnd)pts.push(P.pathEnd);
    const line=[];
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],[e,f]=pts[i],n=Math.max(1,Math.ceil(len(e-a,f-b)*1.45));
      for(let j=0;j<n;j++)line.push(q(a+(e-a)*j/n,b+(f-b)*j/n));
    }
    line.push(q(...pts[pts.length-1]));
    path(c,line,'#673622a8',4.8);
    c.setLineDash([3.1,5]);path(c,line,'#fff7bf',3.05);c.setLineDash([]);
  }
  const pt=low?10:compact?11.6:w>440?14:12.6;
  const bh=low?8.5:compact?10.9:12.6;
  c.font='850 '+pt+'px "Hiragino Maru Gothic ProN","Noto Sans JP",system-ui,sans-serif';
  c.textBaseline='middle';c.textAlign='center';
  const groups=P.nodes.filter(n=>Number.isInteger(n.id)&&valleyKeys[n.id]).map(n=>{
    const [u,v,l,t,name]=valleyKeys[n.id],[a,b]=uv(u,v),[r,s]=uv(l,t);
    const text=n.id===10&&P.bridges?.[1]?.closed?'はし直し':name;
    const iconSize=low?0:compact?13.5:16.5;
    const pad=low?5:compact?6:7.5;
    const bw=(c.measureText(text).width+(iconSize?iconSize+3:0))/2+pad;
    const x=zoom===1?clamp(r,bw+4,w-bw-4):r,y=zoom===1?clamp(s,bh+4,h-bh-4):s;
    return {n,x,y,a,b,text,bw,iconSize};
  });
  for(const {n,x,y,a,b,text,bw,iconSize} of groups){
    if(x+bw<0||x-bw>w||y+bh<0||y-bh>h){
      if(a>0&&a<w&&b>0&&b<h)touch.push({id:n.id,x:a,y:b,touch:23,anchor:true});
      continue;
    }
    const on=n.id===P.choice;
    const col=on?'#13664f':'#fff6d9', edge=on?'#ffdf77':'#845731';
    if(on){
      c.save();
      c.beginPath();c.ellipse(a,b,20,15,-.14,0,TAU);
      c.strokeStyle='#904524cc';c.lineWidth=4.6;c.stroke();
      c.strokeStyle='#ffe980';c.lineWidth=2.7;c.stroke();c.restore();
    }
    // Enamel place names with a hand-painted shadow and a small beak pointing
    // to the tappable landmark. Never hide a name on short phone screens.
    c.save();c.translate(x,y);
    const dir=Math.sign(b-y)||1,off=clamp(a-x,-bw+8,bw-8);
    c.beginPath();c.roundRect(-bw,-bh,bw*2,bh*2,Math.min(9,bh*.8));
    c.fillStyle=col;c.shadowColor='#3c321c7f';c.shadowBlur=3;c.shadowOffsetY=2.1;c.fill();
    c.shadowColor='transparent';c.strokeStyle=edge;c.lineWidth=on?2.1:1.25;c.stroke();
    const tip=dir*(bh+(low?3:4));
    poly(c,[[off-4.3,bh*dir],[off,tip],[off+4.3,bh*dir]],col);
    path(c,[[off-4.3,bh*dir],[off,tip],[off+4.3,bh*dir]],edge,on?2:1.1);
    path(c,[[off-3.6,bh*dir],[off+3.6,bh*dir]],col,on?2.7:1.8);
    if(iconSize)glyph(c,n.icon,-bw+iconSize*.5+(compact?5.4:7.3),-.4,iconSize);
    c.fillStyle=on?'#fff6cd':'#442e21';c.fillText(text,iconSize?(iconSize+3)*.5:0,-.25);
    if(n.done){
      const ax=bw-2,ay=-bh+1;
      dot(c,ax,ay,6.55,6.55,'#217552','#fff6d9',1.4);
      path(c,[[ax-3.1,ay-.3],[ax-1,ay+2.05],[ax+3.1,ay-2.05]],'#fffbe8',1.85);
    }
    c.restore();
    touch.push({id:n.id,x,y,touch:Math.max(22,bw),rx:Math.max(22,bw+3),ry:Math.max(20,bh+6),a,b});
  }
  // Keep the walking marker separate from activity pins. Its arrow remains
  // visible at a destination, while the name moves away instead of covering it.
  if(px>-12&&px<w+12&&py>-12&&py<h+12){
    c.save();c.translate(px,py);
    c.rotate(Math.atan2(Math.sin(P.yaw||0),-Math.cos(P.yaw||0)));
    poly(c,[[0,-12],[8.8,9.2],[0,5.2],[-8.8,9.2]],'#ba4143','#fff9dc',3);
    c.restore();
    const free=(x,y)=>x>29&&x<w-29&&y>11&&y<h-11&&!(x>w-121&&y>h-65)&&
       !touch.some(a=>Math.abs(x-a.x)<(a.rx||18)+24&&Math.abs(y-a.y)<(a.ry||12)+8);
    for(const [ox,oy] of [[0,22],[0,-22],[38,0],[-38,0]]){
      if(!free(px+ox,py+oy))continue;
      label(c,'いまここ',px+ox,py+oy,'#9e3540','#fff0bf','#fff9ec',true,11);break;
    }
  }
  c.restore();
  return touch;
}

function mount(cv,opt){
  // Paint immediately on first open. If the illustration is not in an
  // offline cache yet, the procedural atlas remains a functional fallback.
  let valley=null,readyValley=null;
  if(cv.id==='outingMap'){
    const art=new Image();
    art.onload=()=>{readyValley=art;if(!gest&&opt.isOpen())paint();};
    art.src='story/outing-valley.webp';
  }
  let zoom=1,panX=0,panY=0,hit=[],box=null,gest=null,latest=null,renderKey='';
  function projection(w,h,P){
    const [l,t,r,b]=P.bounds,scale=Math.min((w-22)/(r-l),(h-23)/(b-t))*zoom;
    if(zoom===1){panX=panY=0;}
    else{
      const dy=Math.max(42,((b-t)*scale-h)*.5+42),dx=Math.max(42,((r-l)*scale-w)*.5+42);
      panX=clamp(panX,-dx,dx);panY=clamp(panY,-dy,dy);
    }
    const offs=[w/2+panX-(r+l)*scale*.5,h/2+panY-(b+t)*scale*.5];
    return {scale,X:a=>a*scale+offs[0],Y:a=>a*scale+offs[1]};
  }
  function paint(data=null){
    if(data)latest=data;
    if(!latest||!cv.isConnected)return;
    const P=latest,w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
    if(w<40||h<40)return;
    const pw=Math.round(w*d),ph=Math.round(h*d);
    if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
    const c=cv.getContext('2d');if(!c)return;
    c.setTransform(d,0,0,d,0,0);c.lineCap='round';c.lineJoin='round';
    if(!gest&&readyValley)valley=readyValley;
    if(P.mode==='out'&&valley){
      const mx=w*(zoom-1)/2,my=h*(zoom-1)/2;
      panX=clamp(panX,-mx,mx);panY=clamp(panY,-my,my);
      hit=paintValley(c,w,h,P,valley,zoom,panX,panY);
      return;
    }
    const {scale:s,X,Y}=projection(w,h,P);
    const q=(x,z)=>[X(x),Y(z)],po=P.position||[0,0],player=q(...po);
    hit=[];box={w,h,X,Y};
    // softly toned paper and wooded hills under the thinner ink marks
    const paper=c.createLinearGradient(0,0,w,h);paper.addColorStop(0,'#cfdebc');paper.addColorStop(.53,'#d6e4bd');paper.addColorStop(1,'#f5e8bd');
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    const bounds=P.bounds;
    const step=(bounds[2]-bounds[0])/18;
    for(let ix=-1;ix<=19;ix++)for(let iz=-1;iz<=20;iz++){
      const a=bounds[0]+step*(ix+rand(ix,iz,2)*.84),b=bounds[1]+step*(iz+rand(ix,iz,5)*.88);
      const x=X(a),y=Y(b);
      if(x<-35||y<-35||x>w+35||y>h+35)continue;
      const k=rand(ix,iz,1),r=(5+k*12)*clamp(zoom,.85,1.65);
      if(P.ponds?.some(p=>len(p.x-a,p.z-b)<p.r+step*.65)||P.rivers?.some(r=>r.pairs.some(([u,v])=>distSeg(a,b,u,v)<r.r+step*.5)))continue;
      if(P.areas?.some(A=>!A.locked&&len(A.x-a,A.z-b)<A.r*.93)||P.roads.some(R=>distSeg(a,b,R[0],R[1])<R[2]+step*.44))continue;
      if(k<.85){
        blob(c,x,y+1,r*1.08,r*.64,['#adc69899','#9fb98e9f','#8aaa9290'][iz%3===0?2:(ix+20)%2],null,ix*7+iz);
        tree(c,x-r*.20,y,.53*r,Math.round(k*8),ix%2===0);
        if(k>.31)tree(c,x+r*.36,y+r*.27,.42*r,Math.round(k*9),iz%3===0);
      }else{
        const k=r*.48;
        curve(c,'#78976a6b',1.1,[[x-k,y],[x,y-k*.6,x+k,y]]);
        curve(c,'#78976a5d',1.1,[[x-k*.54,y+2],[x,y-k*.35,x+k*.70,y+2]]);
      }
    }
    for(const A of P.areas){
      const x=X(A.x),y=Y(A.z),r=A.r*s;
      const k=A.kind||A.id,cl=A.locked?'#bbc8ad':k==='shroom'?'#e2c7cd':['river','lake','spring','suirenarena'].includes(k)?'#cae3d0':k==='hana'?'#f0d6bd':k==='honooarena'?'#e3be97':'#e6e4b6';
      if(r<2)continue;
      blob(c,x,y+1,r*1.08,r*.86,'#7d9c6960',null,A.z);
      blob(c,x,y,r,r*.88,cl,'#859e6c5d',A.x);
      let n=Math.min(10,Math.floor(r*.37));
      while(n-->0){
        const nx=x+(rand(n,A.x,14)-.5)*r*1.49,nz=y+(rand(n,A.z,3)-.5)*r*1.26;
        if(len(nx-x,nz-y)<r*.36)continue;
        if(k==='hana'||k==='field'||k==='shroom'){
          dot(c,nx,nz,1.65,1.32,k==='shroom'?'#d37e8f':k==='hana'?'#d78c94':'#fff5d4');dot(c,nx+1,nz-1,1,1,'#fff9dd');
        }else curve(c,'#a5ae75b8',1.2,[[nx-2,nz],[nx,nz-2,nx+2,nz]]);
      }
    }
    for(const R of P.roads){
      const [a,b,r]=R,sz=(P.mode==='out'?.84:.92)*r*s;
      path(c,[q(...a),q(...b)],'#9f865f87',Math.max(3,sz*1.74)+2.3);
      path(c,[q(...a),q(...b)],'#f6e7ba',Math.max(2,sz*1.65));
      path(c,[q(...a),q(...b)],'#e2c68e57',Math.max(1,sz*.89));
    }
    for(const r of P.rivers||[]){
      for(const [a,b] of r.pairs){
        const ra=r.r*s,u=q(...a),v=q(...b);
        path(c,[u,v],'#658d80',ra*2+5.2);
        path(c,[u,v],'#c8e4c5',ra*2+3.2);
        path(c,[u,v],'#8dc0c2',ra*2);
        path(c,[u,v],'#aedade',ra*.8);
        for(let j=1;j<5;j++){
          const p=j/5,x=u[0]+(v[0]-u[0])*p,y=u[1]+(v[1]-u[1])*p;
          curve(c,'#eff4d9',.76,[[x-1.7,y],[x+.8,y-1,x+2.4,y]]);
        }
      }
    }
    for(const p of P.ponds||[]){
      const x=X(p.x),y=Y(p.z),r=p.r*s;
      blob(c,x,y,r*1.12,r*1.06,'#b3c691','#7d9f84',p.x);
      blob(c,x,y,r,r*.87,'#83b8bb','#ebefd4',p.x);
      blob(c,x+.63,y-.83,r*.78,r*.59,'#a5cfd0',null,p.x);
      for(let k=0;k<5;k++){
        const a=(-.5+rand(p.x,k))*r*1.2,b=(rand(p.z,k,3)-.5)*r*1.14;
        curve(c,'#e2efdb',1,[[x+a-2.6,y+b],[x+a,y+b-1.3,x+a+3.9,y+b]]);
      }
      dot(c,x-r*.58,y+r*.32,2.8,1.7,'#83ad79','#548d78',.6);
    }
    for(const b of P.bridges||[]){
      c.save();c.translate(X(b.x),Y(b.z));c.rotate(b.angle||0);
      const d=clamp((b.len||6)*s*.52,4.7,13),e=clamp((b.width||2.6)*s*.53,3,4.8);
      if(b.closed){c.setLineDash([1.3,2.2]);path(c,[[-d,0],[d,0]],'#925b49',e*1.3);c.setLineDash([]);}
      else{
        poly(c,[[-d,-e],[d,-e],[d,e],[-d,e]],'#b89159','#76583c',1.08);
        for(let i=-3;i<4;i++)path(c,[[i*d/4.1,-e+.4],[i*d/4.1,e-.4]],'#f0cc84',1);
        path(c,[[-d,-e],[d,-e]],'#765638',1.65);path(c,[[-d,e],[d,e]],'#765638',1.65);
      }
      c.restore();
    }
    // Natural mottled paint grain, deterministic at each zoom. The compass
    // and text are ink above it, never part of the scenery texture.
    for(let i=0;i<Math.min(680,Math.round(w*h/245));i++){
      const a=rand(i,5)*w,b=rand(i,9)*h,sz=.45+rand(i,14)*1.63;
      c.fillStyle=i%3===0?'#5b684b14':'#fff6cc43';c.fillRect(a,b,sz,sz*.68);
    }
    c.save();
    opt.overlay?.(c,X,Y,P);
    if(P.path?.length){
      const L=[P.position,...P.path].map(u=>q(...u)); c.setLineDash([4,3]);
      path(c,L,'#c59760',5.1);path(c,L,'#fff3ba',2.9);c.setLineDash([]);
    }
    c.restore();
    // Exposed painted pins: all are drawn at their world anchors, with only
    // labels displaced. Counting them never changes a game area's position.
    const taken=[],safe=(l,t,r,b)=>!taken.some(a=>a[0]<r&&a[1]<b&&a[2]>l&&a[3]>t);
    const reserve=(x,y,r,ry=r)=>taken.push([x-r,y-ry,x+r,y+ry]);
    const nodeR=P.mode==='out'?11.1:11.5;
    reserve(player[0],player[1],13);
    for(const A of P.nodes){
      const [x,y]=q(A.x,A.z);
      if(x<5||x>w-5||y<5||y>h-5)continue;
      const live=!A.locked,sel=A.id===P.choice,mark=A.id===P.mark;
      const r=sel?nodeR+1:nodeR, paint=palette[A.kind||A.id]||A.color||'#6d977b';
      const spotted=!!A.visited||P.mode==='out';
      if(sel||mark)dot(c,x,y,r+3.9,r+3.6,'#fce0996a','#e5b04b',1.6);
      dot(c,x+.52,y+1.65,r,r,'#526b5034');dot(c,x,y,r,r,live?spotted?'#fff4d9':'#f6edd0':'#dde3c7',live?paint:'#7c987b',sel?2.05:1.30);
      glyph(c,live?A.icon||icon(A.id):'lock',x,y,live?15.5:14);
      if(mark){
        poly(c,[[x+r*.66,y-r*.79],[x+r*.66,y-r-7],[x+r+8,y-r-5],[x+r*.66,y-r-2]],'#f6bf55','#825f37',1.15);
      }
      if(A.done&&P.mode==='out')dot(c,x+r*.64,y+r*.67,3.8,3.8,'#679477','#ffefd4',.9);
      reserve(x,y,r+.8);hit.push({id:A.id,x,y,touch:P.mode==='out'?19:20});
    }
    for(const mark of P.minis||[]){
      const [x,y]=q(mark.x,mark.z);
      if(x<5||x>w-5||y<5||y>h-5)continue;
      if(len(player[0]-x,player[1]-y)<17)continue;
      if(taken.some(t=>t[0]-1<x&&x<t[2]+1&&t[1]-1<y&&y<t[3]+1))continue;
      dot(c,x,y,6.6,6.6,'#f5df9c','#986249',1.1);
      c.fillStyle='#714333';c.textAlign='center';c.textBaseline='middle';c.font='900 10px system-ui';c.fillText(mark.kind==='danger'?'!':'✦',x,y+.30);
      reserve(x,y,7.8);
    }
    const nodes=[...P.nodes].sort((A,B)=>
      Number(B.id===P.choice)-Number(A.id===P.choice)||Number(B.id===P.here)-Number(A.id===P.here)||
      Number(priority.has(B.id))-Number(priority.has(A.id)));
    for(const A of nodes){
      if(A.locked||(!A.visited&&P.mode!=='out'&&A.id!==P.choice))continue;
      const chosen=A.id===P.choice,here=A.id===P.here;
      if(!chosen&&!here&&P.mode==='out'&&![0,1,9,10].includes(A.id))continue;
      if(!chosen&&!here&&!priority.has(A.id)&&zoom<1.48&&P.mode!=='out')continue;
      const pt=chosen?12:(w<340?10.5:11.1),t=A.short||titles[A.id]||A.name;
      c.font='800 '+pt+'px system-ui,sans-serif';const r=c.measureText(t).width*.5+6,b=pt*.5+4;
      const [x,y]=q(A.x,A.z);
      if(x<9||x>w-9||y<9||y>h-9)continue;
      const L=[[0,22],[0,-24],[24+r,.8],[-25-r,.8],[-16,31],[17,-30],[15,35],[-22,-31]];
      for(const [dx,dy] of L){
        const u=clamp(x+dx,r+2,w-r-2),v=clamp(y+dy,b+2,h-b-2);
        if(!safe(u-r-1,v-b-2,u+r+1,v+b+2))continue;
        if(len(dx,dy)>27)path(c,[[x+dx*.29,y+dy*.25],[u,v]],'#8c7c57',.9);
        label(c,t,u,v,here?'#a93f4c':chosen?'#466f64':'#fff4dc',here?'#fff1cf':'#8b9270',here||chosen?'#fff4dc':'#36524a',true,pt);
        reserve(u,v,r+1,b+1);break;
      }
    }
    if(player[0]>-8&&player[0]<w+8&&player[1]>-8&&player[1]<h+8){
      const [x,y]=player;
      dot(c,x,y,12.2,11.9,'#fff1d3','#a53c47',2);
      c.save();c.translate(x,y);c.rotate(Math.atan2(Math.sin(P.yaw||0),-Math.cos(P.yaw||0)));
      poly(c,[[0,-8.2],[6.8,6.7],[0,3.8],[-6.8,6.7]],'#c65359');c.restore();
      if(safe(x-20,y-35,x+20,y-13))label(c,'いまここ',x,y-24,'#a93f4c','#f9e5be','#fff3db',true,10.1);
    }
    // Inked edge and north mark: positioned in the frame, not the world.
    c.strokeStyle='#6583618a';c.lineWidth=1;c.strokeRect(3.6,3.6,w-7.2,h-7.2);
    c.save();c.translate(w-22,22);
    dot(c,0,0,13,13,'#fff2d7','#ac9a70',.85);
    poly(c,[[0,-9],[3.9,2.9],[0,1.9],[-3.9,2.9]],'#a65d4f');
    c.font='bold 7.5px system-ui';c.fillStyle='#775d4c';c.fillText('N',0,7.3);c.restore();
    renderKey=P.nodes.map(n=>n.id).join(',');
  }
  function icon(id){return ({
    camp:'camp',field:'field',windmeadow:'wind',sunnybank:'sun',hana:'flower',hill:'hill',shroom:'shroom',river:'river',
    lake:'water',spring:'spring',deep:'deep',kamearena:'stone',suirenarena:'lotus',hanabiraarena:'petal',kumofuwaarena:'cloud',honooarena:'fire'
  })[id]||'deep';}
  function at(e){const v=cv.getBoundingClientRect();return [e.clientX-v.left,e.clientY-v.top];}
  cv.addEventListener('pointerdown',e=>{
    if(e.button>0||!opt.isOpen())return; e.stopPropagation();
    const [a,b]=at(e);gest={a,b,x:panX,y:panY,id:e.pointerId,move:false};
    try{cv.setPointerCapture?.(e.pointerId);}catch(err){}
  });
  cv.addEventListener('pointermove',e=>{
    if(!gest||gest.id!==e.pointerId||zoom===1)return;
    const [x,y]=at(e);if(!gest.move&&len(x-gest.a,y-gest.b)<6.5)return;
    gest.move=true;panX=gest.x+x-gest.a;panY=gest.y+y-gest.b;
    paint();
  });
  cv.addEventListener('pointerup',e=>{
    if(!gest||gest.id!==e.pointerId)return;
    e.stopPropagation();
    const [x,y]=at(e),tap=!gest.move&&len(x-gest.a,y-gest.b)<15;
    gest=null;
    if(!tap)return;
    if(latest?.mode==='out'&&valley){
      // Include the whole label, plus a forgiving 44px-ish touch target on
      // the painting itself. A direct name tap always beats a nearby picture.
      let best=null,score=Infinity;
      for(const spot of hit){
        const u=Math.abs(x-spot.x),v=Math.abs(y-spot.y);
        const dist=spot.rx&&u<spot.rx&&v<spot.ry?len(u/spot.rx,v/spot.ry):Infinity;
        const art=len(x-(spot.a??spot.x),y-(spot.b??spot.y));
        const value=Math.min(dist,art<24?1.5+art/24:Infinity);
        if(value<score){score=value;best=spot;}
      }
      if(best)opt.select(best.id);else paint();
      return;
    }
    const node=hit.map(h=>[h,len(x-h.x,y-h.y)]).filter(([h,r])=>r<h.touch).sort((a,b)=>a[1]-b[1])[0]?.[0];
    if(node)opt.select(node.id);
  });
  cv.addEventListener('pointercancel',()=>{gest=null;});
  cv.addEventListener('click',e=>e.stopPropagation());
  if(window.ResizeObserver)new ResizeObserver(()=>{if(opt.isOpen())paint();}).observe(cv);
  return {paint,reset(){zoom=1;panX=panY=0;gest=null;if(opt.isOpen())paint();},
    zoom(f){zoom=clamp(zoom+f,1,1.88);paint();return zoom;},spots:()=>hit.slice()};
}
g.PaperAtlas={mount,glyph};
})(window);

