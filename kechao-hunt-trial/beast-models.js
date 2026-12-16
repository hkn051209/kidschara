/* The three original forest wildlife creatures are 3D meshes, not flat billboards. */
(function(g){
  const ids=g.ForestRoster.assets, entries=new Map(), queue=[];
  const swaps=g.ForestAssetOverrides||{};
  let inflight=0;
  function override(id){return swaps[id]&&typeof swaps[id]==='object'?swaps[id]:{};}
  function pump(){
    while(inflight<3&&queue.length){
      const {T,id,e,done}=queue.shift(), opt=override(id);
      inflight++;
      const base='characters/beasts/'+id+'.glb?v=forest20-20261215';
      const src=typeof opt.src==='string' && /^characters\/beasts\/[\w-]+\.glb$/.test(opt.src)?opt.src+'?v=forest20-20261215':base;
      function read(url){return new Promise((ok,no)=>new T.GLTFLoader().load(url,ok,undefined,no));}
      read(src).catch(err=>{if(src!==base){e.fallback=true;return read(base)}throw err})
        .then(gl=>{e.asset=gl;done(gl);},()=>{e.retry=Date.now()+5000;done(null);})
        .finally(()=>{inflight--;pump();});
    }
  }
  function load(T, requested=ids){
    if(!T.GLTFLoader)return Promise.resolve([]);
    const out=[...new Set(requested)].filter(id=>ids.includes(id)).map(id=>{
      const prior=entries.get(id);
      if(prior&&(!prior.retry||prior.retry>Date.now()))return prior.promise;
      const e={asset:null};entries.set(id,e);
      e.promise=new Promise(done=>queue.push({T,id,e,done}));
      return e.promise;
    });
    pump();return Promise.all(out);
  }
  function ready(id){return !!entries.get(id)?.asset;}
  function cloneSkinned(T,src){
    const clone=src.clone(true),map=new Map(),pairs=[];
    (function pair(a,b){map.set(a,b);if(a.isSkinnedMesh)pairs.push([a,b]);a.children.forEach((c,i)=>pair(c,b.children[i]))})(src,clone);
    for(const [a,b] of pairs){
      b.skeleton=new T.Skeleton(a.skeleton.bones.map(o=>map.get(o)),a.skeleton.boneInverses.map(o=>o.clone()));
      b.bind(b.skeleton,a.bindMatrix);
    }
    return clone;
  }
  function make(T,id,D){
    const asset=entries.get(id)?.asset;if(!asset)return null;
    const sc=cloneSkinned(T,asset.scene),root=new T.Group(),body=new T.Group(),fit=new T.Group(),align=new T.Group();
    const activeOverride=!entries.get(id)?.fallback?override(id):{};
    align.rotation.y=(Number(activeOverride.yaw)||0)*Math.PI/180;
    const base=new Map(),allMats=new Set(),hits=[],skins=new Set();
    sc.traverse(o=>{
      if(!o.isMesh)return;
      function mat(m){
        if(base.has(m))return base.get(m);
        const n=m.clone();base.set(m,n);allMats.add(n);return n;
      }
      o.material=Array.isArray(o.material)?o.material.map(mat):mat(o.material);
      o.frustumCulled=false;o.userData.noLine=true;hits.push(o);
      if(o.isSkinnedMesh)skins.add(o.skeleton);
    });
    align.add(sc);fit.add(align);body.add(fit);root.add(body);root.name='NewBeast:'+id;
    const box=new T.Box3().setFromObject(fit),size=box.getSize(new T.Vector3());
    if(size.y<1e-5||!Number.isFinite(size.y))return null;
    const k=Math.min(D.height/size.y,D.length/Math.max(size.x,size.z));
    // Keep authored trunk origin: bounding boxes of long tails are asymmetric.
    align.position.y-=box.min.y;
    if(activeOverride.center===true){const c=box.getCenter(new T.Vector3());align.position.x-=c.x;align.position.z-=c.z;}
    fit.scale.setScalar(k);
    const emissive=[...allMats].filter(m=>m.emissive).map(m=>[m,m.emissive.clone(),m.emissiveIntensity]);
    const mix=new T.AnimationMixer(sc),actions={};
    for(const a of asset.animations||[]){
      const key=a.name.toLowerCase().replace(/[^a-z]/g,'');actions[key]=mix.clipAction(a);
      for(const [k,re] of Object.entries({idle:/idle|rest|breath/,walk:/walk|move|run|flight|crawl/,guard:/guard|attack|wind|roar/,cheer:/cheer|happy|victory/,down:/death|down|fall/}))if(!actions[k]&&re.test(key))actions[k]=actions[key];
    }
    let last=null;
    function pose(mode,dt){
      const a=actions[mode]||actions.idle||Object.values(actions)[0];
      if(a&&a!==last){last?.fadeOut(.15);a.reset().fadeIn(.15).play();last=a;}
      mix.update(Math.max(0,Math.min(.1,dt||0)));
      if(!a){const t=performance.now()/1000;align.rotation.x=mode==='guard'?.11:mode==='walk'?Math.sin(t*9)*.035:0;align.rotation.z=mode==='walk'?Math.sin(t*9)*.045:0;}
    }
    function feedback(phase,flash,slow,t){
      for(const [m,b,e] of emissive){
        m.emissive.copy(b);
        const gold=/stitch|glow|ember/i.test(m.name);
        if(gold&&id==='yorunui')m.emissiveIntensity=e*(phase==='guard'?1.4+Math.sin(t*12)*.37:1+Math.sin(t*3)*.12);
        if(flash>0){
          m.emissive.r+=flash*.55;m.emissive.g+=flash*.50;m.emissive.b+=flash*.43;
        } else if(slow) {m.emissive.r+=.14;m.emissive.b+=.19;}
      }
    }
    const stars=new T.Group();stars.position.y=size.y*k+.28;stars.visible=false;body.add(stars);
    const geo=new T.OctahedronGeometry(.11,0),material=new T.MeshBasicMaterial({color:'#ffe39c'});
    for(let i=0;i<4;i++){const m=new T.Mesh(geo,material);m.position.set(Math.sin(i*Math.PI/2)*.35,0,Math.cos(i*Math.PI/2)*.35);stars.add(m);}
    let shield=null;
    if(D.big&&D.moves.includes('shell')){shield=new T.Mesh(new T.SphereGeometry(D.r*1.2,24,14),new T.MeshBasicMaterial({color:'#dff6ff',transparent:true,opacity:.28,depthWrite:false}));shield.position.y=D.height*.44;shield.userData.noLine=true;shield.visible=false;body.add(shield);}
    pose('idle',0);
    return {beast:true,root,body,stars,shield,legs:[],eyes:[],brows:[],dizzy:[],hit:hits,mats:[],pose,feedback,clipNames:Object.keys(actions),
      release(){mix.stopAllAction();mix.uncacheRoot(sc);for(const m of allMats)m.dispose();for(const sk of skins)sk.dispose?.();geo.dispose();material.dispose();if(shield){shield.geometry.dispose();shield.material.dispose()}}};
  }
  g.ForestBeasts={ids,load,ready,make};
})(window);
