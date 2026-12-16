/* Night-time accessories; the mattress, sleep anchor, saved data and wake-up
   remain owned by Home / Care. This group lives in the scene, not on a floor. */
(function(g){
  function build(T,C,home){
    const group=new T.Group(),bed=home.bedPos;
    group.name='TuckedIn';group.position.set(bed.x,0,bed.z);group.visible=false;
    const cloth=(c)=>new T.MeshStandardMaterial({color:c,roughness:.95,metalness:0});
    function mesh(parent,geo,mat,x=0,y=0,z=0){
      const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
    }
    const globe=new T.SphereGeometry(1,20,14);
    function oval(parent,mat,x,y,z,a,b,c){
      const o=mesh(parent,globe,mat,x,y,z);o.scale.set(a,b,c);return o;
    }
    const cream=cloth('#fff2cb'),milk=cloth('#fff9ec'),wood=cloth('#ba7c46'),dark=cloth('#794832'),yellow=cloth('#ffca57');
    const accent=cloth('#79bdba'),binding=cloth('#4c928b');
    const lightTone=new T.Color(C.color||'#ffb2c0').lerp(new T.Color('#fff3ce'),.66);
    const ribbon=cloth(lightTone);
    const styleColors={round:['#2f9ba4','#23707c'],leaf:['#7ca64f','#517943'],canopy:['#cf6f99','#994978'],cloud:['#5295cf','#3d6dae']};
    // One small woven swatch per style; generated only on first use.
    const patterns={};
    function pattern(style){
      if(patterns[style])return patterns[style];
      const [base,line]=styleColors[style];
      const c=document.createElement('canvas');c.width=384;c.height=512;
      const p=c.getContext('2d');
      p.fillStyle=base;p.fillRect(0,0,c.width,c.height);
      function seam(x){
        p.fillStyle=line;p.fillRect(x-3,0,6,512);
        p.fillStyle='#fff2d0';for(let j=0;j<512;j+=19)p.fillRect(x-1.4,j,2.8,10);
      }
      p.strokeStyle='#ffffff32';p.lineWidth=4;
      for(let j=-448;j<960;j+=108)for(const side of [-1,1]){
        p.beginPath();p.moveTo(0,j);p.lineTo(384,j+384*side);p.stroke();
      }
      for(let i=0;i<4;i++)for(let j=0;j<5;j++){
        const x=59+i*85,y=28+j*112+((i%2)?52:0);
        if((i+j)%3===0){p.fillStyle='#fff9da';p.beginPath();p.arc(x,y,6,0,Math.PI*2);p.fill();continue;}
        p.save();p.translate(x,y);p.rotate(.3*Math.sin(i+j*3));p.beginPath();
        for(let n=0;n<10;n++){
          const a=n*Math.PI/5,r=n%2?10:22;
          p.lineTo(r*Math.sin(a),-r*Math.cos(a));
        }
        p.closePath();p.lineJoin='round';p.lineWidth=5;p.strokeStyle=line;p.stroke();
        p.fillStyle=(i+j)%3===1?'#ffca51':'#fff0ac';p.fill();p.restore();
      }
      seam(26);seam(358);
      const tex=new T.CanvasTexture(c);tex.anisotropy=2;
      if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;else tex.encoding=T.sRGBEncoding;
      patterns[style]=tex;return tex;
    }
    const clothTop=new T.MeshStandardMaterial({map:pattern('round'),color:'#c0cbd8',roughness:.94,side:T.DoubleSide});
    // A curved open edge toward the face, with a folded cloud-coloured welt.
    // The foot end spreads onto the mattress; the two sides fall around the body.
    function shape(u,v){
      const side=v*v,opening=.075-.168*side-.055*v+.042*Math.sin(5*v);
      const x=opening*(1-u)+(.92-.49*side)*u;
      const z=v*(.735-.095*u*u+.055*Math.sin(Math.PI*u));
      const y=.045+Math.pow(Math.max(0,1-side),.68)*Math.cos(Math.PI*.5*Math.pow(u,1.45))*
        (.90+.026*Math.sin(8*u)+.018*Math.sin(13*v+4*u));
      return new T.Vector3(x,y,z);
    }
    function quilt(){
      const out=new T.Group();out.name='NightQuilt';
      const pos=[],uv=[],ix=[],M=26,N=28;
      for(let j=0;j<=N;j++)for(let i=0;i<=M;i++){
        const u=i/M,v=j/N,a=j*(M+1)+i;
        pos.push(...shape(u,2*v-1).toArray());uv.push(u,v);
        if(i<M&&j<N)ix.push(a,a+M+1,a+1,a+1,a+M+1,a+M+2);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(ix);geo.computeVertexNormals();mesh(out,geo,clothTop);
      function piping(fn,w,mat){
        const curve=new T.CatmullRomCurve3(Array.from({length:23},(_,i)=>fn(i/22)));
        mesh(out,new T.TubeGeometry(curve,32,w,8,false),mat);
      }
      piping(v=>shape(0,2*v-1),.068,milk);
      piping(v=>shape(.043,2*v-1).add(new T.Vector3(0,.052,0)),.014,cream);
      piping(v=>shape(1,2*v-1),.036,binding);
      for(const side of [1,-1])piping(u=>shape(u,side),.035,binding);
      return out;
    }
    const mainQuilt=quilt();group.add(mainQuilt);
    // Cloud cushion and rounded ears rest over the existing slim bolster.
    const pillows=new T.Group();pillows.name='CloudPillow';group.add(pillows);
    oval(pillows,milk,-.52,.483,-.038,.342,.132,.451);
    for(const z of [-.31,.31]){
      oval(pillows,cream,-.585,.485,z,.204,.104,.167);
      oval(pillows,ribbon,-.71,.565,z,.096,.034,.08);
    }
    // Small five-point night lamp on a springy wooden stand, beside the pillow.
    const post=new T.Group();post.name='StarLight';group.add(post);post.position.set(-.98,0,-.64);
    mesh(post,new T.CylinderGeometry(.155,.21,.15,16),wood,0,.075);
    mesh(post,new T.CylinderGeometry(.027,.037,1.25,10),wood,0,.73);
    oval(post,yellow,0,1.22,0,.066,.069,.066);
    const starPath=new T.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=i%2?.138:.235;
      starPath[i?'lineTo':'moveTo'](-Math.sin(a)*r,Math.cos(a)*r);
    }
    starPath.closePath();
    const starMat=new T.MeshStandardMaterial({color:'#ffdf68',emissive:'#ffb74f',emissiveIntensity:.85,roughness:.6});
    const star=mesh(post,new T.ExtrudeGeometry(starPath,{depth:.078,bevelThickness:.025,bevelSize:.024,bevelSegments:3}),starMat,0,1.405,0);
    star.rotation.y=.19;
    const aura=g.Look?.glow?.(T,'#ffc34a',1.36,.45);
    if(aura){post.add(aura);aura.position.set(0,1.4,.14);}
    // No extra dynamic light/shader pass. Painted pool and little pigmented seams.
    const halo=g.Look?.glowTex?.(T);
    if(halo){
      const pool=mesh(post,new T.PlaneGeometry(1.66,1.66),new T.MeshBasicMaterial({map:halo,color:'#ffbd64',transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending}),0,.021);
      pool.rotation.x=-Math.PI/2;
    }
    const little=new T.Group();little.name='BuddyBasket';group.add(little);
    mesh(little,new T.CylinderGeometry(.515,.565,.186,32),wood,0,.1);
    function ring(radius,y,tube,mat){
      mesh(little,new T.TorusGeometry(radius,tube,8,36),mat,0,y).rotation.x=Math.PI/2;
    }
    ring(.548,.052,.022,dark);ring(.531,.133,.018,cream);
    ring(.465,.209,.097,accent);ring(.548,.226,.021,cream);
    oval(little,cream,0,.196,0,.473,.091,.47);
    oval(little,milk,-.084,.251,.235,.327,.086,.227);
    const smallQuilt=mainQuilt.clone();smallQuilt.name='BuddyQuilt';little.add(smallQuilt);
    smallQuilt.rotation.y=Math.PI/2-.30;smallQuilt.position.set(.005,.265,.116);
    let lastPose=null;
    let styleKey=null,lastBuddy=null,restScale,restRot,restYaw,activeZone;
    function resetPal(){
      if(!lastBuddy)return;
      lastBuddy.root.scale.copy(restScale);lastBuddy.body.rotation.copy(restRot);
      lastBuddy.root.rotation.y=restYaw;lastBuddy.root.position.y=0;
      lastBuddy=null;
    }
    function locate(furnObjs){
      let best=-Infinity;
      for(const [x,z] of [[1.55,.95],[1.78,.36],[1.77,-.31],[1.06,1.44],[.52,1.78],[.04,1.9]]){
        let gap=Infinity;
        for(const f of Object.values(furnObjs||{})){
          const p=f?.root?.position;if(!p||f.root.visible===false)continue;
          gap=Math.min(gap,Math.hypot(bed.x+x-p.x,bed.z+z-p.z)-(.61+(f.r||.42)));
        }
        if(gap>best){best=gap;little.position.set(x,0,z);}
        if(gap>=0)break;
      }
    }
    function show({sleeping,zone,me,buddy,t=0,style='round',furnObjs}){
      group.visible=!!sleeping&&zone!=='yard'&&zone!=='cellar';
      if(!group.visible){resetPal();activeZone=null;return;}
      style=Object.hasOwn(styleColors,style)?style:'round';
      if(style!==styleKey){
        styleKey=style;clothTop.map=pattern(style);
        accent.color.set(styleColors[style][0]);binding.color.set(styleColors[style][1]);
        post.position.set(style==='canopy'?-1.09:-.98,0,style==='canopy'?-.21:-.64);
      }
      const size=me.root.scale.x||1;
      const u=Math.min(1,Math.max(0,((me.lie??1)-.35)/.6)),settled=u*u*(3-2*u);
      const breathe=Math.sin((me.t??t)*1.3);
      // Keep the game's original sleep pivot while moving the covers up to the chin.
      // Critter recomputes motion at each update; keep the anchor unchanged.
      // Bring the cheek onto the bolster, not the centre of the mattress.
      if(me.motion&&lastPose!==me.t){
        me.motion.position.x-=settled*(.14+.17*size)/Math.max(.4,size);
        me.motion.rotation.x-=.264*settled;
        lastPose=me.t;
      }
      mainQuilt.visible=settled>.015;
      const grown=Math.max(0,(size-.62)/.38);
      mainQuilt.position.set((1-settled)*.54+.058*grown,bed.y+.03,0);
      mainQuilt.scale.set(.36+.64*settled,(.17+.83*settled)*(.037+size*.807+.044*grown+.015*breathe),.64+.36*settled);
      star.rotation.z=.12+.059*Math.sin(t*1.36);
      starMat.emissiveIntensity=.82+.115*Math.sin(t*1.58);
      if(aura)aura.material.opacity=.46+.058*Math.sin(t*1.58);
      little.visible=!!buddy;
      if(lastBuddy!==buddy)resetPal();
      if(buddy){
        if(activeZone!==zone||!lastBuddy)locate(furnObjs);
        if(!lastBuddy){
          lastBuddy=buddy;restScale=buddy.root.scale.clone();restRot=buddy.body.rotation.clone();restYaw=buddy.root.rotation.y;
        }
        const b=buddy.root,def=g.Otomo?.DEFS[buddy.kind];
        const k=Math.min(.82,.86/(def?.length||1.21),.545/(def?.h||.77));
        b.position.set(bed.x+little.position.x,.248,bed.z+little.position.z+.025);
        b.scale.set(k,k*(.92+.018*Math.sin(1.41*t)),k);
        b.rotation.y=-.3;buddy.body.rotation.set(.083,0,-.075);
        smallQuilt.scale.set(.63,.51+.007*Math.sin(1.41*t),.56);
      }
      activeZone=zone;
    }
    return {group,show};
  }
  g.HouseSleep={build};
})(window);
