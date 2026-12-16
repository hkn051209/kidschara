/* World-space hunt FX: animated cross-sections, fixed particle pools, no image assets. */
(function(g){
  const PI=Math.PI,TAU=2*PI;
  const clamp=v=>Math.max(0,Math.min(1,v)), ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a+(b-a)*t;
  const hash=n=>{const q=Math.sin(n*127.1+77.34)*43758.5453;return q-Math.floor(q);};
  function make(T,root){
    const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    const add=(geo,mat,name,order=0)=>{const m=new T.Mesh(geo,mat);m.name=name;m.renderOrder=order;m.userData.noLine=true;m.userData.noCast=true;m.frustumCulled=false;m.visible=false;root.add(m);return m;};
    const color=(c,extra={})=>new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,toneMapped:false,...extra});
    const shade=(uniforms,vertexShader,fragmentShader,opts={})=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false,...opts});
    const planeVS=`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
    const waveMat=()=>shade({uTime:{value:0},uFade:{value:0},uRing:{value:0}},`
      varying vec3 N; varying vec3 W; varying vec2 st;
      void main(){
        st=uv;W=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
      }`,`
      uniform float uTime,uFade,uRing;
      varying vec3 N,W; varying vec2 st;
      void main(){
        vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(cameraPosition-W);
        float rim=pow(max(0.,1.-abs(dot(n,v))),2.5);
        float sf=max(0.,dot(n,normalize(vec3(-.42,.81,.39))));
        float spec=pow(max(0.,dot(n,normalize(v+vec3(-.44,.77,.46)))),17.0);
        float ripple=sin(13.*W.x+4.*W.z+10.*st.y-uTime*24.)
                    +.53*sin(-16.*W.x+8.*W.z-7.*st.y+uTime*17.);
        float trail=sin(20.*W.z+5.*W.x+9.*st.y-uTime*14.);
        float lightBands=smoothstep(.48,1.39,ripple)*(.5+.5*trail);
        float streak=smoothstep(.88,1.41,ripple)*(.46+.54*sin(10.*W.z-uTime*13.)*.5);
        float lace=sin(24.*st.y+3.*sin(W.x*8.4+W.z*4.6-uTime*6.2))
                 +.45*sin(W.x*30.+W.z*31.-uTime*14.);
        float crown=(st.y-.58-.032*ripple)/(.14+.032*trail);
        float lip=exp(-crown*crown);
        float foam=smoothstep(.18,.76,lip*(.73+.53*lace));
        float curl=st.y-.64-.035*ripple-.015*sin(W.x*24.+W.z*17.-uTime*24.);
        float fringe=(1.-smoothstep(.018,.110,abs(curl)))*(.76+.24*sin(W.x*11.+W.z*16.+uTime*13.));
        foam=max(foam,fringe);
        float soles=(1.-smoothstep(.027,.12,abs(st.y-.167-.041*trail)))*smoothstep(.07,.69,lace*.5+.26);
        foam=max(foam,soles*.62);
        foam=max(foam*.92,streak*.27+spec*.54);
        float shift=clamp(sf*.51+rim*.28+lightBands*.34,0.,1.);
        vec3 c=mix(vec3(.034,.43,.55),vec3(.25,.88,.88),shift);
        c=mix(c,vec3(.81,1.,.96),foam*.95);
        float sideFade=mix(smoothstep(0.,.16,min(st.x,1.-st.x)),1.,uRing);
        float edge=smoothstep(0.,.11,min(st.y,1.-st.y));
        float a=uFade*sideFade*edge*(.53+.39*foam+.08*rim);
        if(a<.013)discard;
        gl_FragColor=vec4(c,a);
      }`);
    const curve=[[-2.8,.00],[-2.14,.055],[-1.56,.16],[-1.06,.38],[-.63,.68],[-.36,.91],[-.12,1.0],[.095,.90],[.19,.67],[.16,.39],[.11,.13],[.035,.006]];
    function grid(rows,cols){
      const geo=new T.BufferGeometry(),pos=new Float32Array(rows*cols*3);
      const uv=new Float32Array(rows*cols*2),ind=[];
      for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){
        uv[k*2]=i/(cols-1);uv[k*2+1]=j/(rows-1);
        if(j&&i)ind.push(k,k-1,k-cols,k-1,k-cols-1,k-cols);
      }
      geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(ind);return geo;
    }
    function waterTube(radial){
      const n=radial?81:37;
      const mesh=add(grid(curve.length,n),waveMat(),radial?'water-surge-ring':'water-surge',6);
      mesh.material.uniforms.uRing.value=radial?1:0;
      return {mesh,n};
    }
    const line=waterTube(false),ring=waterTube(true);
    // Ripples are terrain-aligned alpha masks with irregular bands, not billboard circles.
    function ripple(name,mode,order=4){
      return add(new T.PlaneGeometry(2,2),shade({uTime:{value:0},uFade:{value:0},uMode:{value:mode}},planeVS,`
        uniform float uTime,uFade,uMode;
        varying vec2 st;
        void main(){
          vec2 p=st*2.-1.;float a=atan(p.y,p.x), r=length(p);
          float j=.032*sin(a*8.-uTime*3.8)+.026*cos(a*13.+uTime*4.)+.013*sin(a*27.+uTime*7.5);
          float rim=(1.-smoothstep(.008,.138,abs(r+j-.78)));
          float past=(1.-smoothstep(.012,.082,abs(r-j*.7-.55)));
          float shred=.5+.5*sin(a*21.-uTime*11.+r*32.);
          float pool=(1.-smoothstep(.1,1.,r+j))*( .22+.17*sin(p.x*19.+p.y*18.+uTime*11.));
          float fleck=(1.-smoothstep(.006,.036,abs(sin(r*20.+sin(a*11.-uTime*4.))* .10)))*smoothstep(.19,.72,shred);
          float v=uMode>1.5?rim*(.83+.17*shred):uMode>.5?(rim*.54+past*.26)*shred+pool+fleck*pool:rim*(.36+.64*shred)+past*.25;
          vec3 c=mix(vec3(.035,.47,.56),vec3(.81,.99,1.),clamp(rim*.7+past*.26+fleck*.15,0.,1.));
          gl_FragColor=vec4(c,uFade*v*(1.-smoothstep(.9,1.02,r+j)));
        }`),name,order);
    }
    const wash=ripple('wash-in-wake',1,3),circle=ripple('ring-on-floor',2,4);
    const puddles=Array.from({length:6},(_,i)=>ripple('splash-ripple-'+i,0));
    const droplets=new T.InstancedMesh(new T.SphereGeometry(1,8,5),
      new T.MeshPhongMaterial({color:0xffffff,shininess:47,specular:0xcceff7,emissive:0x0b3044,emissiveIntensity:.42}),86);
    droplets.instanceMatrix.setUsage(T.DynamicDrawUsage);
    droplets.name='ballistic-water';droplets.userData.noCast=true;droplets.userData.noLine=true;droplets.visible=false;droplets.frustumCulled=false;root.add(droplets);
    const matrix=new T.Matrix4(),point=v3(),dropAxis=v3(.85,0,.53).normalize(),sz=v3(),quat=new T.Quaternion(),Y=v3(0,1,0),C=new T.Color();
    function drop(q,x,y,z,w,h,c,tip=0){
      droplets.setMatrixAt(q,matrix.compose(point.set(x,y,z),quat.setFromAxisAngle(dropAxis,tip),sz.set(w,h,w*.92)));
      if(c!=null)droplets.setColorAt(q,C.setHex(c));
    }
    const waterTints=[0x54d5e5,0x92e5e7,0xd8ffff,0xa5e8ee,0xf7fff4];
    for(let i=0;i<86;i++)drop(i,0,-4,0,0,0,waterTints[i%5]);
    const local=v3();
    function place(cfg,x,y,z,out=local){
      const k=cfg.size||1;
      return out.set(cfg.x+cfg.c*x*k+cfg.s*z,y*k,cfg.z-cfg.s*x*k+cfg.c*z);
    }
    function surface(obj,cfg,radial){
      const {mesh:o,n}=obj;
      o.visible=true;
      const t=cfg.age, alpha=1-ease((t-(radial?.53:.72))/(radial?.405:.48));
      const swell=(.28+.72*ease(t/.23))*(1-.68*ease((t-(radial?.50:.69))/.39));
      o.material.uniforms.uTime.value=t;o.material.uniforms.uFade.value=alpha*(.67+.33*ease(t/.13));
      o.position.set(cfg.x,0,cfg.z);o.rotation.y=cfg.yaw;o.scale.set(cfg.size,cfg.size,1);
      const p=o.geometry.attributes.position;
      for(let j=0,k=0;j<curve.length;j++){
        for(let i=0;i<n;i++,k++){
          const u=i/(n-1),w=2*u-1,a=u*TAU;
          const und=radial?Math.sin(a*5.0+t*8.5)+.51*Math.sin(a*11.-t*14.):Math.sin(w*3.9+t*10.6)+.31*Math.sin(w*8.8-t*9.0);
          const q=radial?.58+.24*und:.92+.19*und;
          const edge=radial?1:Math.pow(Math.max(0,1-Math.abs(w)**3.1),.64);
          const [d,e]=curve[j];
          // Foamed lip curves over the face. The thin scallops still have an actual back and side.
          const z=cfg.front+d*(.48+.52*ease(t/.21))+.15*und*(.18+e)-(!radial?.43*w*w:0);
          const y=.042+e*swell*Math.max(.21,q)*edge*(radial?.97:1.37);
          if(radial)p.setXYZ(k,Math.sin(a)*Math.max(.08,z),y,Math.cos(a)*Math.max(.08,z));
          else p.setXYZ(k,w*(1.26+.32*(1-e)+.1*Math.sin(8*t+w*5)),y,z);
        }
      }
      p.needsUpdate=true;o.geometry.computeVertexNormals();
    }
    function floor(o,cfg,x,z,hx,hz,t,alpha){
      o.visible=alpha>.009;
      if(!o.visible)return;
      place(cfg,x,.037+o.renderOrder*.004,z,o.position);o.rotation.set(-PI/2,0,cfg.yaw);
      o.scale.set(hx*(cfg.radial?1:cfg.size),hz,1);o.material.uniforms.uTime.value=t;o.material.uniforms.uFade.value=clamp(alpha);
    }
    function updateWater(cfg){
      const {age:t,water,wind,radial}=cfg;
      line.mesh.visible=water&&!radial;ring.mesh.visible=water&&radial;
      if(line.mesh.visible)surface(line,cfg,false);
      if(ring.mesh.visible)surface(ring,cfg,true);
      const step=cfg.front;
      const wake=water&&!radial?1-ease((t-.66)/.54):0;
      floor(wash,cfg,0,Math.max(.68,step-1.72),1.73,Math.min(3.05,.9+t*6),t,.89*wake);
      floor(circle,cfg,0,0,step*1.23,step*1.23,t,water&&radial?.88*(1-ease((t-.44)/.43)):0);
      for(let i=0;i<puddles.length;i++){
        const lag=i*.139,u=(t-lag-.075)/.56,z=1.38+i*1.49;
        const mark=wind&&i<2,active=water&&(radial?cfg.front>2:u>0&&u<1);
        const side=i%2?1:-1,a=i*TAU/6+.19,rr=radial?Math.max(.7,cfg.front-1.7-(i%3)*.27):0;
        const q=mark?(t*.95+i*.3)%1:radial?(t*1.42+i*.2)%1:clamp(u);
        floor(puddles[i],cfg,mark?side*.83:radial?Math.cos(a)*rr:side*.34,
          mark?1.50:radial?Math.sin(a)*rr:z,.35+q*(radial?1.09:1.20),.36+q*.87,t,
          mark?ease((t-.16)/.35)*(1-q)*.91:active?.82*(1-q)*(1-ease((t-.67)/.54)):0);
      }
      droplets.visible=wind||water;
      if(!droplets.visible)return;
      for(let i=0;i<86;i++){
        const a=hash(i+18),b=hash(i+99),c=hash(i+3),d=hash(i+54),s=2*a-1;
        let x,z,y,w,dy=0;
        if(wind){
          if(i>29||t<.16){drop(i,0,-4,0,0,0);continue;}
          const u=(t*(1.1+a*.34)+b)%1;
          x=(i%2?1:-1)*(.95+.37*b+.16*Math.cos(t*8+a*3));
          z=1.52+.45*s+.16*Math.cos(t*7+c*TAU);
          y=.07+.28*(1+.48*b)*Math.sin(PI*u);
          w=(.015+.032*d)*Math.sin(PI*u)*ease((t-.16)/.31);
        }else{
          // Early particles ride the foam; other droplets really detach, land and disappear.
          let born=(i%7)*.093+.07*b;
          if(i>=55&&cfg.hit){born=cfg.impact+.14*b;}
          const u=t-born, life=.31+.35*c;
          if(u<0||u>life){drop(i,0,-4,0,0,0);continue;}
          const q=u/life, speed=cfg.radial?9.29:10.82;
          const src=i>=55&&cfg.hit?cfg.hitZ:Math.min(cfg.radial?6.35:10.10,(cfg.radial?1.15:1.55)+speed*born);
          const h=(.27+.98*a)*(1+q*.18);
          y=Math.max(.04,.10+.18*d+h*Math.sin(PI*q));dy=PI*h*Math.cos(PI*q);
          if(radial){const r=src+q*(.40+.88*b),az=TAU*a+.13*q*(d-.5);x=Math.sin(az)*r;z=Math.cos(az)*r;}
          else {x=s*(1.11+q*(.39+.39*d));z=src+(1.12+1.10*d)*q-.40*Math.abs(s)+(i>=55?.08:.0);}
          w=(.024+.056*b)*Math.sin(PI*q)**.67;
        }
        const v=place(cfg,x,y,z);
        drop(i,v.x,v.y,v.z,w,w*(1.1+Math.abs(dy)*.196),d>.83?0xeafff8:null,-.28*s+dy*.18);
      }
      droplets.instanceMatrix.needsUpdate=true;
      if(droplets.instanceColor)droplets.instanceColor.needsUpdate=true;
    }
    const tangent=v3(),a0=v3(),delta=v3(),n=v3(),b=v3();
    function tube(name,count,radius,layers){
      const sides=6,geo=grid(count,sides+1);
      const meshes=layers.map(([c,render])=>add(geo,color(c,{side:T.DoubleSide,blending:render<8?T.NormalBlending:T.AdditiveBlending}),name,render));
      return {geo,count,radius,sides,meshes};
    }
    function paintTube(o,pts,alpha,w=1){
      for(let k=0;k<o.meshes.length;k++){
        const m=o.meshes[k];m.visible=alpha>.01;
        m.scale.setScalar(1);
        m.material.opacity=alpha*(k===0?.84:1);
      }
      if(alpha<=.01)return;
      const a=o.geo.attributes.position,{count,sides}=o;
      for(let j=0,k=0;j<count;j++){
        const q=pts[j];
        tangent.subVectors(pts[Math.min(count-1,j+1)],pts[Math.max(0,j-1)]).normalize();
        n.crossVectors(tangent,Math.abs(tangent.y)>.92?a0.set(1,0,0):Y).normalize();
        b.crossVectors(tangent,n).normalize();
        const u=j/(count-1),r=o.radius*w*(.27+.73*Math.sin(Math.PI*u)**.61);
        for(let i=0;i<=sides;i++,k++){
          const theta=i*TAU/sides;
          delta.copy(n).multiplyScalar(r*Math.cos(theta)).addScaledVector(b,r*Math.sin(theta)).add(q);
          a.setXYZ(k,delta.x,delta.y,delta.z);
        }
      }
      a.needsUpdate=true;
    }
    const boltSize=[13,8,7,9], segments=boltSize.map((count,i)=>{
      const geo=tube('forked-current-'+i,count,i===0?.097:.056,[[0x3968b7,7]]);
      const aura=tube('thin-electric-halo-'+i,count,i===0?.228:.112,[[0x247fcb,8]]);
      const light=tube('bright-core-'+i,count,i===0?.059:.034,[[i===0?0xcaffff:0x9df4ff,10]]);
      return {geo,light,aura,ps:Array.from({length:count},()=>v3())};
    });
    const staticPts=[
      [[-.57,2.86,-.56],[.34,2.26,.09],[.96,1.76,.71],[1.21,1.28,1.27],[1.65,.62,1.83],[2.31,.057,2.37]],
      [[.35,2.23,.16],[.70,2.49,-.84],[1.05,1.37,-1.66],[2.27,.054,-1.61]],
      [[1.06,1.57,.91],[.44,1.11,1.63],[.21,.60,2.73],[-.76,.049,3.31]],
      [[1.45,.76,1.49],[1.92,.55,1.31],[2.31,.25,.57],[3.03,.049,.67]]
    ];
    const groundCharge=ripple('current-in-grass',0,8);
    const impactLight=new T.PointLight(0x73dfff,0,4.7,2.0);root.add(impactLight);
    const sparkG=new T.SphereGeometry(1,7,4);
    const sparks=Array.from({length:9},(_,i)=>add(sparkG,color(i%3===1?0xd7fbff:0x93dbfe,{blending:T.AdditiveBlending}),'small-blue-spark',9));
    function arcs(hit,m,flash,weak){
      const t=1-flash/(weak?.59:.26),a=flash>0?1-ease((t-.30)/.50):0;
      const ux=Math.sin(m.yaw),uz=Math.cos(m.yaw),dx=hit.x-m.pos.x,dz=hit.z-m.pos.z;
      const side=dx*uz-dz*ux<-.04?-1:1,sy=m.y||0;
      const threat={x:m.pos.x,z:m.pos.z,c:uz,s:ux};
      for(let i=0;i<segments.length;i++){
        const {geo,light,aura,ps}=segments[i],hint=staticPts[i],s=Math.floor(Math.max(t,0)*11),fade=(!weak&&i>0)||i>0&&t>.69?0:a*(i===0?.98:.82);
        if(fade>.01){
          for(let j=0;j<ps.length;j++){
            const d=j*(hint.length-1)/(ps.length-1),idx=Math.min(hint.length-2,Math.floor(d)),u=d-idx,
              p=hint[idx],q=hint[idx+1],f=Math.sin(j*4.18+s*2.28+i*2.6);
            let x=side*(mix(p[0],q[0],u)+f*.13),y=mix(p[1],q[1],u)+Math.sin(j*5.1-s*2.1)*.10,z=mix(p[2],q[2],u)+Math.cos(j*6.1+s)*.116;
            if(!weak){
              x=(dx*uz-dz*ux)+(x-side*1.13)*.43;y=clamp((y-1.15)*.5)*.80+.83;z=(dx*ux+dz*uz)+(.43*(z-1));
            }
            place(threat,x,Math.max(.054,y+sy),z,ps[j]);
          }
        }
        paintTube(aura,ps,fade*.095,1);paintTube(geo,ps,fade,1+.13*Math.sin(t*67));paintTube(light,ps,fade,1);
      }
      for(let i=0;i<sparks.length;i++){
        const p=sparks[i],u=clamp(t),q=weak&&flash>0?(1-u)*(1-u):0;
        p.visible=q>.035;
        if(!p.visible)continue;
        const a=i*2.40,r=(.64+u*1.15)*(.49+hash(i+22));
        place(threat,side*.96+Math.cos(a)*r,.81+.48*Math.sin(a)+u*(hash(i+12)-.13)*1.38,1.16+Math.sin(a)*r*.79,p.position);
        p.scale.set(.058*q,.15*q,.057*q);p.rotation.z=-a+u*1.65;
        p.material.opacity=q;
      }
      floor(groundCharge,threat,side*1.75,1.42,1.25+.99*t,.95+.74*t,t,a*.83*(weak?1:.2));
      return a;
    }
    // Small, real folded leaves, spun in the wind's direction after each cast.
    function leaflet(){
      const geo=grid(11,3),p=geo.attributes.position,col=[];
      for(let j=0,k=0;j<11;j++){
        const y=j/10,s=Math.sin(y*PI)**.8;
        for(let i=0;i<3;i++,k++){
          p.setXYZ(k,(i-1)*.26*s*(.89+.11*y)+Math.sin(y*2.5)*.07,y-.44,s*(i===1?.10:.024));
          col.push(i===1?.88:.42+.23*y,i===1?.96:.66+.23*y,i===1?.25:.12+.13*y);
        }
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo;
    }
    const ld=leaflet(),leafMat=new T.MeshPhongMaterial({color:0xc4f365,side:T.DoubleSide,shininess:15,vertexColors:true,emissive:0x032c04});
    const blades=Array.from({length:14},()=>add(ld,leafMat,'wind-carried-leaf',7));
    const gust=tube('wind-sweep',19,.098,[[0xbde891,8]]),pts=Array.from({length:19},()=>v3());
    function windFX(m,h){
      const swing=h.slash>0,u=swing?1-h.slash/.30:1-h.leaf/.53, t=clamp(u),show=swing||h.leaf>0;
      const stem=swing?h.slashAt:h.fxAt, yaw=swing?h.slashYaw+1.24:m.yaw;
      const cfg={x:stem.x,z:stem.z,c:Math.cos(yaw),s:Math.sin(yaw)};
      const A=(swing?.81:.94)*(1-ease((t-.33)/.57)),r0=(swing?.71:.65)+t*(swing?.62:1.02);
      if(show){
        for(let j=0;j<pts.length;j++){
          const a=(j/(pts.length-1)-.55)*2.60+t*.78;
          place(cfg,Math.sin(a)*r0,stem.y+.13+Math.cos(a)*.24+Math.sin(a*2)*.20,Math.cos(a)*r0,pts[j]);
        }
      }
      paintTube(gust,pts,show?A:0,1+t*.42);
      for(let i=0;i<blades.length;i++){
        const o=blades[i],q=i/blades.length,a=q*4.4+t*2.2+hash(i+14)*.40;
        const r=.29+q*.44+t*(.83+hash(i+16)*.92),f=1-ease((t-.59)/.41);
        o.visible=show&&f>.02;
        if(!o.visible)continue;
        const size=(.14+.34*hash(i+33))*f*(swing?.71:1);
        place(cfg,Math.sin(a)*r,stem.y+.21+Math.sin(q*17)*.30+Math.sin(t*PI)*.51,.12+Math.cos(a)*r,o.position);
        o.rotation.set(q*TAU+t*3.1,a+t*3.9,.45+a);o.scale.setScalar(size);
      }
    }
    function time(h,m,front){
      const wind=h.phase.startsWith('wind-'),water=h.phase==='water';
      const a=arcs(h.fxAt,m,h.flash,!!h.lastHit?.weak);
      updateWater({age:h.age,yaw:h.yaw,x:h.origin.x,z:h.origin.z,c:Math.cos(h.yaw),s:Math.sin(h.yaw),wind,water,
        radial:h.method==='ring',front,size:h.waterSize||1,impact:h.impact,hit:h.resolved,hitZ:h.hitZ});
      windFX(m,h);
      impactLight.visible=a>0||water||h.leaf>0;
      if(a>0){
        impactLight.position.copy(h.fxAt).setY(1.32);
        impactLight.color.set(0x6dd7f6);impactLight.intensity=1.68*a;
      }else if(h.leaf>0){
        impactLight.position.copy(h.fxAt);
        impactLight.color.set(0x9be689);impactLight.intensity=h.leaf*.98;
      }else if(water){
        const cfg={x:h.origin.x,z:h.origin.z,c:Math.cos(h.yaw),s:Math.sin(h.yaw)};
        place(cfg,0,.64,h.method==='ring'?1.3:Math.max(0,front-1.30),impactLight.position);
        impactLight.color.set(0x2ec8f4);impactLight.intensity=.63*(1-ease((h.age-.45)/.55));
      }
    }
    return {line:line.mesh,ring:ring.mesh,time,frequency:()=>droplets.visible?droplets.count:0};
  }
  g.HuntVolume={make};
})(window);

