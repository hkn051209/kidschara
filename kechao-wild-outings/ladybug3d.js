/* まめテントウ — sculpted game mesh, no texture downloads. */
(()=>{
'use strict';
const unit=v=>Math.max(0,Math.min(1,Number(v)||0));
function create(T){
  const root=new T.Group();
  root.name='まめテントウ / Bean ladybug';
  const body=new T.Group();root.add(body);
  const mat=(color,rough=.48)=>new T.MeshStandardMaterial({color,roughness:rough});
  const cocoa=mat('#966040'),jointMat=mat('#76482f'),chest=mat('#bd843d'),gold=mat('#e1b35b'),face=mat('#ffda93',.42),blush=mat('#ee9e71'),bead=mat('#3c241e',.25),gleam=new T.MeshBasicMaterial({color:'#fff9dd'}),rim=mat('#a2bf39'),seam=mat('#729325');
  const sphere=new T.SphereGeometry(1,19,13),smallSphere=new T.SphereGeometry(1,10,7);
  function ell(parent,m,x,y,z,rx,ry,rz){
    const e=new T.Mesh(Math.max(rx,ry,rz)>.20?sphere:smallSphere,m);e.position.set(x,y,z);e.scale.set(rx,ry,rz);parent.add(e);return e
  }
  const xyz=(x,y,z)=>new T.Vector3(x,y,z);
  function tube(parent,m,points,r,seg=13){
    const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>xyz(...p))),seg,r,7,false),m);parent.add(o);return o
  }
  ell(body,chest,0,.35,-.07,.50,.23,.62);
  ell(body,gold,0,.365,.25,.43,.25,.40);
  const shell=new T.Group();body.add(shell);
  const loc=(theta,phi,extra=0)=>{
    const sv=Math.sin(theta),sd=Math.cos(theta),zv=Math.cos(phi),xv=Math.sin(phi);
    const front=1-.087*Math.max(0,zv);
    return [(.565+extra)*front*sv*xv,.427+(.58+extra)*sd+.032*zv*sv,-.116+(.72+extra)*sv*zv];
  };
  // Mottled watercolor colors and spots are painted on the actual curved surface.
  const dotCenters=[[.98,.74,.19],[1.25,1.58,.225],[.73,2.52,.165],[1.29,2.94,.144],[.92,3.82,.20],[1.30,4.62,.22],[1.01,5.52,.17],[.47,5.93,.11]];
  const dots=dotCenters.map(([t,p,r])=>[Math.sin(t)*Math.sin(p),Math.cos(t),Math.sin(t)*Math.cos(p),Math.cos(r+.027),Math.cos(r+.061)]);
  const addColor=(g,attr)=>g.setAttribute('color',new T.Float32BufferAttribute(attr,3));
  const pt=[],colors=[],idx=[];
  const high=new T.Color('#bdd34e'),low=new T.Color('#7fa738'),dark=new T.Color('#315e0d'),sun=new T.Color('#dfeb8c');
  const temp=new T.Color(),N=30,M=51,tEnd=1.73;
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const t=.0005+i/N*tEnd,p=j/M*Math.PI*2,sv=Math.sin(t),nx=sv*Math.sin(p),ny=Math.cos(t),nz=sv*Math.cos(p);
    pt.push(...loc(t,p));
    const brush=Math.sin(p*17+3*Math.sin(t*9))*Math.sin(t*31+p*7)*.055;
    temp.copy(low).lerp(high,unit(.25+.63*ny+brush));
    let spot=0;
    for(const [x,y,z,inside,outside] of dots)spot=Math.max(spot,unit((x*nx+y*ny+z*nz-outside)/(inside-outside)));
    temp.lerp(dark,spot*.97).lerp(sun,unit(brush-0.018)*2.3);
    colors.push(temp.r,temp.g,temp.b);
    if(i<N&&j<M){const a=i*(M+1)+j,b=a+M+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pt,3));addColor(g,colors);g.setIndex(idx);g.computeVertexNormals();
  const glaze=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.47,clearcoat:.50,clearcoatRoughness:.29,metalness:0});
  shell.add(new T.Mesh(g,glaze));
  const lining=Array.from({length:42},(_,i)=>loc(tEnd,Math.PI*2*i/41));
  tube(shell,rim,lining,.029,46);
  const hinge=[];
  for(let i=0;i<14;i++){const u=(i-6.5)/6.5;hinge.push(loc(Math.abs(u)*1.55,u>0?Math.PI:0,.0015))}
  tube(shell,seam,hinge,.009,25);
  const head=new T.Group();head.position.set(0,.407,.53);body.add(head);
  ell(head,chest,0,-.025,-.045,.389,.282,.266);
  ell(head,face,0,-.033,.021,.365,.264,.26);
  const antennas=[],eyes=[];
  for(const s of [-1,1]){
    const eye=new T.Group();eye.position.set(s*.158,.02,.244);eye.rotation.y=s*.28;head.add(eye);eyes.push(eye);
    ell(eye,bead,0,0,0,.064,.087,.027);
    ell(eye,gleam,-.013,.028,.023,.021,.024,.007);
    ell(eye,gleam,.015,-.015,.025,.008,.01,.004);
    const pg=ell(head,blush,s*.236,-.101,.214,.070,.041,.013);pg.rotation.y=s*.29;
    const ant=new T.Group();ant.position.set(s*.148,.16,.11);head.add(ant);antennas.push(ant);
    tube(ant,cocoa,[[0,0,0],[s*.036,.125,.005],[s*.10,.244,.008],[s*.188,.275,.035]],.025);
    ell(ant,cocoa,s*.188,.285,.036,.072,.067,.063);
  }
  tube(head,bead,[[-.057,-.070,.269],[-.026,-.101,.278],[.026,-.101,.278],[.057,-.070,.269]],.012,8);
  const legs=[];
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const swing=new T.Group(),hip=i===1?.407:.361;
      swing.position.set(s*hip,.281,[.29,-.052,-.405][i]);root.add(swing);
      const tibia=new T.Group();tibia.position.set(s*.104,-.076,(1-i)*.049);swing.add(tibia);
      const femur=ell(swing,cocoa,s*.044,-.043,(1-i)*.025,.049,.094,.048);femur.rotation.z=s*.52;
      ell(swing,jointMat,s*.095,-.076,(1-i)*.046,.036,.038,.037);
      const foot=ell(tibia,cocoa,s*.018,-.115,(1-i)*.045,.063,.110,.065);foot.rotation.x=(i-1)*.28;foot.rotation.z=s*.29;
      ell(tibia,cocoa,s*.037,-.149,(1-i)*.056,.061,.053,.082);
      legs.push({s,i,swing,tibia});
    }
  }
  function pose({time=0,pace=0,alert=0,win=0}={}){
    pace=unit(pace);alert=unit(alert);win=unit(win);
    const t=time*(5+pace*6),jitter=Math.sin(t),peek=Math.sin(time*1.63);
    body.position.y=.011*Math.sin(time*3.10)+.024*pace*Math.abs(jitter)-alert*.025;
    body.rotation.z=(jitter*.054*pace)+.017*peek*(1-pace);
    head.rotation.x=-alert*.23-win*.12+.063*Math.sin(time*3+.15);
    head.rotation.y=(.08+.13*alert)*peek;
    const blink=1-.94*Math.pow(Math.max(0,Math.sin(time*1.59-.78)),110);
    eyes.forEach(o=>o.scale.y=blink);
    antennas.forEach((o,i)=>{
      const s=i?1:-1;
      o.rotation.z=s*(.03*Math.cos(t+.4+i)+.09*alert);
      o.rotation.x=.09*Math.sin(t+.6*i)-win*.21;
    });
    for(const {s,i,swing,tibia} of legs){
      const phase=t+(i+Number(s>0))*Math.PI;
      const stride=Math.sin(phase)*pace,lift=Math.max(0,Math.cos(phase))*pace;
      swing.rotation.x=.44*stride;
      swing.rotation.z=s*(.16*lift-.045*alert);
      tibia.rotation.x=.17*stride;
      tibia.position.y=-.076+.052*lift;
    }
  }
  pose();
  function dispose(){
    const gs=new Set(),ms=new Set();
    root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material);});
    gs.forEach(o=>o.dispose());ms.forEach(o=>o.dispose());
  }
  return {root,pose,dispose};
}
window.StoryLadybug3D={create};
})();
