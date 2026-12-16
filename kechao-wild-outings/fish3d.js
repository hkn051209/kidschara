/* まめぷく: rounded lobe body, painted cheeks and spots, separately posed articulated fins.
   +Y up, +Z is its nose. External movement is owned by the fishing simulation. */
(()=>{
'use strict';
function create(T){
 const root=new T.Group(),swim=new T.Group();root.name='Mamepuku';root.add(swim);
 const C=(h)=>new T.Color(h);
 const mat=(c,rough=.38,more={})=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:0,...more});
 const dark=mat('#351b16',.45),eye=mat('#1f1715',.13),spark=mat('#fff6d9',.25),tongue=mat('#f67768',.42);
 const gold=mat('#efa84f',.38),ray=mat('#ffe9a3',.46);
 const cl=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
 const rad=Math.PI/180;
 function put(g,m,p,x=0,y=0,z=0){
   const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o
 }
 const bead=new T.SphereGeometry(1,18,12);
 const oval=(p,m,x,y,z,a,b,c)=>{
   const o=put(bead,m,p,x,y,z);o.scale.set(a,b,c);return o;
 };
 const g=new T.SphereGeometry(1,44,28),p=g.attributes.position,color=[],v=new T.Color();
 const pal={cream:C('#fff0bd'),sun:C('#eab544'),lime:C('#a9b440'),spot:C('#557334'),pink:C('#eb826f')};
 const marks=[[.51,.58,-.64,.135],[-.53,.60,-.62,.142],[.79,.42,-.38,.145],[-.80,.45,-.34,.13],
              [.30,.92,-.24,.139],[-.30,.91,-.28,.131],[.93,.32,-.12,.09],[-.92,.31,-.16,.1],
              [.72,.62,-.37,.086],[-.68,.67,-.41,.10],[.55,.78,.25,.085],[-.56,.78,.25,.09],
              [.85,.5,-.28,.048],[-.84,.46,-.30,.054]];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const back=cl((-z-.14)*1.2);
   p.setXYZ(i,x*.66*(1-.31*back),y*.60*(1-.33*back) + back*.02,z*.72);
   v.copy(pal.sun).lerp(pal.cream,.91*cl((.04-y)*1.85));
   v.lerp(pal.lime,cl((y-.18)*.93+back*.49));
   const cheek=(Math.exp(-((x-.67)**2+(y+.26)**2+(z-.70)**2)*19)+
                Math.exp(-((x+.67)**2+(y+.26)**2+(z-.70)**2)*19))*.67;
   v.lerp(pal.pink,cl(cheek));
   for(const [mx,my,mz,r] of marks){
     const d=Math.hypot(x-mx,y-my,z-mz);
     if(d<r*1.16)v.lerp(pal.spot,cl((r*1.17-d)/(r*.35))*.81);
   }
   v.multiplyScalar(.98+.028*Math.sin(x*22+z*15)*Math.sin(y*37+z*27));
   color.push(v.r,v.g,v.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals();
 const body=put(g,mat('#ffffff',.29,{vertexColors:true}),swim);body.name='光る豆のからだ';
 const eyes=[];
 for(const s of [-1,1]){
   const pivot=new T.Group();pivot.name=s<0?'左目':'右目';pivot.position.set(s*.306,.105,.610);pivot.rotation.y=s*.45;swim.add(pivot);
   oval(pivot,gold,0,0,.002,.096,.123,.047);
   oval(pivot,eye,0,.002,.024,.082,.106,.050);
   oval(pivot,spark,-.022,.038,.061,.027,.026,.010);
   oval(pivot,spark,.026,-.027,.061,.010,.010,.005);
   eyes.push(pivot);
 }
 const lip=new T.Shape();
 lip.moveTo(-.158,.048);lip.bezierCurveTo(-.135,.088,.128,.088,.158,.048);
 lip.bezierCurveTo(.123,-.106,.063,-.125,0,-.127);
 lip.bezierCurveTo(-.068,-.126,-.124,-.102,-.158,.048);
 const hole=new T.ShapeGeometry(lip,16),h=hole.attributes.position;
 for(let i=0;i<h.count;i++){
   const x=h.getX(i),y=h.getY(i),r=Math.sqrt(Math.max(.1,1-(x/.663)**2-((y-.142)/.60)**2));
   h.setXYZ(i,x,y-.142,.722*r+.007)
 }
 hole.computeVertexNormals();const mouth=put(hole,dark,swim);mouth.name='くち';
 oval(swim,tongue,-.009,-.212,.676,.078,.045,.020);

 // Two curved skins with painted vein ribs meet at the rounded fan edge.
 const finMat=mat('#ffffff',.33,{vertexColors:true,side:T.DoubleSide});
 function fin(pivot,len,spread,depth,skin){
   const vv=[],ii=[],cc=[];
   const panel=new T.Color(),pale=C(skin||'#ffeb83'),shade=C('#c47a39'),light=C('#ffe8ac');
   const radius=(theta,i)=>len*(.93+.07*Math.cos(i*Math.PI/4))*(.93+.07*Math.cos(theta));
   const pt=(theta,u,len0,side)=>{
     const wave=(.018*Math.cos(theta*8)+.029*Math.sin(theta*1.9))*u;
     return [depth*(Math.sin(Math.PI*u)*.74+u*.23)*side+wave,
       Math.sin(theta)*len0*u*.94,-Math.cos(theta)*len0*u];
   };
   const R=9,N=33,S=N+1;
   for(const side of [-1,1])for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
     const u=.018+.982*j/R,th=(i/N-.5)*spread,r=radius(th,i);
     vv.push(...pt(th,u,r,side));
     panel.copy(pale).lerp(shade,.53*(1-u)**1.4+.20*Math.max(0,(u-.88)*8));
     panel.lerp(light,.32*(.5+.5*Math.cos((i-1.65)*Math.PI/2.02))*(1-u*.2));
     cc.push(panel.r,panel.g,panel.b)
   }
   const side=(R+1)*S;
   for(let j=0;j<R;j++)for(let i=0;i<N;i++){
     const a=j*S+i,b=a+1,c=a+S,d=c+1;
     ii.push(a,c,b,b,c,d,a+side,b+side,c+side,b+side,d+side,c+side);
   }
   const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(vv,3));
   mesh.setAttribute('color',new T.Float32BufferAttribute(cc,3));mesh.setIndex(ii);mesh.computeVertexNormals();put(mesh,finMat,pivot);
   for(let j=-2;j<=2;j++){
     const th=j*spread*.16;
     const pts=[.18,.36,.58,.76,.90].map(u=>{
       const v=pt(th,u,len*.91,1);v[0]+=.006;return new T.Vector3(...v);
     });
     put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),7,.0063,4,false),ray,pivot);
   }
 }
 function flipper(n,x,y,z){
   const o=new T.Group();o.name=n;o.position.set(x,y,z);swim.add(o);return o;
 }
 const tail=flipper('しっぽのふり',0,.02,-.61);
 oval(tail,gold,0,0,-.038,.178,.145,.23);
 const fan=new T.Group();fan.position.z=-.13;fan.name='しっぽの扇';tail.add(fan);fin(fan,.62,1.95,.053);
 const dorsal=flipper('背びれ',0,.45,-.038);fin(dorsal,.55,1.35,.032,'#ffe190');
 const fins=[];
 for(const s of [-1,1]){
   const side=flipper(s<0?'左ひれ':'右ひれ',s*.543,-.11,.19);
   fin(side,.423,1.58,.028);fins.push([side,s]);
 }
 const ventral=flipper('おなかの小びれ',0,-.394,-.31);
 fin(ventral,.34,1.39,.024,'#ffcf7b');
 function pose({time=0,speed=0,stress=0,win=0}={}){
   speed=cl(speed);stress=cl(stress);win=cl(win);
   const m=time*(4.9+speed*2.3)+.48*Math.sin(time*2),wave=Math.sin(m);
   swim.rotation.y=wave*(.019+.047*speed+.027*stress);
   swim.rotation.z=.033*Math.sin(time*3.4)+stress*.064*Math.sin(m*1.17);
   swim.rotation.x=.018*Math.sin(m*.5)-win*.038;
   swim.position.y=Math.sin(m*.75)*(.022+.027*win);
   tail.rotation.y=(.24+.43*speed+.22*stress)*wave;
   fan.rotation.y=.27*Math.sin(m-1)*(.48+speed);
   tail.rotation.x=.05*Math.sin(m-.7);
   dorsal.rotation.x=1.02+Math.sin(m*.78)*.10;
   dorsal.rotation.z=.13*Math.sin(m-.41);
   ventral.rotation.x=-.57+.10*Math.sin(m-.5);
   for(const [b,s] of fins){
      b.rotation.y=s*(-.85+.37*Math.cos(m+s*.62));
      b.rotation.z=s*(-.19+.20*Math.sin(m+s*.44)+win*.22);
      b.rotation.x=-.20+.15*Math.cos(m+.7);
   }
   const blink=cl(1-Math.abs((time+1.8)%5.8-2.1)/.145);
   for(const e of eyes)e.scale.y=1-.96*blink;
 }
 pose({});
 function pin(name,out){if(name!=='mouth')return false;swim.localToWorld(out.set(0,-.138,.71));return true}
 return {root,pose,pin};
}
window.StoryFish3D={create};
})();
