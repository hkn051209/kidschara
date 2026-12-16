/* A small, pooled in-world VFX rig. A swept slice is a pair of actual
   travelling, tapered surfaces. Leaves, lanterns, cast cores and warning marks
   use instancing; no combat images are glued to the camera. */
(function(g){
'use strict';
const pi=Math.PI, tau=2*pi;
const sat=t=>Math.max(0,Math.min(1,t)),bell=t=>Math.sin(pi*sat(t));
  // Lake, reeds and floating lilies share the river's clock and day/night tint.
  // One opaque animated surface. The same .r as the existing bank collision.
  function pond(T,uniforms){
    return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:[
        'varying vec2 v; uniform float clock,sun;',
        'void main(){',
        'float t=mod(clock,620.0), d=length(v)*1.068;',
        'vec2 p=v*vec2(24.,33.);',
        'float waves=sin(p.x*.72+p.y+t*1.46)+.55*sin(p.x*.54-p.y*1.3+t*.81);',
        'float coast=d+waves*.007+sin(v.x*12.+v.y*5.)*.012;',
        'float curl=sin(p.x*.62+t*.57)+cos(p.y*.34+p.x*.18-t*.61);',
        'float depth=smoothstep(.28,1.,coast+curl*.046);',
        'vec3 c=mix(vec3(.117,.428,.576),vec3(.283,.744,.752),depth);',
        'float sky=smoothstep(.43,1.64,curl);',
        'c=mix(c,vec3(.58,.852,.89),.41*sky);',
        'float caustic=abs(sin(p.y*1.31+waves*.92+t*1.3));',
        'c+=vec3(.07,.142,.097)*smoothstep(.78,.99,caustic)*depth;',
        'float flecks=smoothstep(.96,1.,cos(p.y*1.92-t*2.1+waves*.33))*smoothstep(.72,.95,sin(p.x*.92+t*.8))*(.65+.35*cos(t+v.y*23.));',
        'c+=flecks*vec3(.409,.35,.26);',
        'c=mix(c,vec3(.63,.878,.791),smoothstep(.93,1.01,coast));',
        'float l=abs(coast-.954-sin(t*.91+curl)*.009);',
        'c+=vec3(.33,.26,.16)*(1.-smoothstep(.002,.011,l));',
        'c=mix(c,vec3(.50,.67,.58),smoothstep(.974,1.025,coast));',
        'float moss=smoothstep(.972,1.005,coast);',
        'vec3 bank=mix(vec3(.305,.425,.24),vec3(.563,.63,.383),.54+.21*curl);',
        'c=mix(c,bank,moss);',
        'float fade=1.-smoothstep(.995,1.043,coast);',
        'gl_FragColor=vec4(c*vec3(sun*.82+.18,sun,sun*.79+.21),fade);',
        '}'
      ].join('\n')});
  }

