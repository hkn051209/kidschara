/* おでかけの原っぱ: 木・りんごの木・きのみのしげみ・きのこ・おはな・きらきらいし・池・たからばこ・ふわっこ(にげる生き物)。
   見つけたものは時間がたつとまた生える。 */
(function (g) {
  const R = 18.5;                       // 歩ける広さ(半径)
  const HOUSE = [0, 15];
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // 庭の花・植えた花・小道の花を同じ仕立てに。数十株でも１メッシュ。
  // 形は地面の座標で決める。ゲーム側の乱数や育ち方、花色を進めない。
  function wildflowers(T,parent,rows){
    if(!rows.length)return;
    const xyz=[],rgb=[],ix=[],c=new T.Color(),tau=2*Math.PI;
    const at=(x,y,z,color,shade=1)=>{
      xyz.push(x,y,z);rgb.push(color.r*shade,color.g*shade,color.b*shade);
      return xyz.length/3-1;
    };
    function band(n,m){
      for(let i=0;i<m-1;i++)ix.push(n+i,n+i+1,n+m+i,n+m+i,n+i+1,n+m+i+1);
    }
    const leaf=new T.Color('#96bd35'),leaf2=new T.Color('#72a944'),vein=new T.Color('#c5d94b');
    const stalk=new T.Color('#548538'),gold=new T.Color('#ffb62f'),pollen=new T.Color('#fff18c');
    for(const [x,z,open,paint,size=1,y0=0,facing=0] of rows){
      const phi=3.25*x+5.4*z,r=.185*size,h=(.38+.049*Math.sin(phi))*size*(open?1:.48);
      const lean=Math.cos(phi)*size*.052;
      const cx=x+lean,cz=z+.034*size*Math.cos(phi*2),cy=y0+h;
      // A tapered stem supports the flower; the two leaves fold along a ridge.
      for(let j=0;j<=2;j++){
        const t=j/2, b=xyz.length/3;
        for(let i=0;i<=4;i++){
          const a=tau*i/4,d=(.018-.006*t)*size;
          at(x+lean*t*t+Math.cos(a)*d,y0+h*t,z+(cz-z)*t+Math.sin(a)*d,stalk,.6+.4*t);
        }
        if(j)band(b-5,5);
      }
      for(let j=0;j<3;j++){
        const a=phi*.27+2.26*j+facing,ca=Math.cos(a),sa=Math.sin(a);
        const brush=j%2?leaf:leaf2;
        for(let i=0;i<5;i++){
          const t=i/4,b=xyz.length/3,d=r*1.04*t,w=r*[0,.233,.306,.218,0][i];
          const y=y0+h*(open?.16:.29)+r*(.65*t+.26*Math.sin(Math.PI*t));
          for(let e=-1;e<2;e++)
            at(x+ca*d-sa*w*e,y-(e?.27*w:0),z+sa*d+ca*w*e,!e&&j===0?vein:brush,.43+.61*t);
          if(i)band(b-3,3);
        }
      }
      if(!open)continue;
      // Pink cosmos, cream daisies and lavender anemones differ in both
      // silhouette and colour. The discs lean outwards, never a flat decal.
      c.set(paint);
      const count=(paint==='#f6d483'||paint==='#fff1d2')?10:(paint==='#b099d7'||paint==='#c191dc')?6:7;
      const turn=facing+.46*Math.sin(phi),ct=Math.cos(turn),st=Math.sin(turn);
      const tilt=.49+.21*Math.cos(phi*1.4),co=Math.cos(tilt),si=Math.sin(tilt);
      const petal=(u,v,l,color,light)=>at(cx+ct*u+st*(co*v+si*l),cy-si*v+co*l,cz-st*u+ct*(co*v+si*l),color,light);
      for(let j=0;j<count;j++){
        const a=j*tau/count+phi,ca=Math.cos(a),sa=Math.sin(a);
        const length=r*(1+.072*Math.sin(j*9+phi));
        for(let i=0;i<5;i++){
          const t=i/4,d=length*(.145+.855*t),w=length*[.06,.21,.32,.36,.19][i]*7/count;
          const b=xyz.length/3;
          for(let k=-1;k<2;k++){
            const fold=.06*t+.139*t*t+.065*k*k*Math.sin(Math.PI*t)+.068*t*Math.cos(j);
            petal(ca*d-sa*w*k,sa*d+ca*w*k,length*fold,c,[.42,.70,1.09,1.48,1.66][i]*(k?.94:1.04));
          }
          if(i)band(b-3,3);
        }
      }
      const top=petal(0,0,r*.32,pollen,1.2);
      for(let i=0;i<=8;i++){
        const a=i*tau/8;
        const v=petal(r*.315*Math.cos(a),r*.315*Math.sin(a),r*.078,gold,i%2?.91:1.24);
        if(i)ix.push(top,v-1,v);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(ix);
    const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    const m=new T.Mesh(geo,mat);
    m.name='花と ふたば';m.userData.noCast=m.userData.noLine=true;m.raycast=()=>{};parent.add(m);
    return m;
  }
  // Small clumps of arching grass instead of bright cones. One instance per
  // original location, with shaded roots and a translucent-looking tip.
  function meadowGrass(T){
    const p=[],c=[],ix=[];
    for(let i=0;i<4;i++){
      const a=i*2.399,co=Math.cos(a),si=Math.sin(a);
      const height=[.12,.089,.173,.132][i];
      for(let j=0;j<=3;j++){
        const t=j/3,d=(.014+.094*t*t)*(i===2?.6:1.05),w=.028*(1-t*t),b=p.length/3;
        for(const k of [-1,1]){
          p.push(co*d-si*k*w,height*t,si*d+co*k*w);
          c.push(.27+1.43*t,.32+.84*t,.25+.44*t);
        }
        if(j)ix.push(b-2,b-1,b,b,b-1,b+1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.setIndex(ix);
    return geo;
  }
  function mossRock(T,obj,r){
    // Colour the actual stone rather than balancing green spheres on top.
    const old=obj.geometry,geo=new T.IcosahedronGeometry(r,2);
    const p=geo.attributes.position,colors=[],base=new T.Color('#948772'),hi=new T.Color('#e8d2a7'),moss=new T.Color('#6c962e'),lit=new T.Color('#b5c853');
    const c=new T.Color(),v=new T.Vector3();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).divideScalar(r);
      const x=v.x,z=v.z,y=v.y,n=.51*Math.sin(5.1*x+2.6*y+obj.position.x)+.28*Math.sin(7*z-6*x)+.21*Math.cos(9*y+7*z);
      v.multiplyScalar(r*(.93+.067*n));
      p.setXYZ(i,v.x,v.y,v.z);
      const cover=y+n*.36;
      c.copy(base).lerp(hi,Math.max(0,.56*y+.07*n));
      if(cover>.34)c.lerp(moss,Math.min(1,(cover-.34)*5.7));
      if(cover>.64)c.lerp(lit,Math.min(1,(cover-.64)*1.1));
      c.multiplyScalar(Math.max(.4,.84+.23*n+.165*y));
      colors.push(c.r,c.g,c.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();obj.geometry=geo;old.dispose();
    obj.material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    obj.userData.noLine=true;
  }

  // The saved planting slots lie across the old stone at (2,4). Keep the
  // same blocked patch, but turn it into a low wooden raised bed, not a rock
  // through which the flowers disappear. Local +X follows the row of seeds.
  const bedTop=.091;
  function seedBed(T,parent){
    const bed=new T.Group();bed.name='森の花だん';bed.position.set(2.05,0,4.047);
    bed.rotation.y=.139;parent.add(bed);
    function put(geo,material){
      const obj=new T.Mesh(geo,material);obj.userData.noLine=obj.userData.noCast=true;
      obj.raycast=()=>{};bed.add(obj);return obj;
    }
    function rounded(shape,x,z,r){
      shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);shape.quadraticCurveTo(x,-z,x,-z+r);
      shape.lineTo(x,z-r);shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);
      shape.quadraticCurveTo(-x,z,-x,z-r);shape.lineTo(-x,-z+r);
      shape.quadraticCurveTo(-x,-z,-x+r,-z);shape.closePath();return shape;
    }
    const rim=rounded(new T.Shape(),1.046,.579,.119);
    rim.holes.push(rounded(new T.Path(),.975,.512,.067));
    const body=new T.ExtrudeGeometry(rim,{depth:.124,bevelThickness:.008,bevelSize:.009,bevelSegments:1,curveSegments:3});
    const wood=[],lo=new T.Color('#7e4124'),hi=new T.Color('#ffd690'),c=new T.Color();
    const pos=body.attributes.position;
    for(let i=0;i<pos.count;i++){
      c.copy(lo).lerp(hi,pos.getZ(i)>.128?.96:.25+pos.getZ(i)*2);
      wood.push(c.r,c.g,c.b);
    }
    body.setAttribute('color',new T.Float32BufferAttribute(wood,3));
    put(body,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})).rotation.x=-Math.PI/2;
    const earth=new T.PlaneGeometry(1.976,1.048,28,14),v=earth.attributes.position;
    const soil=[];
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),z=v.getY(i),ridge=.5-.5*Math.cos(z*12.17);
      const grain=.69+.06*Math.sin(x*49+z*2)*Math.sin(z*81)+.23*ridge;
      v.setZ(i,bedTop-.024*(1-ridge));soil.push(.65*grain,.46*grain,.40*grain);
    }
    earth.setAttribute('color',new T.Float32BufferAttribute(soil,3));
    const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,color:'#d59962'});
    new T.TextureLoader().load('story/path.webp',tex=>{
      tex.encoding=T.sRGBEncoding;mat.map=tex;mat.color.set('#ffffff');mat.needsUpdate=true;
    });
    put(earth,mat).rotation.x=-Math.PI/2;
  }

  const BROOK={x:12,z:-5,yaw:-.19,mid:1,halfLength:4,halfWidth:.695,bridgeX:1.7,bridgeHalf:.79,repairX:3.73,repairHalf:.72};
  function brookPoint(u,v){
    const h=BROOK,c=Math.cos(h.yaw),s=Math.sin(h.yaw);return [h.x+u*c+v*s,h.z-u*s+v*c];
  }
  function waterAt(x,z,r=.0,fixed=false){
    if(Math.hypot(x-9,z+5)<3+r)return 'pond';
    const dx=x-BROOK.x,dz=z-BROOK.z,c=Math.cos(BROOK.yaw),s=Math.sin(BROOK.yaw);
    const u=dx*c-dz*s,v=dx*s+dz*c;
    if(Math.abs(u-BROOK.mid)>BROOK.halfLength+r||Math.abs(v)>BROOK.halfWidth+r)return '';
    if(Math.abs(u-BROOK.bridgeX)<=Math.max(.2,BROOK.bridgeHalf-r))return '';
    if(fixed&&Math.abs(u-BROOK.repairX)<=Math.max(.2,BROOK.repairHalf-r))return '';
    return 'brook';
  }
  function deckHeight(x,z,fixed){
    const dx=x-BROOK.x,dz=z-BROOK.z,c=Math.cos(BROOK.yaw),s=Math.sin(BROOK.yaw);
    const u=dx*c-dz*s,v=dx*s+dz*c;
    if(Math.abs(u-BROOK.bridgeX)<BROOK.bridgeHalf&&Math.abs(v)<1.2)return .125*Math.min(1,(1.2-Math.abs(v))/.27);
    if(fixed&&Math.abs(u-BROOK.repairX)<BROOK.repairHalf&&Math.abs(v)<1.19)return .14*Math.min(1,(1.19-Math.abs(v))/.27);
    return 0;
  }
  function lineWater(ax,az,bx,bz,r,fixed){
    const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.18));
    for(let j=1;j<=steps;j++){const t=j/steps;if(waterAt(ax+(bx-ax)*t,az+(bz-az)*t,r,fixed))return true;}
    return false;
  }
  function pathTo(p,x,z,colliders,r,fixed){
    const grid=.4,root=[Math.round(p.x/grid),Math.round(p.z/grid),null],
      list=[root],seen=new Set([root[0]+128*root[1]]);
    let last=null;
    // Half-unit grid finds the bridge even when the first tap is diagonally across the brook.
    for(let j=0;j<list.length&&j<9400;j++){
      const q=list[j],a=q[0]*grid,b=q[1]*grid;
      if(Math.hypot(a-x,b-z)<=.56&&!lineWater(a,b,x,z,r,fixed)){last=q;break;}
      for(const [ddx,ddz] of [[0,1],[1,0],[0,-1],[-1,0]]){
        const ix=q[0]+ddx,iz=q[1]+ddz,X=ix*grid,Z=iz*grid,k=ix+128*iz;
        if(seen.has(k))continue;seen.add(k);
        if(Math.hypot(X,Z)>18.38||waterAt(X,Z,r,fixed)||
            colliders.some(o=>Math.hypot(X-o.x,Z-o.z)<o.r+r+.03)) continue;
        if(lineWater(a,b,X,Z,r,fixed))continue;
        list.push([ix,iz,q]);
      }
    }
    if(!last)return null;
    const path=[[x,z]];while(last[2]){path.unshift([last[0]*grid,last[1]*grid]);last=last[2];}
    const cleaned=[],walkable=(a,b)=>!lineWater(a[0],a[1],b[0],b[1],r,fixed)&&!colliders.some(o=>{
      const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1,t=Math.min(1,Math.max(0,((o.x-a[0])*dx+(o.z-a[1])*dz)/l));
      return Math.hypot(a[0]+dx*t-o.x,a[1]+dz*t-o.z)<o.r+r;
    });
    let at=[p.x,p.z];
    for(let j=0;j<path.length;){
      let k=j;while(k+1<path.length&&walkable(at,path[k+1]))k++;
      at=path[k];cleaned.push(at);j=k+1;
    }
    return cleaned;
  }
  function keepDry(p,x,z,r,fixed){
    if(!lineWater(x,z,p.x,p.z,r,fixed))return true;
    // One-axis sliding allows walking along the bank, not through it.
    if(!lineWater(x,z,p.x,z,r,fixed))p.z=z;
    else if(!lineWater(x,z,x,p.z,r,fixed))p.x=x;
    else {p.x=x;p.z=z;}
    return false;
  }

  // The closest trees use the same hand-painted leaf/trunk art as the skyline.
  // Keep the original colliders, harvest groups and low-tech fallback independent.
  let portraitJob;
  function treePaint(T){
    if(!portraitJob)portraitJob=g.StoryForest?.pictures(T).then(a=>{
      const tex=a.oak.clone();tex.encoding=T.sRGBEncoding;tex.needsUpdate=true;return tex;
    });
    return portraitJob;
  }
  function portraitMaterial(T,tex,variant){
    const m=new T.MeshBasicMaterial({map:tex,alphaTest:.48,toneMapped:false,side:T.DoubleSide});
    m.onBeforeCompile=shader=>{
      shader.uniforms.treeKind={value:variant};
      shader.fragmentShader='uniform float treeKind;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 a=diffuseColor.rgb;
        float top=smoothstep(.39,.70,vUv.y);
        float leaf=smoothstep(-.017,.13,a.g-a.r)*smoothstep(.06,.26,a.g);
        float l=dot(a,vec3(.299,.587,.114));
        if(treeKind>1.5){
          vec3 blossom=vec3(l*1.62+.039,l*.89+.006,l*1.08+.025);
          float clump=.57+.43*smoothstep(-.48,.75,sin(vUv.x*25.+sin(vUv.y*14.))*sin(vUv.y*18.));
          a=mix(a,blossom,top*leaf*clump*.87);
        }else if(treeKind>.5){
          a=mix(a,a*vec3(1.34,1.06,.74),top*leaf*.65);
        }else{
          a*=vec3(1.05,1.04,.93);
        }
        diffuseColor.rgb=a;
      `);
    };
    m.customProgramCacheKey=()=> 'story-wood-portrait';
    return m;
  }
  function storyTree(T,parent,{x=0,z=0,height=3.6,width=height*.68,variant=0,flip=false}={}){
    const stand=new T.Group();stand.position.set(x,0,z);stand.name='story-wood';
    parent.add(stand);
    const job=treePaint(T);
    if(job)job.then(tex=>{
      if(!stand.parent)return;
      const panel=new T.Mesh(new T.PlaneGeometry(width,height),portraitMaterial(T,tex,variant));
      panel.position.y=height*.5-.08;
      if(flip)panel.scale.x=-1;
      panel.userData.noLine=panel.userData.noCast=true;
      stand.add(panel);stand.userData.height=height;
      stand.userData.painted=true;
    }).catch(()=>{});
    return stand;
  }
  function faceStoryTree(stand,cam){
    if(!stand)return;
    const p=cam.position||cam;
    stand.rotation.y=Math.atan2(p.x-stand.position.x,p.z-stand.position.z);
  }
  function build(T, chara, opt = {}) {
    const grp = new T.Group();
    // V2 = 12-12 の 見た目(まだらの 地面・土の 小道・木の ばらつき・森の かべ)。opt.v === 1 は 見くらべ用の 前の 見た目
    const L = g.Look, V2 = opt.v !== 1 && !!(L && L.mottle);
    const fav = new T.Color(chara.color || '#7fcfb4');
    const std = (c, r = .85, e) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0, emissive: e || '#000000'});
    const M = {grass: std('#a9d68b'), grass2: std('#9ccd7d'), dirt: std('#e2c99b'), trunk: std('#9a6b45'), leaf: std('#6dbb6f'), leaf2: std('#58a860'),
               bush: std('#4f9d5a'), berry: std('#e2465b', .4), apple: std('#e8503e', .35), rock: std('#b9b4ac', .9), water: std('#86cdee', .2),
               cap: std('#e8584a', .5), dot: std('#ffffff'), stem: std('#f6ead6')};
    const add = (geo, mat, x, y, z, p = grp) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const flat = (m) => { m.rotation.x = -Math.PI / 2; return m; };
    const rnd = rng(7);
    const tufts = [];   // V2: 草は 境目(木の 根もと・道の ふち・岩・池)に よせて おく
    const tuftAt = (x, z, n, r0 = .3, r1 = .9) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = r0 + rnd() * (r1 - r0); tufts.push([x + Math.cos(a) * d, z + Math.sin(a) * d]); } };
    if (!V2) {
      flat(add(new T.CircleGeometry(34, 64), M.grass, 0, 0, 0));
      for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, d = rnd() * 20; flat(add(new T.CircleGeometry(1 + rnd() * 2.4, 20), M.grass2, Math.cos(a) * d, .004, Math.sin(a) * d)); }
      // 道(おうちから真ん中へ)
      for (let i = 0; i <= 14; i++) { const z = HOUSE[1] - 1.5 - i; flat(add(new T.CircleGeometry(.55 + (i % 2) * .1, 14), M.dirt, Math.sin(i * .5) * 1.4, .008, z)); }
      // Short paths branch toward the flower patch and pond.
      for (const [from, to] of [[[.3, 10], [-4.8, 4.5]], [[.3, 10], [8.4, -1.25]]]) {
        for (let i = 1; i <= 11; i++) {
          const t = i / 11, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t;
          flat(add(new T.CircleGeometry(.47, 14), M.dirt, x, .01, z));
        }
      }
      // 草
      const tuft = new T.InstancedMesh(new T.ConeGeometry(.05, .26, 4), std('#7cc36f'), 420);
      const mtx = new T.Matrix4();
      for (let i = 0; i < 420; i++) { const a = rnd() * 6.28, d = 2 + rnd() * 24; mtx.makeTranslation(Math.cos(a) * d, .12, Math.sin(a) * d); tuft.setMatrixAt(i, mtx); }
      grp.add(tuft);
    } else {
      // 地面: うすい 緑の まだら(1色に しない)
      const gt = L.mottle(T, ['#7dbf5c', '#96cf70', '#b3de8e'], 256, 3); gt.repeat.set(9, 9);
      const gm = std('#ffffff', 1); gm.map = gt;
      flat(add(new T.CircleGeometry(44, 72), gm, 0, 0, 0));
      // 土の 小道(ふちを ぼかした おび)。道の 線は 前と おなじ(あるく 所は かわらない)
      const strip = (P0, w, mat, y, order) => {
        const cur = new T.CatmullRomCurve3(P0.map(([x, z]) => new T.Vector3(x, 0, z))), n = Math.max(8, Math.ceil(cur.getLength() / .35)), P = cur.getSpacedPoints(n);
        const pos = [], uv = [], nor = [], idx = []; let len = 0;
        for (let i = 0; i <= n; i++) {
          const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
          const ww = w * (.9 + .2 * Math.sin(i * .7) * Math.sin(i * .23 + 1)) / 2;
          if (i) len += P[i].distanceTo(P[i - 1]);
          pos.push(P[i].x + nx * ww, y, P[i].z + nz * ww, P[i].x - nx * ww, y, P[i].z - nz * ww); uv.push(0, len / 2, 1, len / 2); nor.push(0, 1, 0, 0, 1, 0);
          if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
        }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
        const m = new T.Mesh(geo, mat); m.renderOrder = order; m.userData.flat = true; m.userData.noLine = true; grp.add(m);
        return P;
      };
      const soft = (c) => new T.MeshStandardMaterial({color: c, map: L.edgeTex(T), transparent: true, depthWrite: false, roughness: 1, metalness: 0, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1});
      const dirt = soft('#d9b98b');
      const main = []; for (let i = -1; i <= 15; i += 2) main.push([Math.sin(i * .5) * 1.4, HOUSE[1] - 1.5 - i]);
      const edges = (P, w) => P.forEach((p, i) => { if (i % 3) return; const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; [-1, 1].forEach(sd => { if (rnd() < .55) tuftAt(p.x - dz / l * sd * (w / 2 + .15), p.z + dx / l * sd * (w / 2 + .15), 2, 0, .25); }); });
      edges(strip(main, 1.35, dirt, .012, 3), 1.35);
      edges(strip([[.3, 10], [3.4, 6.6], [6.2, 2.4], [8.4, -1.25]], 1.05, dirt, .013, 3), 1.05);
      // はなの こみち: 花の 色の 地面で くぎる(ピンク〜うすむらさき)+ 花びら
      const FA = [.3, 10], FB = [-4.8, 4.5], FL = Math.hypot(FB[0] - FA[0], FB[1] - FA[1]), fpx = (FB[1] - FA[1]) / FL, fpz = -(FB[0] - FA[0]) / FL;
      const fpath = [[.3, 10], [-1.6, 8.2], [-3.3, 6.2], [-4.8, 4.5]];
      strip(fpath.map(([x, z]) => [x + fpx * 1.25, z + fpz * 1.25]), 3.9, soft('#eec7d6'), .009, 1);
      strip(fpath, .95, soft('#e8cfa4'), .011, 2);
      const petal=new T.Shape();
      petal.moveTo(0,-.05);petal.bezierCurveTo(.055,.007,.029,.054,0,.045);petal.bezierCurveTo(-.039,.062,-.045,.006,0,-.05);
      const petals = new T.InstancedMesh(new T.ShapeGeometry(petal,3).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#ffffff', roughness: .9}), 170), M4 = new T.Matrix4(), pc = ['#ff8fb1', '#ffd166', '#ffffff', '#c7a7f5', '#ffb3c8'].map(c => new T.Color(c));
      for (let i = 0; i < 170; i++) { const t = rnd(), off = .45 + rnd() * 2.6, x = FA[0] + (FB[0] - FA[0]) * t + fpx * off, z = FA[1] + (FB[1] - FA[1]) * t + fpz * off; M4.makeRotationY(97.5*t).setPosition(x, .016, z); petals.setMatrixAt(i, M4); petals.setColorAt(i, pc[i % 5]); }
      petals.frustumCulled = false; petals.userData.flat = true; petals.userData.noLine = true; grp.add(petals);
    }
    const hide = grp.children.filter(m=>!m.isInstancedMesh), border=[];
    const colliders = [];
    const pick = [];   // {kind,id,obj,pos,r}
    // V2: 葉っぱの 色を 木ごとに すこし かえる
    const LEAVES = V2 ? [['#5fae62', '#4f9d5a'], ['#6dbb6f', '#58a860'], ['#7cc46e', '#62ad5c'], ['#68b25c', '#4e9550']].map(([a, b]) => [std(a), std(b)]) : null;
    const canopy=[], sakura=[std('#f7c6d6'),std('#f2b0c6')];
    function sight(p,cam){
      const dx=cam.x-p.x,dz=cam.z-p.z,len=Math.hypot(dx,dz)||1;
      for(const t of canopy){
        const x=t.position.x-p.x,z=t.position.z-p.z,u=(dx*x+dz*z)/len;
        const side=Math.abs(dx*z-dz*x)/len;
        const art=t.userData.wood;
        if(art?.userData.painted && !t.userData.woodSwitched){
          t.userData.woodSwitched=true;
          for(const mesh of t.children)if(mesh!==t.userData.fruit)mesh.visible=false;
        }
        const scale=t.scale.x;
        const ceiling=art?.userData.painted?art.userData.height:3.6*scale;
        const blocked=u>.06&&u<len+.63&&side<1.39*scale+.22&&p.y+.53+(cam.y-.53)*u/len<ceiling;
        t.visible=!blocked;
        if(art){art.visible=!blocked;faceStoryTree(art,cam);}
      }
    }
    const treeBall = new T.SphereGeometry(1,13,10), branchGeo=new T.CylinderGeometry(.075,.134,.92,7);
    let treeIndex=0;
    const tree = (x, z, s = 1, apples, lf = M.leaf, lf2 = M.leaf2) => {
      if (V2) { s *= .8 + rnd() * .5; if (lf === M.leaf) [lf, lf2] = LEAVES[Math.floor(rnd() * LEAVES.length)]; }
      const t = new T.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); if (V2) t.rotation.y = rnd() * 6.28; grp.add(t);
      canopy.push(t);
      add(new T.CylinderGeometry(.18, .26, 1.6, 10), M.trunk, 0, .8, 0, t);
      const kind=treeIndex++%3;
      if(V2){
        const l=add(branchGeo,M.trunk,.36,1.13,.06,t);l.rotation.z=-.74;
        const q=add(branchGeo,M.trunk,-.33,1.16,-.06,t);q.rotation.z=.66;
        const c0=add(treeBall,lf,0,2.26+(kind===2?.24:0),-.05,t);c0.scale.set(.88,kind===2?1.16:.83,.80);
        for(const [x,y,z,k,m] of [[-.65,1.85,.06,.67,lf2],[.62,1.82,.12,.76,lf2],[-.16,1.78,.61,.64,lf],[.34,2.28,-.38,.57,lf],[-.42,2.33,-.4,.52,lf]]){
          const c=add(treeBall,m,x,y,z,t);c.scale.set(k*(kind===1?1.17:1),k*(kind===2?1.13:.86),k*.94);
        }
      }else{
        add(new T.SphereGeometry(1.05,18,14),lf,0,2.05,0,t);
        add(new T.SphereGeometry(.75,16,12),lf2,.55,1.75,.25,t);
        add(new T.SphereGeometry(.7,16,12),lf,-.5,1.8,-.2,t);
      }
      colliders.push({x, z, r: .55 * s});
      if (V2) tuftAt(x, z, 6, .35 * s, .95 * s);
      if (apples) { const ap = new T.Group(); t.add(ap); [[.5, 1.7, .75], [-.55, 2.1, .6], [.2, 2.55, .7], [-.3, 1.55, .8]].forEach(p => add(new T.SphereGeometry(.12, 12, 10), M.apple, ...p, ap)); t.userData.fruit = ap; }
      if(V2 && g.StoryForest){
        const blossom=lf===sakura[0];
        const height=s*(blossom?3.51:apples?3.66:3.74+(kind===2?.40:0));
        const width=height*(kind===1?.75:.64);
        t.userData.wood=storyTree(T,grp,{x,z,height,width,variant:blossom?2:kind%2,flip:kind===1});
      }
      return t;
    };
    if (!V2) {
      // まわりの森(ここから外へは行かない)
      for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28 + rnd() * .1, d = 21 + rnd() * 3; if (Math.abs(Math.cos(a) * d) < 3 && Math.sin(a) > 0) continue; tree(Math.cos(a) * d, Math.sin(a) * d, 1.1 + rnd() * .5); }
      [[-4.65, 3.6], [5, 8], [-8.76, -3], [12, 4], [-3, -12], [4, -14], [-15, 6], [14, -12]].forEach(([x, z]) => tree(x, z, .9 + rnd() * .3));
      // 森を こく: 外がわに もう ひとわ(歩ける所の 外。おうちの うしろは あける)
      for (let i = 0; i < 22; i++) { const a = (i + .5) / 22 * 6.28 + rnd() * .12, d = 25 + rnd() * 3; if (Math.abs(Math.cos(a) * d) < 4 && Math.sin(a) > 0) continue; tree(Math.cos(a) * d, Math.sin(a) * d, 1.3 + rnd() * .5); }
    } else {
      // まわりの森: 木を まとめて 描く(かるい)。間かく・大きさ・向き・色を ばらす。外ほど こく して 森の かべに する
      const wood = (list, cast) => {
        list.forEach(([x,z,s,d])=>border.push([x,z,s,d*11]));
        const n = list.length, trunk = new T.CylinderGeometry(.18, .26, 1.6, 9).translate(0, .8, 0), ball = new T.SphereGeometry(1, 14, 10);
        const tI = new T.InstancedMesh(trunk, std('#8f6442'), n), aI = new T.InstancedMesh(ball, std('#ffffff'), n * 2), bI = new T.InstancedMesh(ball, std('#ffffff'), n);
        const M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), V = new T.Vector3(), Y = new T.Vector3(0, 1, 0), c = new T.Color();
        const put = (im, i, x, z, yaw, s, ox, oy, oz, r) => { V.set(ox, oy, oz).applyAxisAngle(Y, yaw).multiplyScalar(s).add(new T.Vector3(x, 0, z)); Q.setFromAxisAngle(Y, yaw); S.setScalar(r * s); M4.compose(V, Q, S); im.setMatrixAt(i, M4); };
        list.forEach(([x, z, s, deep], i) => {
          const yaw = rnd() * 6.28, h = rnd();
          put(tI, i, x, z, yaw, s, 0, 0, 0, 1);
          put(aI, i * 2, x, z, yaw, s, 0, 2.05, 0, 1.05); put(aI, i * 2 + 1, x, z, yaw, s, -.5, 1.8, -.2, .7); put(bI, i, x, z, yaw, s, .55, 1.75, .25, .75);
          // 色: おくほど すこし こく、木ごとに すこし ちがう
          const cs = T.SRGBColorSpace || 'srgb', hh = .3 + h * .06, ss = .35 + h * .12, ll = .56 - deep * .12 - h * .05;
          c.setHSL(hh, ss, ll, cs); aI.setColorAt(i * 2, c); aI.setColorAt(i * 2 + 1, c); c.setHSL(hh + .01, ss, ll - .06, cs); bI.setColorAt(i, c);
        });
        [tI, aI, bI].forEach(im => { hide.push(im); im.frustumCulled = false; if (!cast) im.userData.noCast = true; grp.add(im); });
      };
      const ring = (n, d0, d1, s0, s1, gapX, jit) => { const out = []; for (let i = 0; i < n; i++) { const a = (i + .5 + (rnd() - .5) * jit) / n * 6.283, d = d0 + rnd() * (d1 - d0), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < gapX && z > 0) continue; out.push([x, z, s0 + rnd() * (s1 - s0), (d - 20) / 14]); } return out; };
      const near = ring(38, 20.6, 23.6, 1.05, 1.55, 3, .8);
      near.forEach(([x, z, sc]) => tuftAt(x, z, 4, .4 * sc, 1.1 * sc));
      wood(near, true);
      wood([...ring(36, 24.2, 27.8, 1.3, 1.85, 4, .9), ...ring(46, 28.2, 32.5, 1.55, 2.2, 5, .9)], false);   // おくは かげを おとさない(かるく)
      // ひろばの 木は 組で: 木 + 岩 + 草(ならびも ばらす)
      [[-4.65, 3.6], [5, 8], [-8.76, -3], [12, 4], [-3, -12], [4, -14], [-15, 6], [14, -12]].forEach(([x, z], i) => {
        const jx = x + (rnd() - .5) * 1.2, jz = z + (rnd() - .5) * 1.2; tree(jx, jz, .95 + rnd() * .2);
        if (i % 2 === 0) { const a = rnd() * 6.28, r = add(new T.DodecahedronGeometry(.32 + rnd() * .18, 0), M.rock, jx + Math.cos(a) * 1.15, .16, jz + Math.sin(a) * 1.15); r.scale.y = .65; r.rotation.y = rnd() * 3; tuftAt(r.position.x, r.position.z, 3, .25, .6); }
      });
    }
    // さくらの いっかく(みぎおく): まるい木を ピンクに
    [[12.6, 12.4, 1.05], [15.4, 10.2, .95], [15.9, 14.6, 1.15]].forEach(([x, z, sc]) => tree(x, z, sc, false, sakura[0], sakura[1]));
    // 池
    const shore=flat(add(new T.RingGeometry(2.88,3.17,48),std('#9baa77'),9,.014,-5));shore.userData.noLine=true;shore.userData.noCast=true;
    const sand=flat(add(new T.RingGeometry(2.87,3.04,48),std('#c1b16f'),9,.016,-5));sand.userData.noLine=true;sand.userData.noCast=true;
    const pond = flat(add(new T.CircleGeometry(3, 36), M.water, 9, .02, -5));
    if(V2){
      // 絵本の池：平面1枚の上に、水底の色・ゆれる反射・岸の明るい縁を描く。
      pond.material=new T.ShaderMaterial({
        uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{time:{value:0}}]),fog:true,
        vertexShader:`varying vec2 coord;
          #include <fog_pars_vertex>
          void main(){coord=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          }`,
        fragmentShader:`uniform float time;varying vec2 coord;
          #include <fog_pars_fragment>
          void main(){
            vec2 p=coord-.5;
            float rim=smoothstep(.24,.515,length(p)+.009*sin(30.*atan(p.y,p.x)));
            vec3 c=mix(vec3(.046,.235,.254),vec3(.28,.51,.33),rim);
            float sky=smoothstep(.16,.81,coord.y)*smoothstep(.04,.52,1.-abs(coord.x-.48)*1.64);
            c+=sky*vec3(.025,.088,.091)*(1.-rim*.75);
            float a=sin(p.x*34.+sin(p.y*13.+time*.61)*1.2+time*.73);
            float b=sin(p.y*41.+sin(p.x*19.-time*.36)+time*.57);
            float ca=smoothstep(.70,.999,a*b);
            float stripe=smoothstep(.83,.996,sin(p.y*92.+sin(p.x*27.+time)*.76));
            float streak=smoothstep(.64,.91,sin(p.x*36.-time*.97+sin(p.y*15.)*3.));
            c+=ca*vec3(.13,.19,.12)*(.6+.4*rim);
            c+=stripe*streak*(1.-rim)*vec3(.104,.158,.15);
            float edge=smoothstep(.477,.505,length(p))*(1.-smoothstep(.501,.519,length(p)));
            c+=edge*vec3(.12,.16,.088)*(.53+.47*sin(atan(p.y,p.x)*25.-time*.67));
            gl_FragColor=vec4(c,1.);
            #include <tonemapping_fragment>
            #include <encodings_fragment>
            #include <fog_fragment>
          }`
      });
      pond.userData.noLine=true;
    }
    [[8, -4], [10.2, -6], [9.3, -3.4]].forEach(([x, z]) => flat(add(new T.CircleGeometry(.32, 14, .4, 5.6), std('#6fbf73'), x, .03, z)));
    colliders.push({x: 9, z: -5, r: 3.1});
    if (V2) for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28 + rnd() * .2; if (rnd() < .35) continue; tuftAt(9 + Math.cos(a) * 3.35, -5 + Math.sin(a) * 3.35, 3, 0, .35); }
    if (V2) {
      // 絵本の池。岸の砂利と低い花は既存の当たり判定の内側に置く。
      const rockG=new T.SphereGeometry(.30,8,5), colors=['#b7b7a7','#d8c6a7','#a1b3a6'].map(c=>std(c));
      for(let j=0;j<14;j++){
        const a=j*2.389+1.1, r=2.87+(j%4)*.038;
        const pebble=add(rockG,colors[j%3],9+Math.cos(a)*r,.04,-5+Math.sin(a)*r);
        pebble.scale.set(1.2,.42,.76);pebble.rotation.y=-a;
      }
      const cream=std('#ffe6a6'), blush=std('#ec9eae'), leaf=std('#819e63');
      for(const [x,z,k] of [[8,-4,1],[10.2,-6,1.25],[9.3,-3.4,.8]]){
        const pad=add(new T.SphereGeometry(.27,10,6),leaf,x,.043,z);pad.scale.set(1.18,.18,1);
        for(let j=0;j<5;j++){
          const a=j*1.256;
          const f=add(new T.SphereGeometry(.09,8,6),blush,x+Math.cos(a)*.093*k,.122,z+Math.sin(a)*.093*k);
          f.scale.set(.80,1.16,.73);f.rotation.z=Math.cos(a)*.36;
        }
        add(new T.SphereGeometry(.062,8,6),cream,x,.16,z);
      }
      // 遊び場への帰り道を示す、丸太と木の板のちいさな目印。
      const ore=std('#987153'), mark=std('#efcf92'), deep=std('#7b5441');
      [[-2.15,11.85,1.12,1.05],[2.4,11.55,.91,-.3]].forEach(([x,z,h,yaw])=>{
        const base=new T.Group();base.position.set(x,0,z);base.rotation.y=yaw;grp.add(base);
        add(new T.CylinderGeometry(.068,.092,h,8),ore,0,h/2,0,base);
        const board=add(new T.BoxGeometry(.52,.29,.085),mark,0,h,.02,base);board.rotation.z=.1;
        add(new T.SphereGeometry(.039,8,5),deep,-.17,h+.016,.072,base);
        const deco=add(new T.SphereGeometry(.08,8,6),std('#779965'),.08,h,.072,base);deco.scale.set(.65,1.35,.25);deco.rotation.z=.83;
      });
    }
    // Labels and props sit beside the paths, outside the walking line.
    const scenery = new T.Group(); grp.add(scenery);
    let sceneryLoaded = false;
    let sceneryWait = Promise.resolve();
    function showScenery() {
      if (sceneryLoaded || !g.Scenery) return sceneryWait;
      sceneryLoaded = true;
      const waits = [], place = (name, options) => { const q = g.Scenery.place(T, name, scenery, options); waits.push(q); return q; };
      function sign(x, z, yaw, text, color) {
        place('sign', {height: 1.6, x, z, yaw});
        const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
        const pen = canvas.getContext('2d');
        pen.beginPath();
        pen.moveTo(24,4);pen.lineTo(232,4);pen.quadraticCurveTo(252,4,252,24);pen.lineTo(252,40);
        pen.quadraticCurveTo(252,60,232,60);pen.lineTo(24,60);pen.quadraticCurveTo(4,60,4,40);pen.lineTo(4,24);pen.quadraticCurveTo(4,4,24,4);
        pen.fillStyle = '#fff3d4';pen.fill();pen.lineWidth=5;pen.strokeStyle='#b67a44';pen.stroke();
        pen.fillStyle = color; pen.font = 'bold 28px sans-serif'; pen.textAlign = 'center';
        pen.textBaseline = 'middle'; pen.fillText(text, 128, 32);
        const map = new T.CanvasTexture(canvas); map.encoding = T.sRGBEncoding;
        const label = new T.Sprite(new T.SpriteMaterial({map, depthWrite: false, toneMapped: false}));
        label.position.set(x, 1.83, z); label.scale.set(2, .5, 1); scenery.add(label);
      }
      sign(-1.85, 10.9, -.35, 'はなの こみち', '#963c54');
      sign(1.85, 10.9, .45, 'いけの ほとり', '#24636d');
      const bench = {width: 1.65, x: 7.6, z: -1.45, yaw: .22};
      place('bench', bench).then(model => {
        if (!model) return;
        const at = offset => new T.Vector3(
          bench.x + Math.sin(bench.yaw) * offset, 0, bench.z + Math.cos(bench.yaw) * offset);
        const seat = at(.045).setY(new T.Box3().setFromObject(model).max.y);
        colliders.push({x: bench.x, z: bench.z, r: .58});
        pick.push({kind: 'bench', obj: model, pos: at(1.1), seat, yaw: bench.yaw});
      });
      place('reeds', {height: .55, x: 10.7, z: -2.8});
      place('lily_small', {width: .65, x: 8.5, y: .045, z: -4.6});
      place('lily_small', {width: .48, x: 10.1, y: .045, z: -5.7, yaw: 1});
      nature(place);
      if (V2 && !(book && book.ready)) deep(place);
      return (sceneryWait = Promise.all(waits.map(q => q.catch(() => null))));
    }
    // 森の おく(歩けない所の いちばん 外): 写真っぽい 大きな 木は ここだけ。てまえの まるい木の うしろに かべとして
    function deep(place) {
      const dr = rng(57);
      for (let i = 0; i < 26; i++) {
        const a = (i + .5 + (dr() - .5) * .7) / 26 * 6.283, d = 31.5 + dr() * 4, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (Math.abs(x) < 6 && z > 0) continue;
        place(i % 2 ? 'nf_tree_broad2' : 'nf_tree_broad1', {height: 6.2 + dr() * 2.6, x, z, yaw: dr() * 6.28});
      }
      // ひろばの 木の 根もとに しだ・くさ(境目を かくす)
      [[-4.65, 3.6], [5, 8], [-8.76, -3], [12, 4], [-3, -12], [4, -14], [-15, 6], [14, -12], [-4, -4], [7, 12], [-13, -8]].forEach(([x, z], i) => {
        const a = dr() * 6.28; place(i % 3 === 1 ? 'nf_fern' : 'nf_tussock', {height: i % 3 === 1 ? .5 : .4, x: x + Math.cos(a) * .7, z: z + Math.sin(a) * .7, yaw: dr() * 6.28});
      });
    }
    // しぜんの そざい(FreeGame3DAssets, CC0)。よめない時は 今までの 絵のまま
    function nature(place) {
      const nr = rng(31);
      const solid = (x, z, r) => colliders.push({x, z, r});
      // まわりの森の ねもとに しだと くさ(木は 今までの まるい木。森の こさは build の 外がわの わで 出す)
      for (let i = 0; i < 16; i++) {
        const a = (i + .5) / 16 * 6.28 + nr() * .12, d = 18.9 + nr() * 1.2;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (Math.abs(x) < 4 && z > 0) continue;   // おうちの うしろは あけておく
        place(i % 3 === 0 ? 'nf_fern' : 'nf_tussock', {height: i % 3 === 0 ? .55 : .45, x, z, yaw: nr() * 6.28});
      }
      // はなの こみち: 道の ひだりわきに 花(みぎは おおきな道に ちかい)
      const A = [.3, 10], B = [-4.8, 4.5], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const px = (B[1] - A[1]) / L, pz = -(B[0] - A[0]) / L;   // ひだり がわ(おおきな道と はんたい)
      const kinds = ['nf_daisy', 'nf_tulip', 'nf_poppy', 'nf_lavender'], hs = [.34, .3, .36, .42];
      for (let k = 0; k < 14; k++) {
        const t = .08 + k / 13 * .92, off = .95 + (k % 3) * .35 + nr() * .2, j = (k * 3 + 1) % 4;
        place(kinds[j], {height: hs[j], x: A[0] + (B[0] - A[0]) * t + px * off, z: A[1] + (B[1] - A[1]) * t + pz * off, yaw: nr() * 6.28});
      }
      [[-4, 3.4], [-3.5, 4.4]].forEach(([x, z], i) => place('nf_sunflower', {height: .8 + i * .1, x, z, yaw: nr() * 6.28}));
      // さくらの いっかく(みぎおく)の 根もとの 花(さくらの 木は build で まるい木を ピンクに)
      [[13.4, 10.6, 0], [14.1, 11.7, 1], [12, 10.9, 2], [14.6, 12.9, 0], [11.6, 13.6, 1]].forEach(([x, z, j]) => place(['nf_tulip', 'nf_daisy', 'nf_poppy'][j], {height: .3, x, z, yaw: nr() * 6.28}));
      // まるたと きのこ(ひだりした): たおれた木の そばに きのこの むれ
      place('nf_log', {height: .3, x: -16.4, z: -7.6, yaw: 1.2}); solid(-16.95, -7.8, .55); solid(-15.85, -7.4, .55);   // ながさ 2.4
      place('nf_mushrooms', {height: .32, x: -15.6, z: -6.6, yaw: .4});
      place('nf_mushrooms', {height: .26, x: -17.2, z: -8.5, yaw: 2.2});
      place('nf_stump_moss', {height: .5, x: -15, z: -10.2}); solid(-15, -10.2, .5);
      place('nf_flyagaric', {height: .3, x: -14.3, z: -10.6, yaw: 1});
      place('nf_flyagaric', {height: .24, x: -15.7, z: -10.9, yaw: 3});
      place('nf_fern', {height: .6, x: -17.6, z: -6.2, yaw: 2});
      // みなみの くぼみ まるた(ながさ 1.9)
      place('nf_log_hollow', {height: .58, x: 1.6, z: -17.2, yaw: .3}); solid(1.6, -17.2, .8);
      place('nf_mushrooms', {height: .3, x: .4, z: -16.5, yaw: 1.5});
      place('nf_fern', {height: .55, x: 3, z: -17.9});
      // きりかぶ と いわ(ひくい ものだけ。まんなかの ひろい所には おかない)
      place('nf_stump', {height: .45, x: -9.3, z: 1.4, yaw: .6}); solid(-9.3, 1.4, .45);
      place('nf_rock_cobbles', {width: 1.2, x: 12.2, z: -6.7, yaw: .8});
      place('nf_rock_block', {height: 1.2, x: 17.2, z: -9.4, yaw: 2});
      place('nf_rock_oval', {width: .9, x: -6.8, z: 1.6, yaw: .5}); solid(-6.8, 1.6, .45);
    }
    // 岩
    [[-12, 10], [6, -9], [13, 1], [-8, -9], [-16, -2], [2, 4]].forEach(([x, z]) => {
      if (!V2) { const r = add(new T.DodecahedronGeometry(.6 + rnd() * .4, 0), M.rock, x, .3, z); r.scale.y = .7; r.rotation.y = rnd() * 3; colliders.push({x, z, r: .75}); return; }
      // V2: 大きさ 0.8〜1.3、向き ばらばら、小さい 岩と 草を そえて 組に する
      // Same RNG calls and collider for both cases: existing paths stay valid.
      const k=.8+rnd()*.5,sy=.62+rnd()*.2,sz=.85+rnd()*.3;
      const rx=rnd()*.4,ry=rnd()*6.28,rz=rnd()*.3,a=rnd()*6.28,radius=.26+rnd()*.12,rot=rnd()*6.28;
      if(x===2&&z===4)seedBed(T,grp);
      else{
        const r=add(new T.DodecahedronGeometry(.62*k,0),M.rock,x,.26*k,z);
        r.scale.set(1,sy,sz);r.rotation.set(rx,ry,rz);
        const r2=add(new T.DodecahedronGeometry(radius,0),M.rock,x+Math.cos(a)*.75*k,.1,z+Math.sin(a)*.75*k);
        r2.scale.y=.6;r2.rotation.y=rot;
        mossRock(T,r,.62*k);mossRock(T,r2,radius);
      }
      colliders.push({x, z, r: .75 * k}); tuftAt(x, z, 6, .55 * k, 1.1 * k);
    });
    // おうち(タップでかえる)
    const house = new T.Group(); house.position.set(HOUSE[0], 0, HOUSE[1] + 1.6); grp.add(house);
    // タップする家は同じ場所。木組み、丸窓、段をつけた屋根と花箱。
    const beam=std('#824439'), ledge=std('#af6140'), cream=std('#fff1bd');
    const glass=new T.MeshBasicMaterial({color:'#ffda84',toneMapped:false});
    const roofTone=std('#28635c'), eave=std('#4c9177');
    const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,house);
    box(3,2,2,std('#f7c787'),0,1,0);
    box(3.1,.17,2.12,beam,0,.12,0);
    for(const x of [-1.455,1.455])for(const z of [-1,1])box(.16,2,.16,beam,x,1,z);
    box(3.5,.17,2.68,beam,0,1.97,0);
    for(let i=0;i<5;i++){
      const top=2.5*(4-i)/5,bot=top+.56;
      const sh=add(new T.CylinderGeometry(top,bot,.36,4),i%2?roofTone:eave,0,2.13+.28*i,0,house);
      sh.rotation.y=Math.PI/4;sh.scale.z=.83;
    }
    box(.39,.95,.44,ledge,-.97,2.78,.24);box(.49,.16,.54,beam,-.97,3.21,.24);
    box(.92,1.11,.14,beam,0,.59,-1.02);
    add(new T.CircleGeometry(.46,24,0,Math.PI),beam,0,1.14,-1.09,house).rotation.y=Math.PI;
    box(.72,1.1,.12,ledge,0,.6,-1.065);
    add(new T.CircleGeometry(.36,24,0,Math.PI),ledge,0,1.14,-1.128,house).rotation.y=Math.PI;
    add(new T.SphereGeometry(.065,9,6),glass,-.24,.64,-1.15,house);
    for(const x of [-.955,.955]){
      add(new T.CircleGeometry(.267,20),glass,x,1.22,-1.033,house).rotation.y=Math.PI;
      add(new T.TorusGeometry(.284,.054,7,24),beam,x,1.22,-1.05,house);
      box(.04,.48,.042,beam,x,1.22,-1.055);box(.48,.042,.042,beam,x,1.22,-1.055);
      box(.78,.175,.245,ledge,x,.75,-1.12);box(.82,.055,.26,cream,x,.84,-1.12);
      wildflowers(T,house,[-1,0,1].map(j=>[x+j*.21,-1.17,true,j?'#e66e7c':'#ffdd81',j?.51:.62,.85,Math.PI]));
    }
    { // A forest exit is not the player's separate secret base.
      const tag=document.createElement('canvas');tag.width=256;tag.height=74;
      const ctx=tag.getContext('2d');
      ctx.fillStyle='#ffe8b1';ctx.fillRect(0,0,256,74);
      ctx.strokeStyle='#a07143';ctx.lineWidth=7;ctx.strokeRect(3,3,250,68);
      ctx.fillStyle='#395951';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('おうちへ',128,37);
      const map=new T.CanvasTexture(tag);map.encoding=T.sRGBEncoding;
      add(new T.PlaneGeometry(1.12,.31),new T.MeshBasicMaterial({map,toneMapped:false}),0,1.53,-1.105,house).rotation.y=Math.PI;
    }
    colliders.push({x: HOUSE[0], z: HOUSE[1] + 1.6, r: 1.9});
    pick.push({kind: 'house', id: 'house', obj: house, pos: new T.Vector3(HOUSE[0], 0, HOUSE[1] - .9), r: 1});

    // 見つけられるもの
    const spots = [];
    const spot = (kind, id, x, z, obj, r = .6) => { const s = {kind: 'spot', item: kind, id, obj, pos: new T.Vector3(x, 0, z), r}; spots.push(s); pick.push(s); return s; };
    [[-4, -4], [7, 12], [-13, -8]].forEach(([x, z], i) => { const t = tree(x, z, 1.1, true); spot('apple', 'apple' + i, x, z, t, 1.1); });
    [[-7, 9], [3, -6], [11, -12], [-15, 2], [15, 7]].forEach(([x, z], i) => {
      const b = new T.Group(); b.position.set(x, 0, z); grp.add(b);
      const fr=new T.Group();b.add(fr);Wonders.berries(T,b,fr);
      b.userData.fruit = fr; colliders.push({x, z, r: .55}); spot('berry', 'berry' + i, x, z, b, .9);
    });
    [[-5.6, 3.2], [4.2, 7.1], [-9.2, -2.2], [-2.4, -10.6], [12.8, 3]].forEach(([x, z], i) => {
      const m = new T.Group(); m.position.set(x, 0, z); grp.add(m);
      add(new T.CylinderGeometry(.06, .08, .22, 10), M.stem, 0, .11, 0, m);
      const cap = add(new T.SphereGeometry(.2, 16, 10, 0, 6.29, 0, 1.6), M.cap, 0, .2, 0, m); cap.scale.y = .8;
      [[.08, .3, .1], [-.1, .32, .04], [0, .35, -.1]].forEach(p => add(new T.SphereGeometry(.03, 8, 6), M.dot, ...p, m));
      spot('mushroom', 'mush' + i, x, z, m, .5);
    });
    [[-2, 8], [6, 2], [-11, 4], [1, -3], [-6, -14], [16, -4]].forEach(([x, z], i) => {
      const f = new T.Group(); f.position.set(x, 0, z); grp.add(f);
      const cols = ['#ff8fb1', '#ffd166', '#a78bfa', '#ffffff'];
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26, d = .18 + (k % 2) * .12;
        add(new T.CylinderGeometry(.015, .015, .3, 5), std('#5fae57'), Math.cos(a) * d, .15, Math.sin(a) * d, f);
        const h = add(new T.SphereGeometry(.07, 10, 8), std(cols[(i + k) % 4]), Math.cos(a) * d, .32, Math.sin(a) * d, f); h.scale.y = .55;
      }
      spot('flower', 'flower' + i, x, z, f, .6);
      if (g.Scenery) {
        const stem = f.children.slice();
        const color = ['red', 'yellow', 'purple'][i % 3];
        const cluster = new T.Group();
        // The existing pick group still hides and respawns the collectible.
        Promise.all([[-.24, -.13], [.21, .08], [0, .23]].map(([dx, dz], j) =>
          g.Scenery.place(T, 'flower_' + color + 'A', cluster, {height: .38 + j * .06, x: dx, z: dz, yaw: j * 1.7})
        )).then(models => {
          if (!models.every(Boolean)) return;
          f.remove(...stem);
          f.add(cluster);
        });
      }
    });
    [[5.6, -8.4], [-16, -4.5], [12, 1.2]].forEach(([x, z], i) => {
      const s = new T.Group(); s.position.set(x, 0, z); grp.add(s);
      const c = add(new T.OctahedronGeometry(.2, 0), new T.MeshStandardMaterial({color: '#9be7ff', roughness: .1, emissive: '#7fd8ff', emissiveIntensity: .45}), 0, .3, 0, s); c.scale.y = 1.4;
      s.userData.spin = c; spot('stone', 'stone' + i, x, z, s, .5);
    });
    // たからばこ(1日1回)
    const chest = new T.Group(); chest.position.set(-13, 0, -12.5); grp.add(chest);
    flat(add(new T.CircleGeometry(1.4, 24), std('#b8dd9c'), 0, .01, 0, chest));
    add(new T.BoxGeometry(1, .55, .7), std('#a66a3c', .6), 0, .28, 0, chest);
    const lid = new T.Group(); lid.position.set(0, .55, -.35); chest.add(lid);
    const lidm = add(new T.CylinderGeometry(.35, .35, 1, 16, 1, false, 0, Math.PI), std('#b8774a', .6), 0, 0, .35, lid); lidm.rotation.z = Math.PI / 2;
    add(new T.BoxGeometry(1.04, .1, .74), std('#f2c14e', .3), 0, .3, 0, chest);
    const glow = add(new T.SphereGeometry(.25, 12, 10), new T.MeshBasicMaterial({color: '#fff3b0', transparent: true, opacity: 0}), 0, .7, 0, chest);
    colliders.push({x: -13, z: -12.5, r: .7});
    const chestPick = {kind: 'chest', id: 'chest', obj: chest, pos: new T.Vector3(-13, 0, -11.5), r: .9, lid, glow};
    pick.push(chestPick);

    // ふわっこ
    const critters = [];
    const fcols = ['#fffaf0', '#ffe3ef', '#e6f4ff'];
    for (let i = 0; i < 3; i++) {
      const c = new T.Group(); grp.add(c);
      const body = add(new T.SphereGeometry(.26, 18, 14), std(fcols[i], 1), 0, .28, 0, c);
      if(V2){
        body.scale.set(1.15,.84,.99);
        const puff=new T.SphereGeometry(.13,10,7), coat=std(fcols[i],1);
        for(const q of [-1,1]){
          const toe=add(puff,coat,q*.145,.12,.10,c);toe.scale.set(.83,.58,1.03);
          const ear=add(puff,coat,q*.17,.42,-.034,c);ear.scale.set(.82,.95,.65);
          const cheek=add(puff,std('#efb8b3'),q*.17,.27,.192,c);cheek.scale.set(.39,.22,.19);
        }
        add(new T.SphereGeometry(.055,8,6),coat,0,.236,-.23,c);
      }
      [-1, 1].forEach(s => { add(new T.SphereGeometry(.035, 8, 6), std('#2a1d18', .3), s * .09, .33, .23, c); });
      [-1, 1].forEach(s => { const a = add(new T.CylinderGeometry(.012, .012, .22, 5), std('#c9a77e'), s * .1, .58, 0, c); a.rotation.z = -s * .4; add(new T.SphereGeometry(.04, 8, 6), std('#ffd166'), s * .16, .69, 0, c); });
      const a0 = i * 2.1;
      c.position.set(i===0?7.72:Math.cos(a0)*8,0,i===0?-1.52:Math.sin(a0)*8-2);
      const cr = {kind: 'critter', id: 'fluff' + i, obj: c, pos: c.position, r: .5, body, goal: c.position.clone(), wait: 0, tired: 0, flee: 0, t: rnd() * 10, gone: false};
      critters.push(cr); pick.push(cr);
    }
    if (V2) {
      // おうちの まわり と しぜんの そざいの 根もとにも 草
      [[-1.7, 16.6], [1.7, 16.6], [-1.6, 15.5], [1.6, 15.5]].forEach(([x, z]) => tuftAt(x, z, 4, .1, .5));
      [[-16.4, -7.6], [-15, -10.2], [1.6, -17.2], [-9.3, 1.4], [12.2, -6.7], [17.2, -9.4], [-6.8, 1.6], [-4, 3.4], [-3.5, 4.4]].forEach(([x, z]) => tuftAt(x, z, 5, .4, 1));
      const n = tufts.length, tg = meadowGrass(T), tm = new T.InstancedMesh(tg, new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}), n), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), c = new T.Color(), cs = T.SRGBColorSpace || 'srgb';
      tufts.forEach(([x, z], i) => { Q.setFromEuler(E.set((rnd() - .5) * .5, rnd() * 6.28, (rnd() - .5) * .5)); const k = .7 + rnd() * .8; S.set(k, k * (.8 + rnd() * .6), k); M4.compose(new T.Vector3(x, 0, z), Q, S); tm.setMatrixAt(i, M4); c.setHSL(.214 + rnd() * .073, .37 + rnd() * .13, .38 + rnd() * .14, cs); tm.setColorAt(i, c); });
      tm.frustumCulled = false; tm.userData.noCast = true; tm.userData.noLine = true; grp.add(tm);
    }
    if(V2) for(let i=0;i<4;i++)border.push([i*2-3,22+i%2,1.07,1.8]);
    const book=V2 && g.StoryForest && g.StoryForest.create(T,{parent:grp,hide,pts:border,field:true,areas:[{x:0,z:0,r:19}],paths:[]});
    return {group: grp, book, sight, showScenery, pick, spots, critters, chest: chestPick, colliders, house, R, start: new T.Vector3(HOUSE[0], 0, HOUSE[1] - .2), pond};
  }

  // 円のじゃまものから押し出す
  function push(p, colliders, r = .35) {
    for (const c of colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m) { const k = d < 1e-4 ? 1 : m / d; p.x = c.x + (d < 1e-4 ? m : dx * k); p.z = c.z + dz * (d < 1e-4 ? 0 : k); }
    }
    const d = Math.hypot(p.x, p.z);
    if (d > R) { p.x *= R / d; p.z *= R / d; }
  }

  // 生える・にげるなど毎フレームの動き
  function update(F, dt, ctx) {
    const {now, avail, me, chasing} = ctx;
    if(F.pond.material.uniforms?.time) F.pond.material.uniforms.time.value=(now%120000)/1000;
    for (const s of F.spots) {
      const on = avail(s.id);
      if (s.obj.userData.fruit) s.obj.userData.fruit.visible = on; else s.obj.visible = on;
      if (s.obj.userData.spin) s.obj.userData.spin.rotation.y += dt * 1.5;
    }
    const ch = F.chest, ready = ctx.chestReady;
    ch.glow.material.opacity = ready ? .35 + .25 * Math.sin(now / 300) : 0;
    ch.lid.rotation.x += ((ch.open ? -1.6 : 0) - ch.lid.rotation.x) * Math.min(1, dt * 6);
    for (const c of F.critters) {
      c.obj.visible = avail(c.id); c.gone = !c.obj.visible;
      if (c.gone) continue;
      c.t += dt;
      const dx = c.pos.x - me.x, dz = c.pos.z - me.z, dist = Math.hypot(dx, dz);
      let speed = 0;
      if (chasing === c || dist < 2.6) {
        if (c.flee <= 0) c.tired = 0;
        c.flee = 1.5; c.tired += dt;
        speed = Math.max(1.1, 3.2 - c.tired * .9);  // はじめは速いけど、すぐ つかれる
        const a = Math.atan2(dz, dx) + Math.sin(c.t * 2) * .5;
        c.goal.set(c.pos.x + Math.cos(a) * 2, 0, c.pos.z + Math.sin(a) * 2);
      } else {
        c.flee -= dt; c.wait -= dt;
        if (c.wait <= 0) { const a = Math.random() * 6.28; c.goal.set(c.pos.x + Math.cos(a) * 3, 0, c.pos.z + Math.sin(a) * 3); c.wait = 2 + Math.random() * 3; }
        speed = c.pos.distanceTo(c.goal) > .2 ? .9 : 0;
      }
      if (speed > 0) {
        const vx = c.goal.x - c.pos.x, vz = c.goal.z - c.pos.z, l = Math.hypot(vx, vz) || 1;
        const x=c.pos.x,z=c.pos.z;
        c.pos.x += vx / l * speed * dt; c.pos.z += vz / l * speed * dt;
        push(c.pos, F.colliders, .3); keepDry(c.pos,x,z,.22,false);
        c.obj.rotation.y = Math.atan2(vx, vz);
      }
      c.body.position.y = .28 + (speed > 0 ? .18 * Math.abs(Math.sin(c.t * (speed > 1.5 ? 12 : 7))) : .02 * Math.sin(c.t * 3));
    }
  }
  g.Field = {bedTop,wildflowers,build, update, push, R, BROOK, brookPoint, storyTree, faceStoryTree, waterAt, lineWater, pathTo, keepDry, deckHeight};
})(typeof window !== 'undefined' ? window : globalThis);
