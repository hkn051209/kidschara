/* Room-scale vivaria. Same resident instances, clock and meshes in both views. */
window.Aquarium=function({T,renderer,bounds,sheet,backdrop,lite}){
  const TAU=Math.PI*2, V=T.Vector3, rnd=(a,b)=>a+Math.random()*(b-a);
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),plane=new T.PlaneGeometry();
  const paints=new Map(),textures=new Map(),cache=new Map();
  const bytes=str=>Uint8Array.from(atob(str),s=>s.charCodeAt(0));
  function paint(color,opacity=1){
    const key=color+':'+opacity;
    if(!paints.has(key))paints.set(key,new T.MeshBasicMaterial({color,vertexColors:true,transparent:opacity<1,opacity,depthWrite:opacity===1,toneMapped:false,side:T.DoubleSide}));
    return paints.get(key)
  }
  function texture(key,src){
    if(!textures.has(key)){
      const tex=new T.Texture(src);tex.encoding=T.sRGBEncoding;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
      if(src.naturalWidth)tex.needsUpdate=true;
      else src.addEventListener('load',()=>tex.needsUpdate=true,{once:true});
      textures.set(key,tex)
    }
    return textures.get(key)
  }
  function mesh(p,g,m,x=0,y=0,z=0,w=1,h=1,d=1){
    if(g===plane&&!g.attributes.color)g.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(12).fill(1),3));const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.userData.sh=1;o.userData.noLine=true;p.add(o);return o
  }
  // Bake soft skylight into small objects, without more lights or shadow maps.
  for(const g of [ball,box]){
    const n=g.attributes.normal,c=[];
    for(let i=0;i<n.count;i++){
      const l=.76+.4*n.getY(i)-.17*n.getX(i)+.07*n.getZ(i);
      c.push(l,l*.99,l*.96+.05)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  }
  function group(p,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);p.add(o);return o}
  function makeBody(id){
    const [rim,vs,ts]=AquaticShapes[id],points=bytes(vs),tris=new Uint16Array(bytes(ts).buffer);
    const [x,y,w,h]=bounds[id],n=points.length/3,pos=[],uv=[],index=[],colors=[];
    const tex=texture(id/10|0,sheet(id/10|0)),image=tex.image;
    const dir=id===30||id===36?-1:1;
    for(let j=0;j<2;j++)for(let i=j?rim:0;i<n;i++){
      const u=points[i*3]/255,v=points[i*3+1]/255,r=points[i*3+2]/255;
      pos.push((u-.5)*dir,(.5-v)*h/w,(j?-1:1)*r);
      uv.push(x+u*w,y+v*h);
      const l=.86+.12*(1-v)+r*.42;colors.push(l,l,l)
    }
    const other=i=>i<rim?i:i+n-rim;
    for(let j=0;j<tris.length;j+=3){
      const a=tris[j],b=tris[j+1],c=tris[j+2];index.push(a,b,c,other(c),other(b),other(a))
    }
    const geo=new T.BufferGeometry();geo.setIndex(index);
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const attr=new T.Float32BufferAttribute(uv,2);geo.setAttribute('uv',attr);
    function map(){for(let i=0;i<uv.length;i+=2)attr.setXY(i/2,uv[i]/image.width,1-uv[i+1]/image.height);attr.needsUpdate=true}
    if(image.naturalWidth)map();else image.addEventListener('load',map,{once:true});
    const material=new T.MeshBasicMaterial({map:tex,alphaTest:.15,toneMapped:false,vertexColors:true,side:T.DoubleSide});
    return {geo,material,base:Float32Array.from(pos)}
  }
  const speeds=[.53,.67,.49,.33,.41,.29,.35,.62,.4,.56,.39,.77,.19,.23,.28,.46,.54,.59,.25,.32,
    .19,.14,.17,.39,.27,.58,.21,.68,.49,.09,.41,.29,.37,.28,.12,.22,.85,.36,.43,.48];
  const flying=new Set([27,30,32,36,38,39]),leapers=new Set([24,25,34]);
  function resident(tank,id,slot){
    if(!cache.has(id))cache.set(id,makeBody(id));
    const {geo,material,base}=cache.get(id),g=group(tank.inside),body=mesh(g,geo.clone(),material);
    body.geometry.setAttribute("uv",geo.attributes.uv); // Share async atlas coordinates with the prototype.
    const fish=id<20,fly=flying.has(id);
    const size=([5,7,15,16,18,19,32,38,39].includes(id)?.91:[0,11,20,22,26,27].includes(id)?.59:.755)*(tank.ids.length===1?1.13:1);
    g.scale.setScalar(size);
    const phase=rnd(0,TAU),p=g.position,speed=speeds[id],v=new V(),to=new V(),fins=[];
    const lane=slot-(tank.ids.length-1)/2;
    p.set(lane*.92,rnd(-.16,.19),rnd(-.24,.24));
    // Fin roots sit on the curved sides. Both paired fins pivot at the shoulder.
    if(fish&&![12,14,15,16].includes(id)){
      const u=[.34,.37,.34,.39,.44,.43,.33,.23,.39,.31,.34,.32,0,.36,0,0,0,.35,.35,.34][id];
      let depth=0;
      for(let i=0;i<base.length;i+=3)if(Math.abs(base[i]-u+.5)<.045&&Math.abs(base[i+1]+.046)<.065)depth=Math.max(depth,base[i+2]);
      for(const side of [-1,1]){
        const pivot=group(g,u-.5,-.045,side*depth*.93);
        const col=['#fff2a0','#acf2ff','#ffb7ba','#ffc15d','#f3e1ff','#ecc66c','#b6f4ff','#dab8f7','#fffde1','#ffcb60','#c0ecff','#9bcaff','#fff','#fff','#fff','#fff','#fff','#f9baff','#9386fc','#fff1ac'][id];
        mesh(pivot,ball,paint(col,.72),.066,0,0,.094,.049,.018);
        if(!lite())for(let j=-1;j<=1;j++)mesh(pivot,ball,paint('#fffbe2',.67),.071,j*.014,side*.014,.057,.003,.003).rotation.z=j*.21;
        fins.push({pivot,side})
      }
    }
    let wait=0,time=0,heading=Math.random()<.5?0:Math.PI,travel=0,next=0,feedWas=false,hop=0;
    function choose(food){
      const x=rnd(-1.08,1.08);
      to.set(food?lane*.74:Math.abs(x-p.x)<.38?(p.x>0?-1:1):x,
        food?.44:fish?rnd(-.39,.48):fly?rnd(-.25,.52):-.75+size*bounds[id][3]/bounds[id][2]*.46,
        rnd(-.32,.32));
      next=rnd(3.1,6.4);wait=0;
    }
    choose(false);if(!fish&&!fly)p.y=to.y;
    const delta=new V();
    function step(dt,t,food,animate){
      next-=dt;wait-=dt;
      if(food!==feedWas){feedWas=food;choose(food)}
      if(wait<=0&&(next<0||p.distanceTo(to)<.065)){
        choose(food);wait=food?.15:rnd(.36,id===34?4:1.51)
      }
      delta.subVectors(to,p);
      const active=wait<=0;
      const sp=speed*(food?1.65:1)*(.92+.18*Math.sin(t*1.6+phase));
      delta.setLength(active?Math.min(delta.length()*1.7,sp):0);
      for(const q of tank.actors){
        if(q.g===g)continue;
        const diff=tank.tmp.subVectors(p,q.g.position);diff.z*=.56;const d=diff.length();
        if(d<.73&&d>.001)delta.addScaledVector(diff,(.73-d)*1.8/d)
      }
      if(!fish&&!fly)delta.y=0;
      v.lerp(delta,1-Math.exp(-dt*(fish?3:5)));
      p.addScaledVector(v,dt);p.x=T.MathUtils.clamp(p.x,-1.14,1.14);p.z=T.MathUtils.clamp(p.z,-.31,.31);
      p.y=T.MathUtils.clamp(p.y,-.71,.51);
      const moving=Math.min(1,v.length()/speed);
      time+=dt*(2+moving*(4+speed*5));travel+=dt*sp*4;
      if(Math.abs(v.x)+Math.abs(v.z)>.027){
        // Keep a readable profile during depth travel. Turn through edge-on briefly.
        const side=v.x>.016?-1:v.x<-.016?1:Math.cos(heading)<0?-1:1;
        const aim=Math.atan2(v.z*.73,side*Math.max(Math.abs(v.x),Math.abs(v.z)*1.15)),a=aim-heading;
        heading+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*(4+6*Math.abs(Math.sin(heading)))))
      }
      g.rotation.y=heading;
      body.rotation.z=fish?-.32*v.y+.045*Math.sin(time):.04*Math.sin(time*1.54);
      if(leapers.has(id))hop=Math.max(0,Math.sin(travel*3))*moving*(id===34?.08:.28);
      body.position.y=fish||fly?.045*Math.sin(t*(id===12?2.4:1.5)+phase):hop;
      if(!animate)return;
      const a=body.geometry.attributes.position,buf=a.array;
      const amp=.12+moving*.41, wave=Math.sin(time);
      for(let i=0;i<base.length;i+=3){
        const x=base[i],y=base[i+1],z=base[i+2];
        if(fish&&id!==12&&id!==15){
          const f=Math.max(0,x+.03),bend=amp*Math.sin(time-3*f)*(f/.53);
          buf[i]=x-f*(1-Math.cos(bend));buf[i+2]=z+f*Math.sin(bend);
          if(id===7||id===16)buf[i+1]=y+.065*f*Math.sin(time-7*x)
        }else if(fly||id===15){
          const f=id===15?Math.abs(x):id===32||id===38?Math.abs(x):Math.max(0,y+.05);
          const ang=(id===15?.28:.72)*Math.sin(time*(id===36?3:1.8));
          buf[i+2]=z+f*Math.sin(ang);buf[i+1]=y-f*(1-Math.cos(ang))
        }else if(id===12){buf[i]=x*(1+.088*wave);buf[i+1]=y*(1-.08*wave)}
        else if([23,28,31,37].includes(id)){buf[i+2]=z+Math.max(0,x)*.24*wave}
        else buf[i+1]=y+.01*Math.sin(time+x*7)+moving*Math.max(0,-y)*.14*Math.sin(time*2+6*x)
      }
      a.needsUpdate=true;
      for(const {pivot,side} of fins){
        pivot.position.y=body.position.y-.045;
        pivot.rotation.y=-side*(.67+.45*Math.cos(time*1.43));
        pivot.rotation.z=-.36+.27*Math.sin(time*1.43)
      }
    }
    return {g,step,release(){g.removeFromParent();body.geometry.dispose()}}
  }
  const registry=new Map();
  const portrait=new T.Scene(),lens=new T.OrthographicCamera(-2,2,1,-1,.1,20);
  portrait.background=new T.Color('#163639');
  const light=new T.HemisphereLight('#fff6db','#edd2a4',1.4);portrait.add(light);
  const sun=new T.DirectionalLight(0xfff0da,1);sun.position.set(3,6,4);portrait.add(sun);
  function build(d){
    if(registry.has(d.key))return registry.get(d.key);
    const fish=d.fish,root=new T.Group();root.userData.furn=d.key;
    const inside=group(root,0,1.035,0);inside.scale.setScalar(.47);
    const brown=paint('#875134'),oak=paint('#c4824d'),gold=paint('#ffdc8f'),deep=paint(fish?'#185861':'#465d3e');
    mesh(root,box,brown,0,.46,0,1.76,.125,.89);
    mesh(root,box,oak,0,.498,0,1.79,.078,.91);
    for(const x of [-.724,.724])for(const z of [-.31,.31])mesh(root,box,oak,x,.215,z,.132,.43,.14);
    mesh(root,box,brown,0,.16,0,1.55,.076,.72);
    mesh(root,ball,paint('#4d3023',.19),0,.013,0,1.06,.009,.57);
    const mat=new T.MeshBasicMaterial({map:texture(fish?'water':'land',backdrop(fish)),toneMapped:false});
    mesh(inside,plane,mat,0,0,-.86,3.56,2.09);
    mesh(inside,box,paint(fish?'#e9cb91':'#88a452'),0,-.896,0,3.55,.19,1.68);
    for(const x of [-1.8,1.8]){
      mesh(inside,box,paint(fish?'#97efed':'#def6bb',.21),x,0,0,.019,2.02,1.7);
      for(const z of [-.859,.859])mesh(inside,box,deep,x,0,z,.055,2.12,.055)
    }
    for(const y of [-1.015,1.015]){
      mesh(inside,box,deep,0,y,0,3.72,.109,1.8);
      mesh(inside,box,gold,0,y+.018,.906,3.69,.021,.017)
    }
    const glass=mesh(inside,plane,paint(fish?'#b1fafa':'#fffdd4',.055),0,0,.85,3.55,1.94);glass.renderOrder=5;
    for(const x of [-1.74,1.74])mesh(inside,plane,paint('#fff',.58),x,0,.86,.013,1.92).renderOrder=6;
    const leaves=[],bubbles=[],crumbs=[];
    for(let i=0;i<12;i++){
      const x=(i%2?1:-1)*rnd(1.14,1.65),z=rnd(-.72,.52);
      const leaf=group(inside,x,-.81,z);
      const h=rnd(.29,fish?1.02:.75);
      mesh(leaf,ball,paint(['#418953','#74b752','#aacd60','#377f5c'][i%4]),0,h/2,0,.075,h/2,.035);
      leaves.push({leaf,bend:rnd(-.64,.64)})
    }
    for(let j=0;j<12;j++){
      const r=rnd(.055,.12);
      mesh(inside,ball,paint(['#ad8062','#e7c998','#fff4cc','#7fb2a0'][j%4]),rnd(-1.59,1.59),-.78,rnd(.43,.72),r*1.5,r*.74,r)
    }
    let water;
    if(fish){
      water=mesh(inside,new T.PlaneGeometry(3.56,1.7,18,5),paint('#c3ffff',.42),0,.859,0);water.geometry.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(water.geometry.attributes.position.count*3).fill(1),3));water.rotation.x=-Math.PI/2;
      for(let i=0;i<(lite()?6:10);i++){
        const b=group(inside),r=rnd(.025,.066);
        mesh(b,ball,paint('#dcffff',.38),0,0,0,r,r,r);
        mesh(b,ball,paint('#fff'),-r*.28,r*.43,r*.73,r*.29,r*.25,r*.19);
        bubbles.push(b)
      }
      for(let i=0;i<5;i++)crumbs.push(mesh(inside,ball,paint('#b86028'),0,0,0,.036,.036,.036))
    }else{
      const log=mesh(inside,ball,brown,1.35,-.66,-.36,.5,.16,.17);log.rotation.z=.43;
      for(let j=0;j<3;j++){
        const f=group(inside,j===0?-1.39:1.24+j*.115,-.49+.135*j,.36);
        for(let i=0;i<5;i++)mesh(f,ball,paint(j===1?'#ffc2b4':'#fff7d8'),.086*Math.cos(i*TAU/5),.086*Math.sin(i*TAU/5),0,.071,.071,.037);
        mesh(f,ball,gold,0,0,.047,.065,.065,.042)
      }
    }
    const tank={id:d.key,root,inside,r:.92,fish,ids:[],actors:[],tmp:new V(),t:rnd(0,20),delay:0,food:0,
      set(ids){
        if(ids.join()===tank.ids.join())return;
        tank.actors.forEach(o=>o.release());tank.ids=ids.slice();tank.actors=ids.map((id,i)=>resident(tank,id,i))
      },
      update(dt,large){
        tank.t+=dt;tank.food=Math.max(0,tank.food-dt);const t=tank.t;
        tank.delay-=dt;const animate=large||tank.delay<=0;
        tank.actors.forEach(o=>o.step(dt,t,tank.food>0,animate));
        if(!animate)return;
        tank.delay=lite()?.083:.041;
        leaves.forEach(({leaf,bend},i)=>leaf.rotation.z=bend+(fish?.155:.063)*Math.sin(t*1.55+i));
        bubbles.forEach((b,i)=>b.position.set((i%2?1:-1)*(1.23+.16*Math.cos(i+t*2)),(t*(.32+.017*i)+i*.31)%1.67-.82,Math.sin(i*38)*.53));
        crumbs.forEach((b,i)=>{b.visible=tank.food>0;b.position.set(.11*(i-2),.8-.27*(3-tank.food)+i*.03,.07*Math.sin(t+i))});
        if(water){const p=water.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.027*Math.cos(p.getX(i)*5+t*2)+.015*Math.sin(p.getY(i)*6+t));p.needsUpdate=true}
      }};
    tank.set(d.ids);registry.set(d.key,tank);tank.update(0,true);return tank
  }
  function view(tank,cv,yaw,tilt,zoom){
    const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
    const rw=renderer.domElement.width,rh=renderer.domElement.height;
    // Reuse the game's WebGL context. Only the glass enclosure enters this scene.
    const ratio=w/h,scale=Math.max(1.125,2.035/ratio)/zoom;
    lens.top=scale;lens.bottom=-scale;lens.left=-scale*ratio;lens.right=scale*ratio;lens.updateProjectionMatrix();
    lens.position.set(Math.sin(yaw)*7,tilt*7,Math.cos(yaw)*7);lens.lookAt(0,0,0);
    const o=tank.inside;portrait.add(o);o.position.set(0,0,0);o.scale.setScalar(1);
    try{
      renderer.render(portrait,lens);
      const k=lite()?1:Math.min(1.5,devicePixelRatio||1);
      if(cv.width!==Math.round(w*k)||cv.height!==Math.round(h*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
      cv.getContext('2d').drawImage(renderer.domElement,0,0,rw,rh,0,0,cv.width,cv.height)
    }finally{tank.root.add(o);o.position.set(0,1.035,0);o.scale.setScalar(.47);o.updateMatrixWorld(true)}
  }
  function tick(dt,focus){
    for(const [key,t] of registry)if(t.root.parent||key===focus)t.update(dt,key===focus)
  }
  function clear(){
    for(const t of registry.values()){
      t.actors.forEach(a=>a.release());
      t.inside.traverse(o=>{
        if(o.geometry&&![plane,box,ball].includes(o.geometry))o.geometry.dispose();
        if(o.material?.map)o.material.dispose()
      });
      t.root.removeFromParent()
    }
    registry.clear()
  }
  return {build,tick,view,clear}
};
