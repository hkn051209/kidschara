/* 絵本の森。地形・当たり判定は元の3Dのまま。道は地図から作り、木と花は
   ワールド座標に根を張った立ち絵。絵の種類ごとにまとめて描く。 */
(function(g){
  'use strict';
  let textures;
  function pictures(T) {
    if (textures) return textures;
    const load = new T.TextureLoader();
    textures = Promise.all(['oak','bank','bough','path','moss','distance','vistas'].map(name =>
      new Promise((resolve, reject) => load.load('story/'+name+'.webp', tex => {
        // 端末で展開する大きさを制限。原っぱと森では同じテクスチャを共有する。
        const maxSide = {oak:1152,bank:768,bough:768,vistas:2048,distance:1280,path:768,moss:768}[name];
        const img=tex.image, ratio=Math.min(1,maxSide/Math.max(img.width,img.height));
        if(ratio<1) {
          const atlas=document.createElement('canvas');
          atlas.width=Math.round(img.width*ratio);atlas.height=Math.round(img.height*ratio);
          const ctx=atlas.getContext('2d');
          if(ctx) { ctx.drawImage(img,0,0,atlas.width,atlas.height); tex.image=atlas;tex.needsUpdate=true; }
        }
        // 色はシェーダーの中で表示色のまま合成する。
        if (name !== 'oak' && name !== 'bank' && name !== 'bough') {
          tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
          tex.anisotropy = 2;
        }
        resolve([name, tex]);
      }, undefined, reject)))).then(entries => Object.fromEntries(entries));
    return textures;
  }
  // 赤は土の道、緑は空から届く光の量、青は広場ごとの色味。
  // 一本道が広場の縁で切れないよう、それぞれの入口から広場の中心に向けて線をのばす。
  function trailMap(T, areas, paths, field) {
    const size = field ? 512 : 1024, span = field ? 80 : 180;
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.translate(size/2, size/2); ctx.scale(size/span,size/span);
    ctx.fillStyle='#002421'; ctx.fillRect(-span/2,-span/2,span,span);
    function pool(x,z,r,tint) {
      const grad=ctx.createRadialGradient(x,z,0,x,z,r);
      grad.addColorStop(0,'rgb(0,255,'+tint+')');
      grad.addColorStop(.58,'rgb(0,216,'+tint+')'); grad.addColorStop(1,'rgba(0,76,70,0)');
      ctx.fillStyle=grad;ctx.fillRect(x-r,z-r,r*2,r*2);
    }
    for (const a of areas) pool(a.x,a.z,a.r*1.25,({deep:6,spring:15,honooarena:251,hill:186,hana:210,shroom:62,river:50,windmeadow:189,sunnybank:201})[a.id]||120);
    ctx.lineCap='round';ctx.lineJoin='round';
    function trail(ax,az,bx,bz,w,sway=0) {
      const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1;
      const line = new Path2D();line.moveTo(ax,az);
      const d=sway/L;
      line.bezierCurveTo(ax+dx*.32-dz*d,az+dz*.32+dx*d,ax+dx*.68+dz*d,bz-dz*.32-dx*d,bx,bz);
      for (let i=6;i>=0;i--) {
        ctx.strokeStyle='rgba(255,239,128,'+(i===0?1:(7-i)*.074)+')';
        ctx.lineWidth=w*(1+i*.17); ctx.stroke(line);
      }
    }
    if(field){
      trail(-4.8,4.5,-13,-12,.71,3.7);trail(0,14.8,.3,10,1.24,1.75); trail(.3,10,-4.8,4.5,.94,-.34);
      trail(.3,10,8.4,-1.25,1.15,.72);trail(.3,10,-1,-3,1.22,2.6);
      if(g.Field?.brookPoint){
        const h=g.Field.BROOK, near=g.Field.brookPoint(h.repairX,1.12), far=g.Field.brookPoint(h.repairX,-1.12);
        const start=g.Field.brookPoint(h.repairX-.70,2.85), end=g.Field.brookPoint(h.repairX-.71,-2.7);
        trail(...start,...near,.78,-.2);trail(...far,...end,.78,.2);
      }
    }else{
      const closest=(x,z)=>areas.reduce((b,a)=>Math.hypot(a.x-x,a.z-z)-a.r < Math.hypot(b.x-x,b.z-z)-b.r?a:b,areas[0]);
      for (const [x,z,u,v,w,id] of paths) {
        const main = !id || !id.startsWith('nook');
        const width=main ? Math.min(2.6,w*.99) : 1.15;
        trail(x,z,u,v,width,.28);
        for (const [a,b] of [[x,z],[u,v]]) {
          const h=closest(a,b);
          if(Math.hypot(h.x-a,h.z-b)>h.r+.85) continue;
          const lawn=['hana','field','hill','windmeadow','sunnybank'].includes(h.id);
          trail(a,b,h.x,h.z,lawn?width*.43:width,Math.min(h.r*.21,1.8));
        }
      }
      trail(0,35,0,24,3.1,1.65);
      for (const a of areas) if (a.arena || a.id==='camp' || a.id==='deep') {
        const r=a.r*(a.id==='camp'?.45:.52), grad=ctx.createRadialGradient(a.x,a.z,0,a.x,a.z,r);
        grad.addColorStop(0,'#ffed80');grad.addColorStop(.66,'#faea80');grad.addColorStop(1,'rgba(251,227,145,0)');
        ctx.fillStyle=grad;ctx.fillRect(a.x-r,a.z-r,2*r,2*r);
      }
    }
    const tex=new T.CanvasTexture(c); tex.flipY=false;tex.needsUpdate=true;
    return {tex,span};
  }
  const haze = `
    uniform vec3 mist, daylight;
    uniform vec2 fogRange;
    varying float depth;
    uniform sampler2D distant, vistas;
    uniform vec3 zone, tint;
    vec3 valley(float id,vec2 uv) {
      if(id<-.5)return texture2D(distant,uv).rgb;
      vec2 p=vec2(1.-abs(mod(uv.x,2.)-1.),clamp(.405+(uv.y-.51)*1.1,.014,.986));
      p.x=clamp(p.x,.009,.991);
      return texture2D(vistas,(vec2(mod(id,4.),1.-floor(id/4.))+p)*vec2(.25,.5)).rgb;
    }
    uniform float veil; uniform float wanderArt;
    varying vec3 viewRay;
    vec3 horizon(){
      vec3 d=normalize(viewRay);
      if(wanderArt<.5){
        float lon=atan(d.x,-d.z)*.63661977+.53;
        vec2 oldUv=vec2(lon,clamp(.51+d.y*.78,.36,.99));
        vec3 old=valley(zone.x,oldUv);
        if(zone.z<.999)old=mix(valley(zone.y,oldUv),old,zone.z);
        return mix(old*daylight,mist,veil);
      }
      float azimuth=atan(d.x,-d.z);
      float elevation=atan(d.y,length(d.xz));
      // Use angular coords at the 16:9 picture's aspect rather than
      // matching horizontal/vertical UV ranges, keeping hills in proportion.
      float lon=azimuth*.414+.53;
      vec2 coords=vec2(lon,clamp(.515+elevation*.742,.014,.975));
      // Blend to low mist before the bottom of the panorama.
      // Boss flybacks otherwise stretch a single row all the way to the floor.
      float low=1.-smoothstep(-.385,-.17,d.y);
      float high=smoothstep(.42,.80,d.y);
      vec3 paint=valley(zone.x,coords);
      if(zone.z<.999)paint=mix(valley(zone.y,coords),paint,zone.z);
      vec3 air=mix(mist,mist*vec3(1.10,1.14,1.17),high*.54);
      return mix(paint*daylight,air,max(veil,.985*low));
    }
    vec3 fogged(vec3 col) {
      float t = smoothstep(fogRange.x,fogRange.y,depth);
      vec3 outCol=mix(col,mist,t*.53);
      float blue=mix(1.-step(.1,abs(zone.y-4.)),1.-step(.1,abs(zone.x-4.)),zone.z);
      outCol=mix(outCol,vec3(.27,.57,.85)*daylight,blue*.64*smoothstep(2.,14.,depth));
      if(t>.38)outCol=mix(outCol,horizon(),smoothstep(.38,1.,t));
      return outCol;
    }`;
  function ground(T,parent,map,tex,env) {
    const mat=new T.ShaderMaterial({
      uniforms:{...env,trail:{value:map.tex},span:{value:map.span},earth:{value:tex.path},grass:{value:tex.moss}},
      vertexShader:`
      varying vec2 p;
      varying vec3 viewRay;
      varying float depth;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xz;viewRay=world.xyz-cameraPosition;
        vec4 v=viewMatrix*world;
        depth=-v.z;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:haze+`
      uniform sampler2D trail,earth,grass; uniform float clockTime;
      uniform float span;
      varying vec2 p;
      void main(){
        vec2 jit=.11*sin(p.yx*2.2)+.06*sin(p*5.4+p.yx*4.)+.21*sin(p.yx*1.05);
        vec3 mask=texture2D(trail,(p+jit)/span+.5).rgb;
        vec2 uv=mat2(.943,-.333,.333,.943)*p*.158;
        vec3 leaf=texture2D(grass,uv+sin(p.yx*1.1)*.021).rgb;
        vec3 dirt=texture2D(earth,p*.183+sin(p.yx*.9)*.037).rgb;
        float path=smoothstep(.08,.88,mask.r+(leaf.g-.5)*.42);
        float light=clamp(mask.g+.11*sin(p.y*.6+p.x)*sin(p.x*1.4),0.,1.);
        vec3 grassColor=leaf*mix(vec3(.37,.80,1.04),vec3(1.17,1.,.71),mask.b);
        float meadow=mix(1.-step(.1,abs(zone.y)),1.-step(.1,abs(zone.x)),zone.z);
        float park=mix(1.-step(.1,abs(zone.y-2.)),1.-step(.1,abs(zone.x-2.)),zone.z);
        float turf=.82*meadow+.57*park;
        grassColor=mix(grassColor,grassColor*vec3(1.48,1.14,.89)+vec3(.12,.061,0.),turf);
        vec3 base=mix(grassColor,dirt*vec3(.96,1.,1.06),path*(1.-.35*turf));
        base*=mix(tint,vec3(1.),path*.54);
        if(span<100.){
          // 風車の原っぱははちみつ色、池のまわりは青緑、撮影の小道はやわらかい花色。
          float lawn=1.-smoothstep(2.5,10.,length(p-vec2(-6.,4.)));
          float creek=1.-smoothstep(3.,8.5,length(p-vec2(9.,-4.)));
          float flowerwalk=1.-smoothstep(1.,5.,length((p-vec2(-9.,-5.))*vec2(1.,.75)));
          float gray=dot(base,vec3(.27,.60,.13));
          vec3 meadowGrass=mix(base,vec3(gray*.80+.09,gray+ .055,gray*.61+.065),.39);
          meadowGrass=mix(meadowGrass,meadowGrass*vec3(1.16,1.05,.91),lawn*.65);
          meadowGrass=mix(meadowGrass,meadowGrass*vec3(.83,.99,1.18),creek*.65);
          vec3 quietPath=mix(base,base*vec3(1.12,.95,1.05)+vec3(.024,0.,.015),flowerwalk*.53);
          base=mix(meadowGrass,quietPath,path);
        }
        // 風で動く木漏れ日
        // 雲の広場への通路を七色に。もとの道の中心線を使い通行範囲はそのまま。
        vec2 pathStart=vec2(-28.,30.8), delta=vec2(-8.5,5.2);
        float side=dot(p-pathStart,normalize(vec2(delta.y,-delta.x)));
        float along=dot(p-pathStart,delta)/dot(delta,delta);
        if(along>-.14&&along<1.4&&abs(side)<2.65){
          vec3 bridge=.76+.24*cos(side*1.25+vec3(0.,2.1,4.2));
          float fade=smoothstep(-.14,.08,along)*(1.-smoothstep(1.02,1.4,along));
          base=mix(base,bridge,fade*(1.-smoothstep(2.15,2.6,abs(side)))*.91);
        }
        float cloud=1.-smoothstep(9.,15.,length(p-vec2(-46.,42.)));
        base=mix(base,vec3(.68,.81,.97)+.23*leaf.g,cloud*.91);
        float sunbeam=sin(p.x*2.1+p.y*.91+clockTime*.59)*sin(3.2*p.y+clockTime*.37+p.x);
        base*=1.+.105*smoothstep(.24,.98,sunbeam);
        vec3 rgb=mix(base*vec3(.33,.53,.72)+vec3(.006,.033,.035),base,light);
        rgb=mix(rgb,base,cloud*.94);
        gl_FragColor=vec4(fogged(rgb*daylight),1.);
      }`});
    const m=new T.Mesh(new T.PlaneGeometry(map.span,map.span),mat);m.rotation.x=-Math.PI/2;
    m.userData.sh=1; m.userData.noLine=true; m.renderOrder=-6; parent.add(m);
    // 通常モードでは足元、橋、敵などのもとの3Dの影も受ける。
    const s=new T.Mesh(m.geometry,new T.ShadowMaterial({opacity:.35,depthWrite:false}));
    s.rotation.x=-Math.PI/2;s.position.y=.001;s.receiveShadow=true;s.userData.sh=1;s.userData.noLine=true;
    s.renderOrder=-1;parent.add(s);return s;
  }

  // 1つの材質につき1回だけ描く。手前で視線にかぶる株は消し、道から離れた木は霧に溶かす。
  function layer(T,parent,tex,rows,env,kind) {
    const pos=[],offset=[],uv=[],idx=[],tone=[];
    for (const [x,y,z,w,h,flip,shade] of rows) {
      const n=pos.length/3;
      for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
        pos.push(x,y,z);offset.push((u-.5)*w,v*h);uv.push(flip?1-u:u,v);tone.push(shade);
      }
      idx.push(n,n+1,n+2,n,n+2,n+3);
    }
    const geo=new T.BufferGeometry();
    for (const [name,data,k] of [['position',pos,3],['corner',offset,2],['uv',uv,2],['tone',tone,1]]) geo.setAttribute(name,new T.Float32BufferAttribute(data,k));
    geo.setIndex(idx);
    const mat=new T.ShaderMaterial({
      uniforms:{...env,pic:{value:tex}},
      defines:{KIND:kind},transparent:kind===3,depthWrite:kind!==3,
      vertexShader:`
        attribute vec2 corner;
        attribute float tone;
        varying vec2 st;
        varying vec3 viewRay;
        varying float depth, shade, slit;
        varying vec3 nearRay;
        uniform vec4 lookThrough;
        uniform vec2 tunnel;
        uniform float clockTime;
        uniform vec3 focus; uniform float clearing;
        uniform vec2 fogRange;
        void main() {
          vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
          vec4 center=viewMatrix*vec4(position,1.);
          vec4 hero=viewMatrix*vec4(focus,1.);
          float clearance=abs(center.x-hero.x)-abs(corner.x);
          // 横切る木の根で主人公や攻撃の予告を覆わない
          if (-center.z>fogRange.y*.91+2. || center.z>-.4 ||
              (center.z>hero.z-.32 && clearance<.86 && -center.z<-hero.z+1.)) {
            gl_Position=vec4(2.,2.,2.,1.);return;
          }
          vec3 p=position+right*corner.x;
          bool brook=abs(position.x-28.-.255*(position.z+3.))<2.05&&abs(position.z+3.)<14.;
          vec2 toSky=position.xz-vec2(-28.,30.8);
          float edge=abs(dot(toSky,normalize(vec2(5.2,8.5))));
          bool bridge=toSky.x<1.&&toSky.x>-13.&&edge<3.6;
          if(brook||bridge||distance(position.xz,vec2(-46.,42.))<16.5){gl_Position=vec4(2.,2.,2.,1.);return;}
          #if KIND == 0
            // 見晴らしのよい広場で大木の奥に空を開ける
            p.y-=clearing*13.*smoothstep(.07,.5,fract(position.x*.387+position.z*.115));
          #elif KIND == 2
            p.y-=clearing*8.;
          #endif
          // 同じ木の根元と葉が同じ平面に重ならないようにする
          #if KIND == 1
          p+=vec3(viewMatrix[0][2],0.,viewMatrix[2][2])*.18;
          #elif KIND == 2
          p+=vec3(viewMatrix[0][2],0.,viewMatrix[2][2])*.13;
          #endif
          p.y+=corner.y;
          #if KIND == 3
          if(-center.z<10. || -center.z>fogRange.y*.86){gl_Position=vec4(2.,2.,2.,1.);return;}
          #endif
          float wind=sin(clockTime*1.17+position.z*.58+position.x*.65);
          #if KIND == 1
          p+=right*((wind*.024+sin(clockTime*1.5+position.z*7.1)*.017)*uv.y*uv.y);
          #elif KIND == 2
          p.y+=wind*.032*uv.x;
          #else
          p+=right*(wind*.126*uv.y*uv.y);
          #endif
          viewRay=p-cameraPosition;vec4 v=viewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*v;
          depth=-v.z;
          nearRay=vec3(3.);
          slit=0.;
          // Project the target at this billboard's own depth. Foliage behind
          // it is untouched, as are every branch and root off the sightline.
          if(lookThrough.w>.001 && KIND!=3){
            vec4 guard=viewMatrix*vec4(lookThrough.xyz,1.);
            if(guard.z<-.5){
              float k=clamp(v.z/guard.z,0.,1.2);
              nearRay=vec3((v.xy-guard.xy*k)/(tunnel*max(.23,k)),guard.z-v.z);
              slit=lookThrough.w;
            }
          }
          st=uv;shade=tone;
        }`,
      fragmentShader:haze+`
        varying vec2 st;
        varying float shade, slit;
        varying vec3 nearRay;
        uniform sampler2D pic;
        uniform float clockTime;
        void main() {
          vec4 paint=texture2D(pic,st);
          if(paint.a<.47) discard;
          if(slit>.002){
            float shape=1.-smoothstep(.79,1.34,length(nearRay.xy));
            float aperture=shape*smoothstep(-.08,.46,-nearRay.z)*slit;
            // Ordered coverage keeps the surrounding forest opaque, without
            // a new transparent sort, buffer, or whole-tree pop.
            float d=fract(dot(floor(gl_FragCoord.xy),vec2(.5,.75))+
                          dot(floor(gl_FragCoord.xy*.5),vec2(.125,.0625)));
            if(aperture>d*.96+.022)discard;
          }
          #if KIND == 3
          // 奥の林を足元から霞に溶かす。近づく前に消え、道や戦闘の目印を隠さない。
          float foot=.185+.033*sin(clockTime*.52+viewRay.x*1.4+viewRay.z*.7);
          float fade=smoothstep(10.,16.,depth)*(1.-smoothstep(.61,.855,depth/fogRange.y));
          float sky=mix(step(5.5,zone.y),step(5.5,zone.x),zone.z);
          float a=.52*paint.a*fade*smoothstep(foot,.57,st.y)*(1.-sky);
          vec3 shadeTree=mix(paint.rgb*tint*daylight*shade,mist,.39);
          gl_FragColor=vec4(shadeTree,a);
          return;
          #endif
          vec3 rgb=paint.rgb*daylight*shade*tint;
          #if KIND == 0
            rgb*=.69+.31*smoothstep(.085,.18,st.y);
          #endif
          #if KIND == 2
            // 枝の上端を葉の形になじませる
            if(st.y>.89+.1*paint.g+.045*sin(st.x*94.)+.027*sin(st.x*221.))discard;
          #endif
          #if KIND == 2
            float lamp=smoothstep(.44,.96,paint.r)*smoothstep(.13,.47,paint.g);
            rgb=mix(rgb,paint.rgb*vec3(1.32,1.24,1.09),lamp);
          #endif
          gl_FragColor=vec4(fogged(rgb),1.);
        }`
    });
    const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.userData.sh=1;m.userData.noLine=true;
    m.renderOrder=kind===3?-2:kind===0?3:kind===1?1:2; m.raycast=()=>{};parent.add(m);return m;
  }
  // 外周まで続く遠景。方角と高さで見る場所が変わる。空と霧の境目も同じ色にする。
  function background(T,parent,env){
    const sky=new T.Mesh(new T.SphereGeometry(1,32,16),new T.ShaderMaterial({
      uniforms:env,side:T.BackSide,depthWrite:true,
      vertexShader:`varying vec3 viewRay;varying float depth; uniform vec2 fogRange;
        void main(){
          viewRay=position;
          depth=87.;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*max(21.,fogRange.y*.87),1.);
        }`,
      fragmentShader:haze+`void main(){ gl_FragColor=vec4(horizon(),1.); }`
    }));
    sky.userData.sh=true;sky.frustumCulled=false; sky.renderOrder=-9;parent.add(sky);
  }

  function populate(T,parent,tex,env,o) {
    let seed=30378;
    const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
    const trees=[],banks=[],branches=[];
    const tree=(x,z,h,shade=1)=>trees.push([x,-h*.092,z,h*(.54+rnd()*.15),h,rnd()<.5,shade]);
    const bush=(x,z,h,shade=1)=>banks.push([x,-h*.115,z,h*(1.75+rnd()*.64),h,rnd()<.5,shade]);
    for(const [x,z,s,d] of o.pts) {
      const near=d<2.85;
      if(!near && rnd()<(o.lite?.52:.23)) continue;
      const h=(near?7.4:10.3)+rnd()*5.6;
      tree(x,z,h*(.87+.11*s),near?.80+.23*rnd():.58+.3*rnd());
      if(near){
        bush(x,z,1.2+rnd()*1.35,.82+rnd()*.23);
        if(!o.lite) bush(x+rnd()-.5,z+rnd()-.5,.5+rnd()*.7,.87);
      }
    }
    // 林の縁・抜け道・橋の入口。通れる幅や採集物の位置は変えない。
    for(const a of o.areas) {
      const n=Math.ceil(a.r*(o.lite?2:3.6));
      for(let i=0;i<n;i++){
        const t=6.283*(i+rnd()*.5)/n,d=a.r-.6-rnd()*1.2,x=a.x+Math.cos(t)*d,z=a.z+Math.sin(t)*d;
        if(o.paths.some(p=>o.dist(x,z,p).d < p[4]+.65)) continue;
        if(!o.field&&o.areas.some(b=>b!==a&&!b.arena&&Math.hypot(x-b.x,z-b.z)<b.r-.1)) continue;
        if((a.id==='river' && x>26)||(a.id==='lake'&& x>47)||o.field&&Math.abs(x)<3&&z>12)continue;
        bush(x,z,.45+rnd()*.6,.83+rnd()*.26);
      }
    }
    const limb=(x,z,dir,height=2.04,width=4.6)=>{
      tree(x,z,11.7,.92);
      branches.push([x+dir*width*.43,height,z+.09,width,width*.5,dir<0,1]);
      bush(x,z,1.45,.98);
    };
    if(o.field){
      for (const [x,z] of [[-3.3,16.5],[3.5,16.35],[-4.8,16],[5,16],[-5.9,14.3],[6,14.2],[-4,11],[4.5,11],[-5.6,9.6],[5.45,9.2]]) bush(x,z,.75+rnd()*.7);
      limb(-6.8,17,-1,2,4.1);limb(6.4,16.1,-1,2.2,4.6);
      // Low illustrated ground cover frames each activity without filling its walk-in space.
      const anchors=[
        [5.95,-5.6,.43,.94],[6.33,-6.61,.47,.89],[7.65,-7.87,.40,.84],[10.42,-7.84,.47,.92],
        [11.77,-6.79,.36,.93],[10.64,-2.14,.29,.97],[7.05,-1.84,.33,.97],
        [-6.65,7.58,.43,1.01],[-5.94,9.22,.34,.98],[-4.02,9.57,.40,1.01],
        [-4.95,12.21,.49,.96],[5.88,10.85,.46,.96],[-3.77,14.43,.44,1.01],
        [4.29,13.45,.53,1.03],[6.95,7.81,.41,.91],[5.01,6.62,.38,.92]
      ];
      for(const [x,z,h,k] of anchors)bush(x,z,h,k);
      if(g.Field?.brookPoint){
        const f=g.Field,b=f.BROOK;
        for(const [u,v,h] of [[3.06,1.25,.26],[4.43,1.36,.38],[2.76,-1.44,.36],[4.5,-1.23,.29]]){
          const [x,z]=f.brookPoint(u,v);bush(x,z,h,.92);
        }
      }
    }else{
      // キャンプを出る最初の小道
      limb(-4.92,24.35,1,1.91,4.15);limb(4.14,21.4,-1,1.97,3.45);
      for(const side of [-1,1]){
        tree(side*6.55,25.68,13.4);tree(side*4.83,21.1,10.1);
        for(let i=0;i<12;i++){
          const z=27.9-i*.78, x=side*(2.15+Math.abs(z-24.1)*.45+rnd()*.57);
          bush(x,z,.62+rnd()*.87,.8+rnd()*.36);
        }
        bush(side*3.25,28.91,.95);bush(side*3.55,29.36,1.15,.8);
      }
      for (const [x,z,u,v,w,id] of o.paths.slice(1)) {
        const L=Math.hypot(u-x,v-z), nx=(z-v)/L,nz=(u-x)/L;
        if(!id||id.endsWith('arena')){
          const side=rnd()<.5?1:-1;
          const ax=(x+u)*.5+nx*side*(w+1.02), az=(z+v)*.5+nz*side*(w+1.02);
          if(o.outside(ax,az)>.15)limb(ax,az,nx*side>0?-1:1,1.93+rnd()*.58,3.6+rnd()*.75);
        }
        if((o.areas.some(a=>['windmeadow','sunnybank'].includes(a.id)&&Math.min(Math.hypot(a.x-x,a.z-z),Math.hypot(a.x-u,a.z-v))<=a.r)))continue;
        for(let j=0;j<L;j+=o.lite?2.4:1.3)for(const sign of [-1,1]){
          const f=sign*(w+.08+rnd()*.42);
          bush(x+(u-x)*j/L+nx*f,z+(v-z)*j/L+nz*f,.55+rnd()*.65,.77+rnd()*.3);
        }
      }
      for (const a of o.areas.filter(a=>a.r>7 && a.id!=='camp')){
        for(let j=0;j<3;j++){
          const q=j*2.1+.48,dx=Math.cos(q),dz=Math.sin(q),x=a.x+(a.r+.9)*dx,z=a.z+(a.r+.9)*dz;
          if(o.outside(x,z)>.45 && !(a.id==='lake'&&dx>0))limb(x,z,dx>0?-1:1,2.15+rnd()*.48,4.7);
        }
      }
    }
    layer(T,parent,tex.oak,trees,env,0);
    layer(T,parent,tex.bank,banks,env,1);
    layer(T,parent,tex.bough,branches,env,2);
    // 既存の絵を使って遠景と立ち木の間に薄い林を一度の描画で追加。
    const grove=[];
    const span=o.field?41:78;
    for(let z=-span;z<span;z+=8.4)for(let x=-span;x<span;x+=7.9){
      const h=9+rnd()*6;
      grove.push([x+rnd()*6,-h*.155,z+rnd()*6,h*(.65+rnd()*.22),h,rnd()<.5,.78+rnd()*.13]);
    }
    return layer(T,parent,tex.oak,grove,env,3);
  }

  function create(T,o) {
    const root=new T.Group(), env={vistas:{value:null},zone:{value:new T.Vector3(-1,-1,1)},tint:{value:new T.Vector3(1,1,1)},clearing:{value:0},distant:{value:null},veil:{value:.26},clockTime:{value:0},focus:{value:new T.Vector3()},fogRange:{value:new T.Vector2(5,32)},mist:{value:new T.Color()},daylight:{value:new T.Vector3(1,1,1)}};
    root.name='storybook';let stopped=false, ready=false, mask, shade;
    env.lookThrough={value:new T.Vector4()};
    env.wanderArt={value:0};
    env.tunnel={value:new T.Vector2(1.3,1.2)};
    let apertureHold=0,locked=null,snapped=false;
    const zones={field:0,hill:0,shroom:1,hana:2,hanabiraarena:2,river:3,lake:3,suirenarena:3,deep:4,kamearena:4,spring:5,kumofuwaarena:6,honooarena:7};
    const paints=[[1.12,1.1,.94,.88],[1.18,.62,1.49,.74],[1.51,.93,1.09,.93],[.83,1.04,1.16,.81],[.65,.91,1.1,.63],[.63,1.08,1.45,.77],[1.17,1.17,1.3,1],[1.56,.73,.64,.87]];
    const initial=[1,1,1,0];
    let theme=-1,grove,lightMode=!!o.lite;
    const api={
      get ready(){return ready;},
      get clock(){return env.clockTime.value;},
      update(dt,p,lightweight) {
        env.focus.value.copy(p);env.clockTime.value+=dt;
        if(!o.field) {
          let next=theme;
          for(const a of o.areas){
            if(a.side||a.closed)continue;
            if((p.x-a.x)**2+(p.z-a.z)**2<(a.r+.45)**2){next=zones[a.id]??-1;break;}
          }
          // 虹の道に入ったら、丘の遠景から空へ切り替える。
          if(p.x < -29.2 && p.x > -39. && Math.abs((p.z-30.8)+(p.x+28.)*.61176)<3.3)next=6;
          const u=env.zone.value;
          if(theme!==next){u.y=theme;theme=next;u.x=next;u.z=0;}
          u.z=Math.min(1,u.z+dt*1.35);
          const v=paints[theme]||initial, f=Math.min(1,dt*4.6),color=env.tint.value;
          color.x+=(v[0]-color.x)*f;color.y+=(v[1]-color.y)*f;color.z+=(v[2]-color.z)*f;
          env.clearing.value+=(v[3]-env.clearing.value)*f;
        }
        lightMode=!!lightweight;
        if(grove)grove.visible=!lightMode;
        if(shade) shade.visible=!lightMode;
      },
      sight(mon,dt,normalAdventure){
        if(o.field||!dt)return;
        env.wanderArt.value=normalAdventure?1:0;
        const v=env.lookThrough.value;
        const a=env.tunnel.value;
        if(mon){
          apertureHold=.21;
          const d=mon.def,k=1-Math.exp(-43*dt),pose=mon.pos;
          const cy=Math.max(.40,d.cy*.89,(d.height||0)*.61)+(mon.y||0);
          const goalWidth=Math.max(1.30,d.r*1.28+.52,(d.length||0)*.55);
          const goalHeight=Math.max(1.20,d.cy*1.09+.32,(d.height||0)*.73);
          if(!snapped||locked!==mon||Math.hypot(v.x-pose.x,v.z-pose.z)>5.8){
            v.set(pose.x,cy,pose.z,v.w);a.set(goalWidth,goalHeight);snapped=true;
          }else{
            v.x+=(pose.x-v.x)*k;v.y+=(cy-v.y)*k;v.z+=(pose.z-v.z)*k;
            a.x+=(goalWidth-a.x)*k;a.y+=(goalHeight-a.y)*k;
          }
          locked=mon;
        }else apertureHold=Math.max(0,apertureHold-dt);
        v.w+=((apertureHold>0?1:0)-v.w)*(1-Math.exp(-dt*(mon?23:7)));
        if(!apertureHold&&v.w<.005){v.w=0;locked=null;snapped=false;}
      },
      get aperture(){return env.lookThrough.value.w;},
      light(fog,sun,weather) {
        env.veil.value=weather==="mist"?.79:weather==="rain"?.51:o.field?.36:.22;
        env.mist.value.copy(fog.color);env.fogRange.value.set(fog.near,fog.far);
        const c=env.daylight.value;
        if(o.field)c.set(1.10,1.08,1.08);
        else if(sun.night>.5)c.set(.50,.64,.89);
        else if(sun.night>.1)c.set(1.04,.82,.76);
        else if(sun.name==='あさ')c.set(1.05,.97,.91);
        else c.set(1.02,1.02,1.02);
        if(weather==='rain')c.multiplyScalar(.78);
        if(weather==='cloud')c.multiplyScalar(.91);
      },
      dispose(){
        stopped=true; root.removeFromParent(); if(mask)mask.tex.dispose();
        root.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)m.material.dispose();});
      }
    };
    pictures(T).then(tex=>{
      if(stopped)return;
      env.distant.value=tex.distance;env.vistas.value=tex.vistas; background(T,root,env);
      mask=trailMap(T,o.areas,o.paths,o.field);
      shade=ground(T,root,mask,tex,env);
      grove=populate(T,root,tex,env,o);
      grove.visible=!lightMode;shade.visible=!lightMode;
      o.hide.forEach(m=>m.visible=false);
      o.parent.add(root);ready=true;
    }).catch(err=>console.warn('森の絵を読み込めなかったので元の景色を使います',err));
    return api;
  }
  g.StoryForest={create,pictures};
})(window);
