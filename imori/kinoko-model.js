/* One shared Blender model for wild and companion きのこのこ. No remote assets. */
(function(g){
  let asset=null, request=null;
  function load(T){
    if(request || !T.GLTFLoader)return request;
    request=new Promise((ok,bad)=>new T.GLTFLoader().load('characters/kinokonoko.glb?v=canopy-20261215',ok,undefined,bad))
      .then(gl=>{asset=gl;return gl})
      .catch(()=>null); // Keep the original in-game model if this file is missing.
    return request;
  }
  function cloneSkinned(T,src){
    const clone=src.clone(true),map=new Map(),pairs=[];
    (function walk(a,b){map.set(a,b);if(a.isSkinnedMesh)pairs.push([a,b]);for(let i=0;i<a.children.length;i++)walk(a.children[i],b.children[i])})(src,clone);
    for(const [a,b] of pairs){
      b.skeleton=new T.Skeleton(a.skeleton.bones.map(bone=>map.get(bone)),a.skeleton.boneInverses.map(m=>m.clone()));
      b.bind(b.skeleton,a.bindMatrix);
    }
    return clone;
  }
  function make(T,h){
    if(!asset){load(T);return null;}
    const sc=cloneSkinned(T,asset.scene),root=new T.Group(),body=new T.Group(),fit=new T.Group();
    const mats=new Set(),meshes=[],skins=new Set();
    sc.traverse(o=>{
      if(!o.isMesh)return;
      const clone=mt=>{const m=mt.clone();if(m.emissive)mats.add(m);return m};
      o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
      o.frustumCulled=false;o.userData.noLine=true;meshes.push(o);if(o.isSkinnedMesh)skins.add(o.skeleton);
    });
    root.name='KinokonokoShared';root.add(body);body.add(fit);fit.add(sc);
    fit.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(fit),size=new T.Vector3(),center=new T.Vector3();
    box.getSize(size);box.getCenter(center);const k=h/Math.max(size.y,1e-6);
    sc.position.set(-center.x,-box.min.y,-center.z);fit.scale.setScalar(k);
    const mix=new T.AnimationMixer(sc),actions={};
    for(const a of asset.animations||[])actions[a.name.toLowerCase()]=mix.clipAction(a);
    let last=null;
    function animate(mode,dt){
      const action=actions[mode]||actions.idle;
      if(action&&last!==action){if(last)last.fadeOut(.15);action.reset().fadeIn(.15).play();last=action}
      mix.update(Math.min(.1,Math.max(0,dt||0)));
    }
    const stars=new T.Group();stars.position.y=h*1.02;stars.visible=false;body.add(stars);
    const starGeo=new T.OctahedronGeometry(h*.055,0),starMat=new T.MeshBasicMaterial({color:'#ffdb6e'});
    for(let j=0;j<4;j++){
      const m=new T.Mesh(starGeo,starMat);m.position.set(Math.cos(j*Math.PI/2)*h*.34,0,Math.sin(j*Math.PI/2)*h*.34);stars.add(m);
    }
    animate('idle',0);
    return {root,body,stars,h,kind:'kinoko',kinokoGLB:true,mats:[...mats],legs:[],eyes:[],brows:[],dizzy:[],hit:meshes,animate,
      release(){mix.stopAllAction();mix.uncacheRoot(sc);for(const m of mats)m.dispose();for(const s of skins)s.dispose?.();starGeo.dispose();starMat.dispose()}};
  }
  g.ForestKinoko={load,make,ready:()=>!!asset};
})(window);
