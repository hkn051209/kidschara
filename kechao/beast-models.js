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
    const bones={};sc.traverse(o=>{if(o.isBone)bones[o.name]=o;});
    const offsets=new Map(),axis=new T.Vector3(),spin=new T.Quaternion();
    function turn(name,x,y,z){
      const j=bones[name]||bones[name.replace(/\./g,'')];if(!j)return;
      if(!offsets.has(j))offsets.set(j,j.quaternion.clone());
      const a=Math.hypot(x,y,z);if(a>0)j.quaternion.multiply(spin.setFromAxisAngle(axis.set(x,y,z).multiplyScalar(1/a),a));
    }
    function huntPose(phase,age,hit,dt){
      const winding=phase.startsWith('wind-'),water=phase==='water';
      const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
      const t=Math.max(0,age);
      const wind=winding?ease(clamp(t/.65)):water?1-ease(clamp(t/.16)):0;
      const push=water?Math.sin(Math.PI*clamp(t/.45))**.72:0;
      const slump=phase==='open'?ease(clamp(t/.27))*(.61+.39*Math.exp(-t*2)):0;
      const r=clamp(hit/.59),flinch=r*(.87+.50*Math.sin((1-r)*17));
      const breathe=.055*Math.sin(performance.now()*.0032);
      turn('Head',breathe-.32*wind+.36*push-.32*flinch,.29*slump+.12*wind-.33*flinch,.18*flinch);
      turn('Body',-.051*wind+.075*push-.08*flinch,.088*flinch,.065*slump);
      for(const k of ['R','L']){
        const sign=k==='R'?1:-1,q=winding?Math.sin(Math.PI*clamp((t-(sign>0?.13:.46))/.44)):0;
        turn('Fore.'+k,.22*wind-.24*push+.13*flinch-.43*q,sign*.16*wind,sign*(.12*wind+.10*push-.19*q));
        turn('Fore.'+k+'.Foot',-.16*wind+.21*push+.23*q,0,-sign*(.05*wind+.07*flinch));
      }
      for(let i=1;i<=5;i++){
        const wriggle=Math.sin(t*8-i*.77);
        turn('Tail0'+i,.065*Math.sin(t*5-i*.5)*wind,(wriggle*(.20*push+.075*wind+.05)+.085*wind-.14*flinch)*(.67+i*.05),0);
      }
    }
    // Rest offsets are restored before the next authored clip, so idle and hit
    // gestures never accumulate. Each family flexes its own linked parts.
    function trailPose(state,time,flash,dt,walking,open){
      const ramp=q=>Math.min(1,Math.max(0,q)),wave=(speed=1,lag=0)=>Math.sin(clock*speed+lag);
      const wind=/^wind/.test(state),step=/^(lunge|tackle|charge|spin|jump|stomp)$/.test(state);
      const safe=/^(land|tired|dizzy|weary|flinch)$/.test(state);
      if(state==='down'||state==='friend')return;
      if(id==='tobariwani'){
        huntPose(wind?'wind-line':step?'water':safe?'open':'idle',time,flash*.53,dt);return;
      }
      clock+=Math.min(.12,dt);
      const brace=wind?ramp(time/.58):0,push=step?Math.sin(Math.PI*ramp(time/.52)):0;
      const hit=ramp(flash),ease=safe?.68+.23*wave(4.5):open?.19:0;
      if(id==='mizukagami'){
        // The fins fan before a wake and fold in when it glides. The front
        // raises noticeably on landing: a readable window, not a glued-on
        // ball or a prop standing in for breathing.
        const bath=state==='windlunge'?ramp(time/.72):0,skate=state==='lunge'?push:0;
        const tip=safe?Math.sin(ramp(time/.87)*Math.PI):0;
        turn('Disc',-.32*bath+.20*skate-.31*tip+.12*hit,
          .17*skate*wave(8),.073*wave(4.2)+.11*hit);
        for(const k of ['R','L']){
          const si=k==='R'?1:-1;
          turn('Wing.'+k,-.36*bath+.21*skate-.18*tip,si*.24*skate,
            si*(.11*wave(5)+.54*bath-.38*skate+.21*tip));
          turn('Tip.'+k,-.2*bath,.07*wave(5.2),si*(.16*bath+.15*tip));
        }
        for(let i=0;i<=5;i++)turn('Tail'+i,.083*tip,(.066+.27*bath+.17*skate)*wave(5+i*.43,-i*.61),.043*bath);
        return;
      }
      if(id==='marunokogai'){
        const tuck=state==='windspin'?ramp(time/.65):0;
        const release=safe?.64+.17*wave(5.3):0;
        turn('Crawl',.03*wave(3.8)-.12*tuck,0,.14*push);
        turn('Saw',.095*hit-.19*release,.31*tuck+.18*push,.27*tuck-.17*release);
        turn('Neck',.49*tuck-.39*release+.16*hit,.09*wave(4),.03*wave(4.1));
        for(const k of ['R','L']){
          const si=k==='R'?1:-1;
          turn('Periscope.'+k,.47*tuck-.19*release+.06*wave(8,si),si*.15*tuck,si*(.12+.19*release));
          turn('Feeler.'+k,-.15*tuck+.18*release,si*.04*wave(3.8),si*(.051*wave(6.2)+.13*hit));
        }
        turn('Tail',-.14*release,.20*wave(4)+.26*tuck,.09*push);
        return;
      }
      const twitch=wave(3.26)*.037+.25*hit+.16*ease-.22*brace+.21*push;
      const flick=.18*wave(2.42)+.25*brace+.22*hit;
      const pulse=.018*wave(3)+.051*hit-.047*brace+.03*push;
      turn('Body',pulse,0,.042*wave(2.72)*ease);turn('Breast',pulse*1.42,0,0);turn('Hearth',pulse*.44,0,0);
      turn('Crown',twitch,.044*wave(2.62),-.08*hit);
      turn('Head',twitch,.037*wave(2.7),-.10*hit);
      turn('Neck',twitch*.67,.076*wave(2.7),-.055*hit);
      turn('Heart',pulse,.045*wave(2.6),-.06*hit);
      turn('Disc',pulse,.035*wave(2.33),.06*wave(4.72)+.09*hit);
      turn('Saw',.32*brace+push*.42,0,.13*hit);
      turn('Canopy',-.12*brace,.095*wave(2.3),.12*hit);
      turn('Tail',flick*.35,flick,.035*wave(4.3));
      for(const key of ['R','L']){
        const sign=key==='R'?1:-1,tick=wave(6.3,sign);
        turn('Ear.'+key,-.13*brace+.063*tick,.04*sign*tick,sign*(flick*.53+.13*hit));
        turn('Fore.'+key,sign*.15*brace+.17*hit+.04*push,0,sign*.05*brace);
        turn('Wing.'+key,0,.08*tick,sign*(.082*wave(5.6)+.19*brace-.17*push));
        turn('Tip.'+key,0,.069*tick,sign*flick*.6);
        turn('Periscope.'+key,-.19*brace+.1*tick,.16*sign*tick,sign*flick*.25);
        turn('Feeler.'+key,.25*brace+.069*tick,sign*.14*wave(4.3),sign*.14*hit);
        for(let j=0;j<3;j++)turn('Elbow_'+j+key,.14*brace,.026*wave(4.1,j),.06*sign*hit);
      }
      for(let j=0;j<=5;j++){
        const v=wave(5.9,-j*.65)*(.046+.046*brace+.087*push);
        turn('Tail0'+j,.023*wave(2.6,j*.42),v,.023*ease);
        turn('Tail'+j,.025*wave(2.9,j*.63),v,.014*ease);
      }
    }
    let clock=Math.random()*5;
    function pose(mode,dt){
      for(const [bone,q] of offsets)bone.quaternion.copy(q);offsets.clear();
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
    return {beast:true,root,body,stars,shield,legs:[],eyes:[],brows:[],dizzy:[],hit:hits,mats:[],pose,huntPose,trailPose,feedback,clipNames:Object.keys(actions),
      release(){mix.stopAllAction();mix.uncacheRoot(sc);for(const m of allMats)m.dispose();for(const sk of skins)sk.dispose?.();geo.dispose();material.dispose();if(shield){shield.geometry.dispose();shield.material.dispose()}}};
  }
  g.ForestBeasts={ids,load,ready,make};
})(window);