function create({X,A,bridgeFoot,lite,chargeLen}){
  const {T,me,scene}=X, group=new T.Group();group.name='星あかりの森';
  const v=()=>new T.Vector3(),dummy=new T.Object3D(),temp=v(),color=new T.Color();
  let clock=0,gust=null,fx=null,field=null,nowing=null,paused=false,open=0;
  const banks=[];
  function bank(geo,mat,n=110){
    const o=new T.InstancedMesh(geo,mat,n);
    o.name='森の光';o.frustumCulled=false;o.count=0;group.add(o);
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    banks.push(o);
    return (x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>{
      const k=o.count;if(k>=n||w<=.001||h<=.001||d<=.001)return;
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');
      dummy.scale.set(w,h,d);dummy.updateMatrix();
      o.setMatrixAt(k,dummy.matrix);o.setColorAt(k,color.set(c));o.count=k+1;
    };
  }
  const flat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const shimmer=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,opacity:.73,depthWrite:false,blending:T.AdditiveBlending});
  const solid=new T.MeshStandardMaterial({color:0xffffff,roughness:.79});
  const glint=bank(new T.OctahedronGeometry(1),flat,218);
  const glow=bank(new T.IcosahedronGeometry(1,0),shimmer,76);
  const leaf=bank(new T.IcosahedronGeometry(1,0),solid,226);
  const post=bank(new T.CylinderGeometry(.92,1,1,9),solid,56);
  const gem=bank(new T.IcosahedronGeometry(1,1),flat,32);
  const hair=bank(new T.BoxGeometry(1,1,1),flat,70);
  const donut=bank(new T.TorusGeometry(1,.037,5,48),flat,20);
  const starShape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*pi/5,r=i%2===0?1:.48;starShape[i===0?'moveTo':'lineTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  starShape.closePath();
  const star=bank(new T.ExtrudeGeometry(starShape,{depth:.23,bevelEnabled:true,bevelThickness:.07,bevelSize:.055,bevelSegments:1}),flat,54);
  const particles=[];
  function particle(x,y,z,vx,vy,vz,dur,tint,s,type=0,weight=5,wait=0){
    if(particles.length>(lite()?135:190))particles.shift();
    particles.push({x,y,z,vx,vy,vz,dur,tint,s,type,weight,t:-wait,a:Math.random()*tau});
  }
  function scatter(at,n,pal,force=1,lift=1){
    for(let j=0;j<n;j++){
      const a=j*2.399+Math.random()*.27,r=force*(.7+Math.random()*2.45),h=lift*(.28+Math.random()*3.65);
      particle(at.x,at.y,at.z,Math.cos(a)*r,h,Math.sin(a)*r,.44+Math.random()*.44,pal[j%pal.length],(.035+Math.random()*.057)*Math.sqrt(force),j%4===0?1:j%6===0?2:0,7,j%3*.033);
    }
  }
  function particlesStep(dt){
    for(let i=particles.length-1;i>=0;i--){
      const q=particles[i];q.t+=dt;if(q.t<0)continue;
      const u=q.t/q.dur,s=q.s*Math.pow(1-sat(u),.46);
      if(u>=1||q.y<-.11){particles[i]=particles[particles.length-1];particles.pop();continue;}
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=q.weight*dt;
      if(q.type===1)leaf(q.x,q.y,q.z,s*1.17,s*.44,s*2.2,q.tint,q.a+u*4.3,q.a+u*4,q.a-u*3);
      else if(q.type===2)star(q.x,q.y,q.z,s*1.5,s*1.5,s,q.tint,0,A.yaw+u*1.63,q.a-u*2.8);
      else glint(q.x,q.y,q.z,s,s*1.89,s,q.tint,-q.vz*.37,q.a,q.vx*.32+u*1.3);
    }
  }
  function trailLamp(l,main,p){
    if(l.distance>(lite()?18:25))return;
    const [x,z]=l.lamp;
    // Carved lantern a little to one side of its trigger, never on the path center.
    const side=l.i%2===0?-1:1, xx=x+side*1.03,zz=z-.03;
    if(Math.hypot(p.x-xx,p.z-zz)<.50||((xx-p.x)*Math.sin(A.yaw)+(zz-p.z)*Math.cos(A.yaw)>.4&&Math.abs((xx-p.x)*Math.cos(A.yaw)-(zz-p.z)*Math.sin(A.yaw))<.99&&l.distance<6))return;
    const t=clock+l.i*1.63,h=l.lit?1:.83+.053*Math.sin(t*3.3),tint=l.lit?'#ffec8d':l.col;
    post(xx,.14,zz,.37,.28,.37,'#767c65');
    post(xx,.51,zz,.139,.86,.139,'#8f5d36');
    post(xx,.72,zz,.193,.062,.193,'#e2ac58');
    post(xx,.85,zz,.29,.13,.29,'#583922');
    for(let j=0;j<6;j++){
      const phi=j*pi/3,dx=Math.sin(phi),dz=Math.cos(phi);
      leaf(xx+dx*.23,.17+.035*(j%2),zz+dz*.23,.12,.069,.27,j%2?'#84be63':'#578953',-.42,phi);
      leaf(xx+.182*dx,.965+.032*(j%2),zz+.182*dz,.109,.21,.047,l.lit?'#d2974c':l.col,.72,phi);
      hair(xx+dx*.214,1.19,zz+dz*.214,.035,.44,.035,'#9b653e',0,phi);
    }
    gem(xx,1.19,zz,.222,.305*h,.225,l.lit?'#fffbba':'#f6dc95');
    post(xx,1.436,zz,.292,.104,.292,'#976039');
    leaf(xx,1.52,zz,.35,.18,.35,'#568773');glint(xx,1.658,zz,.087,.17,.087,'#ffde76');
    if(main||l.lit){
      glow(xx,1.18,zz,.29*h,.34*h,.29*h,l.lit?'#d99637':'#9e824a');
      for(let j=0;j<6;j++){
        const a=t*.97+j*2.4,q=(t*.44+j*.24)%1,size=.043*bell(q);
        glint(xx+.42*Math.sin(a),.88+q*1.21,zz+.42*Math.cos(a),size,size*1.8,size,tint);
      }
    }
    if(main&&!l.lit){
      const r=.162+.022*Math.sin(t*3);
      star(xx,1.99+.068*Math.sin(t*3),zz,r,r,.21,'#ffe582',0,A.yaw+Math.sin(t)*.2,.13*Math.sin(t*2));
      const rr=.75+.21*((t*.71)%1);
      donut(x,.047,z,rr,rr,.27,'#fcd578',pi/2);
    }
  }
  function guide(path,p){
    let x=p.x,z=p.z,travel=0,marker=1.37+clock*.55%.87;
    for(const node of path){
      const dx=node[0]-x,dz=node[1]-z,l=Math.hypot(dx,dz),y=Math.atan2(dx,dz);
      if(l<.01)continue;
      while(marker<travel+l-.05&&marker<11.5){
        const q=(marker-travel)/l;if(q<0){marker+=1.18;continue;}
        const u=x+dx*q,w=z+dz*q,s=(1-marker/15)*(.85+.18*Math.sin(clock*4-marker*.86)),base=.063+bridgeFoot(u,w);
        for(const sign of [-1,1]){
          const a=y+sign*.86;
          glint(u-Math.sin(a)*.14*s,base,w-Math.cos(a)*.14*s,.091*s,.027,.254*s,'#ffd875',0,a);
          glint(u-Math.sin(a)*.14*s,base+.013,w-Math.cos(a)*.14*s,.052*s,.028,.198*s,'#fff6b9',0,a);
        }
        glint(u,base+.026,w,.059*s,.059*s,.059*s,'#ffec95');
        marker+=1.29;
      }
      x=node[0];z=node[1];travel+=l;if(travel>12)break;
    }
  }
  // Shared, camera-independent strips. Each vertex lives in world coordinates.
  const ribbonPool=[];
  function ribbon(){
    const n=28,geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((n+1)*2*3),3),idx=[];
    for(let i=0;i<n;i++){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
    geo.setAttribute('position',pos);geo.setIndex(idx);
    const mat=new T.MeshBasicMaterial({color:'#fffbaf',side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;group.add(mesh);
    return {mesh,mat,n,pos,age:0};
  }
  function draw({mesh,mat,n,pos},d,q){
    const width=d.w*(1-.5*q),arc=d.arc;
    for(let i=0;i<=n;i++){
      const v=i/n,taper=bell(v)**.65,phi=d.yaw+(v-.5)*arc+d.spin*q;
      const radius=d.r*(.72+.5*q),y=d.at.y+d.lift*q+d.slope*Math.sin(phi-d.yaw);
      for(let k=0;k<2;k++){
        const r=radius+(k-.5)*taper*width;
        pos.setXYZ(i*2+k,d.at.x+Math.sin(phi)*r,y+(k-.5)*width*taper*.44,d.at.z+Math.cos(phi)*r);
      }
    }
    mat.color.set(d.tint);mat.opacity=(d.a||.87)*Math.pow(1-q,.65);
    mesh.visible=true;pos.needsUpdate=true;
  }
  function cut(at,r,tint,yaw=0,spin=1.33,arc=pi*1.3,slope=.38,dur=.45,w=.30,lift=.17){
    let obj=ribbonPool.find(o=>!o.data);
    if(!obj&&ribbonPool.length<12){obj=ribbon();ribbonPool.push(obj);}
    if(!obj)obj=ribbonPool.reduce((a,b)=>a.age>b.age?a:b);
    obj.data={at:at.clone(),r,tint,yaw,spin,arc,slope,dur,w,lift};obj.age=0;draw(obj,obj.data,0);
  }
  function rip(at,r,c1,c2,yaw,tilt,arc=tau){
    cut(at,r,c1,yaw,1.35,arc,tilt,.50,.36,.2);
    cut(at,r*1.054,c2,yaw+.13,1.48,arc*.93,tilt,.42,.105,.25);
  }
  function spell(at,tg,kind,light){
    let dest=tg.pos.clone().setY(tg.def.cy*.73+tg.y),age=0;
    const from=at.clone().setY(at.y+.65),r=tg.def.r;
    const tint=light?'#80e3fd':'#a8ed81',shine=light?'#e5feff':'#fffcbe';
    const dur=kind===1?.30:kind===2?.37:.57;
    const yaw=Math.atan2(dest.x-from.x,dest.z-from.z);
    if(kind===1)rip(from,.92,tint,shine,yaw,-.22,pi*.94);
    if(kind===2||kind===3){
      rip(dest.clone().setY(.095),Math.min(3,r+.83),kind===3?'#ffd870':tint,shine,yaw,.065);
      scatter(from,9,[tint,shine],.62,.48);
    }
    return {kind,tg,dur,light,step(dt){
      age+=dt;const q=sat(age/dur);
      dest=tg.pos.clone().setY(tg.def.cy*.73+tg.y);
      if(kind===2&&light){
        // A descending fork of light, not a recoloured flower or screen decal.
        const h=4.16,spread=Math.sin(q*pi*.91),v=8*sat(q*1.13),cx=Math.cos(A.yaw),sz=Math.sin(A.yaw);
        const path=[0,.18,-.16,.28,-.33,.05,-.25,.18,0];
        let prev=0;
        for(let k=0;k<v;k++){
          const u=Math.min(1,v-k),b=path[k+1]*spread;
          const x=(prev+b)*.5,y=dest.y+h*(1-(k+u*.5)/8),len=Math.hypot(b-prev,h/8);
          const angle=-Math.atan2(prev-b,h/8),w=.051+.024*Math.sin(k*3+q*8);
          glint(dest.x+x*cx,y,dest.z-x*sz,w,len*.67,w,'#fffccb',0,A.yaw,angle);
          glow(dest.x+x*cx,y,dest.z-x*sz,w*2.34,len*.68,w*2.34,'#43beed',0,A.yaw,angle);
          prev=b;
        }
        const sy=dest.y+h*(1-v/8);
        star(dest.x+prev*cx,sy,dest.z-prev*sz,.14,.29,.14,'#fffde8',0,A.yaw,age*9);
      }else if(kind===1){
        const c=from.clone().lerp(dest,q);
        for(let i=-1;i<=1;i++){
          const dx=Math.cos(yaw)*i*bell(q)*.65,dz=-Math.sin(yaw)*i*bell(q)*.65;
          const a=clock*7+i*2.5;
          glint(c.x+dx,c.y+.24*bell(q),c.z+dz,.128,.185,.27,shine,-q*.23,yaw,a);
          leaf(c.x+dx,c.y+.24*bell(q),c.z+dz,.14,.077,.34,tint,a,yaw,a*.6);
        }
        particle(c.x,c.y+.24*bell(q),c.z,Math.sin(clock*13),.9,Math.cos(clock*13),.32,tint,.078,1,1.8);
      }else {
        const count=kind===3?6:1;
        for(let i=0;i<count;i++){
          const phi=tau*i/count+clock*3.6,f=count===1?0:1.76*(1-q**3);
          const x=dest.x+Math.sin(phi)*f,z=dest.z+Math.cos(phi)*f,y=dest.y+(1-q**2)*(kind===3?4.6:3.3);
          const s=kind===3?.248:.32;
          star(x,y,z,s,s,s,kind===3?'#ffdb68':shine,0,A.yaw,phi);
          glint(x,y+.43,z,s*.53,.77,s*.53,kind===3?'#fffacd':tint);
          glow(x,y,z,s*1.25,s*1.25,s*1.25,kind===3?'#cd821f':tint);
        }
      }
      return q>=1;
    }};
  }
  function strike(m,at,hit){
    const light=hit.weapon==='thunder',big=hit.kind>=2,weak=hit.combo||hit.strong;
    const tint=light?'#75ceff':'#a1ef77',gold=hit.kind===3?'#ffb557':light?'#88ffff':'#ffdf69';
    const pal=hit.hard?['#9aa8c4','#d0e5ff']:weak?['#ffffc3',tint,gold,'#ffb548']:['#fff3cd',tint,gold];
    scatter(at,big?26:hit.kind===1?17:7,pal,big?1.55:.77,big?1.24:.73);
    if(big){
      const r=Math.min(m.def.r+1.04,3.6),anchor=m.pos.clone().setY(.17);
      rip(anchor,r,gold,'#fffcca',m.yaw,.10);
      rip(at.clone().setY(Math.max(.37,at.y*.85)),.84*r,tint,'#f4ffcd',m.yaw,-.38,pi*1.49);
      if(hit.kind===3)rip(anchor.clone().setY(.64),r*1.35,'#ffbc5d','#fffcc4',m.yaw,.68);
    }else if(hit.kind===1)rip(at,.73,tint,'#ffffb3',m.yaw,.215,pi*1.48);
    if(!field)return;
    field.fxAt.copy(at);field.lastHit={weak:!!weak};field.mon=m;
    field.flash=light?(weak?.59:.26):0;field.leaf=light?0:.53;
  }
  function mark(m){
    const r=m.def.r+.26,z=m.pos.z,x=m.pos.x,t=clock,life=sat(m.starOpen/.48);
    const h=m.y+m.def.cy*1.72+.46+.12*Math.sin(3*t);
    for(let j=0;j<3;j++){
      const a=t*2.54+j*tau/3;
      const xx=x+r*Math.sin(a),zz=z+r*Math.cos(a),s=.089*life;
      glint(xx,.34+.13*Math.sin(t*2.1+j*2.4),zz,s,s*1.65,s,'#ffe78b');
    }
    star(x,h,z,.17*life,.17*life,.15*life,'#ffe66e',0,A.yaw,.32*Math.sin(t*5));
  }
  const dangers=['charge','tackle','lunge'];
  function warning(m){
    if(!m||!m.st.startsWith('wind')||!m.aggro)return;
    const u=m.st.slice(4),dir=m.yaw,d=m.def,r=d.r,side=Math.cos(dir),forward=Math.sin(dir);
    const base=bridgeFoot(m.pos.x,m.pos.z)+.1;
    if(dangers.includes(u)){
      const len=u==='charge'?chargeLen(m):u==='tackle'?3.2:5.2;
      const wide=u==='charge'?Math.max(1.10,r+.27):u==='tackle'?.71:.95;
      const wind=u==='charge'?1.15:u==='tackle'?.75:1.03;
      const lead=Math.max(.3,Math.min(len-.25,len*sat(m.t/wind)));
      const wet=u==='lunge',col=wet?'#66eeff':'#ffb054';
      for(const sign of [-1,1]){
        const x=m.pos.x+sign*side*wide,z=m.pos.z-sign*forward*wide;
        hair(x+forward*len/2,base,z+side*len/2,.04,.031,len,col,0,dir);
        hair(x+forward*lead/2,base+.018,z+side*lead/2,.069,.045,lead,'#fff2ab',0,dir);
      }
      if(wet){
        // Static edge plus a line of ripples moving down the true lane.
        // No sudden extra width and no water is painted behind the attacker.
        for(let j=0;j<4;j++){
          const t=(clock*1.35+j*.25)%1,travel=.45+t*(len-.90),f=.25+t*.48;
          donut(m.pos.x+forward*travel,base+.018,m.pos.z+side*travel,f,f,.25,wet?'#dbfffa':'#ffd891',pi/2);
        }
      }
      for(let j=0;j<3;j++){
        const l=(clock*3.65+j*len/3)%len;
        for(const sign of [-1,1]){
          const a=dir+sign*.92;
          glint(m.pos.x+forward*l-.25*Math.sin(a),base+.06,m.pos.z+side*l-.25*Math.cos(a),.057,.045,.35,'#fff9ce',0,a);
        }
      }
    }else if(['jump','spin','stomp'].includes(u)){
      const radius=u==='jump'?d.jumpR:u==='spin'?d.spinR:d.stompR,at=u==='jump'?m.target:m.pos;
      const rt=radius*(1-sat(m.t/(u==='stomp'?1.35:.96))*.66);
      donut(at.x,base,at.z,radius,radius,.31,'#ffb569',pi/2);
      donut(at.x,base+.014,at.z,rt,rt,.24,'#fff199',pi/2);
      if(u==='spin'){
        const c='#fff5cb';
        for(let k=0;k<8;k++){
          const a=(clock*.43+k/8)*tau,rx=at.x+Math.sin(a)*(radius-.23),rz=at.z+Math.cos(a)*(radius-.23);
          hair(rx,base+.035,rz,.063,.043,.34,c,0,a+pi/2);
        }
      }
    }
  }
  function enemyState(m,state,old){
    if(!field||!m.aggro)return;
    if(state==='intro'&&(m.def.boss||m.kind==='mokodon')){
      const at=m.pos.clone().setY(.28);
      scatter(at,14,['#6bc989','#baed86','#ffda7c'],.89,1.55);
      rip(at.setY(.083),m.def.r+.4,'#dab760','#fff3a5',m.yaw,.06,pi*.72);
    }
    const riverFish=m.kind==='kiradora',croc=m.kind==='suiren';
    if(croc&&['windlunge','windstomp','stomp','lunge'].includes(state)||riverFish&&['windlunge','lunge'].includes(state)){
      field.source=m;field.age=0;field.yaw=m.yaw;field.origin.copy(m.pos);
      field.method=/stomp/.test(state)?'ring':'line';field.phase=/^wind/.test(state)?'wind-'+field.method:'water';
      field.width=m.def.r;field.range=m.def.stompR||6.35;field.waterSize=riverFish?.71:1;
    }
    if(state==='land'||state==='dizzy'||state==='stomp'||state==='spin'){
      const center=m.pos.clone().setY(.134);
      const wet=!!m.def.moves.includes('lunge'),r=state==='spin'?m.def.spinR:state==='stomp'?m.def.stompR:state==='land'&&old==='jump'?m.def.jumpR:m.def.r+.6;
      rip(center,Math.min(5.9,r||1.55),wet?'#70dcdf':'#e4af74',wet?'#c9ffff':'#ffe693',m.yaw,.078);
      scatter(center,16,wet?['#8bdeef','#98f6f8','#f5ffff']:['#d29f61','#8cad4e','#bb8147'],1.3,.69);
    }
  }
  function light(c){
    const at=new T.Vector3(c.lamp[0],.79,c.lamp[1]);
    rip(at.clone().setY(.12),1.4,'#fee58c','#fffaca',clock,.11);
    scatter(at,24,['#ffda67','#fcfff1',c.col],.83,1.26);
  }
  function weather(p){
    const count=lite()?12:25;
    for(let i=0;i<count;i++){
      const q=(.073*clock+i*.753)%1,phi=clock*(.71+i*.029)+i,
        x=p.x+((i*6.16+8-p.x)%16+16)%16-8+Math.sin(phi)*.58,
        z=p.z+((i*5.07+9-p.z)%18+18)%18-9+.37*Math.sin(phi*.67),
        y=.08+(1-q)*5.5,s=(.046+.016*Math.sin(i*8))*bell(q);
      if(i%3===0)glint(x,y,z,s*.64,s,s*.64,'#ffe494');
      else leaf(x,y,z,s,s*.35,s*1.68,['#e2b94f','#a8cf69','#d6d367','#ffce78'][i%4],phi*2,phi*.64,phi*.94);
    }
  }
  function begin(){
    clock=0;particles.length=0;scene.add(group);group.visible=true;
    if(!fx){fx=g.HuntVolume.make(T,group);gust=group.getObjectByName('wind-sweep');}
    field={origin:v(),fxAt:v(),yaw:0,age:0,phase:'rest',method:'line',resolved:false,impact:0,hitZ:0,flash:0,leaf:0,slash:0,mon:null,source:null};
    for(const b of banks)b.count=0;
    fx.time(field,{yaw:0,pos:me.root.position,y:0},0);
  }
  function frame(dt,p){
    clock+=dt;for(const o of banks)o.count=0;
    for(const o of ribbonPool)if(o.data){
      o.age+=dt;if(o.age>o.data.dur){o.mesh.visible=false;o.data=null;}else draw(o,o.data,o.age/o.data.dur);
    }
    field.age+=dt;
    if(field.phase.startsWith('wind')&&field.source){
      if(!field.source.st.startsWith('wind'))field.phase='rest';
      else field.yaw=field.source.yaw;
    }
    if(field.phase==='water'&&field.age>.92)field.phase='rest';
    field.flash=Math.max(0,field.flash-dt);field.leaf=Math.max(0,field.leaf-dt);
    const front=field.method==='line'?Math.min(5.34,.63+8.15*field.age):Math.min(field.range||6,1.3+field.age*14);
    fx.time(field,field.mon||field.source||{yaw:0,pos:p,y:0},front);
    if(gust?.visible)gust.material.opacity*=.32;
    weather(p);particlesStep(dt);
  }
  function bankGarden(p){
    if(Math.hypot(p.x-55,p.z+6)>26)return;
    // Reeds, waterlilies and rock flats break up the round shore without adding hitboxes.
    const count=lite()?14:22;
    for(let i=0;i<count;i++){
      const a=i*2.4+.18,r=5.64+(i*3.96%1.06),x=55+r*Math.sin(a),z=-6+r*Math.cos(a);
      if(Math.hypot(p.x-x,p.z-z)>(lite()?17:22))continue;
      const q=.5+.5*Math.sin(i*19),b=.09*Math.sin(clock*.78+i*6.6);
      if(i%3===1){
        for(let j=0;j<3;j++){
          const h=.14+.115*j*(.66+.35*q),w=h*(1+j*.42);
          leaf(x+.22*j,.037,z-.195*j,w,h,w*.73,j===0?'#909e80':j===1?'#688777':'#7b9383',.17,a+j);
          leaf(x+.22*j,h*.75+.046,z-.195*j,w*.77,.049,w*.56,'#8bbb69',.16,a+j);
        }
      }else{
        for(let j=0;j<3;j++){
          const s=.218+.125*q-.024*j,u=a+j*2.094,c=x+Math.sin(u)*.23,d=z+Math.cos(u)*.23;
          leaf(c,.064+b*.1,d,s,.029,s*1.18,j%2?'#9ed06a':'#62ad7b',b,u);
        }
        if(i%2===0){
          for(let j=0;j<5;j++){
            const u=a+j*1.257;
            leaf(x+.096*Math.sin(u),.144+b*.1,z+.096*Math.cos(u),.113,.052,.184,i%4?'#fff0d3':'#ffc2d2',-.44+b,u);
          }
          glint(x,.19,z,.096,.099,.096,'#ffe97e');
        }
      }
      if(i%3!==2)continue;
      const rx=55+Math.sin(a)*6.27,rz=-6+Math.cos(a)*6.27;
      for(let j=0;j<4;j++){
        const u=a+j*1.571,h=.28+.13*Math.sin(i+j),c=rx+.16*Math.sin(u),d=rz+.16*Math.cos(u);
        leaf(c,h*.82,d,.056,h,.079,j%2?'#699966':'#a6c95f',.36+b,u);
      }
      post(rx,.36,rz,.019,.71,.019,'#6d995b',b,a);
      leaf(rx+b*.75*Math.sin(a),.79,rz+b*.75*Math.cos(a),.074,.185,.074,'#b6774b',b,a);
    }
  }
  function gift(p,target,rank){
    if(rank<1||target)return;
    const a=A.yaw,s=Math.sin(a),c=Math.cos(a),q=.22*Math.sin(clock*1.7),g=.91+q*.58;
    const x=p.x-.65*c-.22*s,y=p.y+g,z=p.z+.65*s-.22*c;
    const h=.069+.008*rank;
    const tint=rank===3?'#ffcd57':rank===2?'#bcfff1':'#fff2c7';
    star(x,y,z,h,h,h,tint,0,a,q*1.88);
    if(rank===3)for(let j=-1;j<=1;j+=2){
      glint(x+j*c*.116,y+.045+.05*Math.sin(clock*10),z-j*s*.116,.037,.088,.022,'#fff9de',0,a,j*(-.84+.42*Math.sin(clock*10)));
    }
    if(Math.floor(clock*10)%2===0)glint(x-.08*s,y-.1,z-.085*c,.018,.029,.018,'#fffbbf',0,a,clock*4);
  }
  function paint(dt,p,route,target,enemies){
    bankGarden(p);gift(p,target,route.tier);
    for(const l of route.goals)trailLamp(l,route.selected===l.id,p);
    if(route.guides.length)guide(route.guides,p);
    for(const m of enemies){
      if(m.gone||m.away||!m.aggro||!m.parts.root.visible||m.hp<=0)continue;
      if(m.starOpen>0)mark(m);warning(m);
      if(['charge','lunge','tackle'].includes(m.st)&&Math.floor(m.t*27)!==Math.floor((m.t-dt)*27)){
        const wet=m.st==='lunge', x=m.pos.x,z=m.pos.z;
        for(let i=0;i<3;i++){
          const a=m.yaw+i*2.48;
          particle(x+Math.sin(a)*m.def.r*.58,.25,z+Math.cos(a)*m.def.r*.58,Math.sin(a)*1.42,1.34+Math.random()*1.46,Math.cos(a)*1.42,.39+Math.random()*.29,wet?(i%2?'#6ad3ec':'#dffff8'):(i%2?'#eab868':'#aaca6b'),.089,wet?0:1,6);
        }
      }
    }
    for(const o of banks){o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;}}
  }
  function exit(){
    scene.remove(group);particles.length=0;field=null;for(const o of ribbonPool){o.mesh.visible=false;o.data=null;}
  }
  return {begin,frame,paint,exit,light,spell,strike,enemyState,
    shower(){scatter(me.root.position.clone().setY(1.5),34,['#ffcc67','#fcfff1','#ffb5b2','#96eff3'],1.13,1.4);},
    dodge(at){rip(at.clone().setY(.09),.66,'#7aeada','#fffedf',A.yaw,.08,pi);scatter(at,8,['#ace4a5','#ffe179','#83cef4'],.61,.52);},
    spark(b){const p=b.m.position;particle(p.x,p.y,p.z,.13,.11,.23,.19,b.starWeapon==='thunder'?'#abe6ff':'#d0fb85',.093,b.starWeapon==='thunder'?0:1,.25);},
    status(){return {particles:particles.length,slices:ribbonPool.filter(m=>m.data).length,water:field?.phase,thunder:field?.flash||0,leaf:field?.leaf||0,quads:banks.reduce((n,o)=>n+o.count,0)};}
  };
}
g.StarArt={create,pond};
})(window);
