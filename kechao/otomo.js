/* 森のおとも。セーブのキーは変えず、図鑑名と3Dモデルを森の生き物と共有。
 * 同じ種類でも、♥ がついた小さな個体は戦闘しない。好物を3回渡すと仲間。 */
(function (g) {
  const NEED = 3;
  // key: [forest roster key, food, habitat, helper, height, max length, waiting colour, ability]
  const rows = {
    usagi: ['kiramoko','berry','camp','flower',.80,1.18,'#e5bd65','おはなを みつけて ときどき はなびらも くれる'],
    ookami: ['ookami','bigberry','deep','alert',.92,1.34,'#745375','あいてが ちかづくと おしらせする'],
    sheep: ['sheep','flower','hana','heal',.78,1.05,'#fff2d6','ときどき ハートを 1つ もどしてくれる'],
    drop: ['drop','berry','river','shot',.62,1.24,'#76c2af','ちかくの あいてに 水の たまを とばす'],
    risu: ['risu','berry','sunnybank','acorn',.73,1.22,'#ea8f43','ちかくの あいてに どんぐりを なげる'],
    kinoko: ['kinoko','apple','shroom','slow',.84,1.3,'#b87f59','はねの こなで あいてを ゆっくりにする'],
    chibimoko: ['chibimoko','mushroom','field','cheer',.76,1.2,'#f7c84b','おうえんして こうげきを つよくする'],
    mokodon: ['mokodon','bigberry','lake','bump',1,1.3,'#c7944f','ときどき からの たまで ドーンと こうげきする']
  };
  const DEFS = {};
  for(const [k,[mon,likes,area,help,h,length,col,helpTxt]] of Object.entries(rows)) {
    const {asset,name}=g.ForestRoster.entries[mon];
    DEFS[k]={mon,asset,name,likes,areas:[area],help,h,length,col,helpTxt};
  }
  function data(s) {
    const d=s.otomo||(s.otomo={fr:{},with:null});
    d.fr=d.fr||{}; d.kira=d.kira||{};
    return d;
  }
  function friends(s) { const d=data(s);return Object.keys(DEFS).filter(k=>(d.fr[k]||0)>=NEED); }

  // Small heart sign, shared between all unclaimed companions. Pips show the
  // saved friendship count, even if the player leaves and comes back later.
  const signs=[];
  function heart(T,n) {
    if(signs[n])return signs[n];
    const c=document.createElement('canvas'); c.width=128;c.height=128;
    const pen=c.getContext('2d');pen.lineJoin='round';
    pen.beginPath();pen.moveTo(64,91);
    pen.bezierCurveTo(-32,36,40,-14,64,26);pen.bezierCurveTo(88,-14,160,36,64,91);
    pen.closePath();pen.strokeStyle='#755036';pen.lineWidth=15;pen.stroke();
    pen.strokeStyle='#fff4d5';pen.lineWidth=10;pen.stroke();
    pen.fillStyle='#ef637f';pen.fill();
    for(let i=0;i<NEED;i++){
      pen.beginPath();pen.arc(34+30*i,110,10,0,Math.PI*2);
      pen.strokeStyle='#79543a';pen.lineWidth=6;pen.stroke();
      pen.fillStyle=i<n?'#ffb431':'#fff6ee';pen.fill();
    }
    const tex=new T.CanvasTexture(c);
    if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;else tex.encoding=T.sRGBEncoding;
    return signs[n]=tex;
  }
  // A seedling is visible and tappable even while offline. Never substitute
  // one of the retired species, and never dispose the shared GLB geometry.
  function sprout(T,D) {
    const group=new T.Group(),geo=new T.SphereGeometry(1,12,8),mats=[];
    function oval(c,x,y,z,sx,sy,sz) {
      const mat=new T.MeshStandardMaterial({color:c,roughness:.85});mats.push(mat);
      const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);
      group.add(mesh);return mesh;
    }
    group.scale.setScalar(D.h);group.name='WaitingSeed:'+D.asset;
    const hit=oval(D.col,0,.36,0,.43,.36,.37);
    for(const s of [-1,1]){
      oval('#342339',s*.145,.38,.35,.037,.061,.035);
      oval(s<0?'#7da951':'#a7d55b',s*.118,.774,0,.188,.08,.082).rotation.z=s*.54;
    }
    return {group,hit,dispose(){geo.dispose();for(const m of mats)m.dispose();}};
  }
  function make(T,kind,kira=false,options={}) {
    const D=DEFS[kind],root=new T.Group(),body=new T.Group(),hit=[];
    root.name='Otomo:'+kind;root.add(body);
    const B={root,body,hit,kind,kira,h:D.h,sharedForest:true,eyes:[],legs:[],placeholder:true};
    let model=null,seed=null,sign=null,disposed=false,loading=false,retryAt=0,jump=0,age=0;
    if(options.wild) {
      sign=new T.Sprite(new T.SpriteMaterial({map:heart(T,options.count||0),transparent:true,depthWrite:false,toneMapped:false}));
      sign.scale.setScalar(.51);sign.position.y=D.h+.44;root.add(sign);
    }
    B.progress=n=>{if(sign){sign.material.map=heart(T,Math.min(NEED,n));}};
    function removeSeed() { if(seed){body.remove(seed.group);seed.dispose();seed=null;} }
    function mount(){
      if(disposed||model)return;
      const part=g.ForestBeasts?.make(T,D.asset,{height:D.h,length:D.length});
      if(!part)return;
      model=part;removeSeed();body.add(model.root);
      hit.length=0;hit.push(...model.hit);
      B.placeholder=false;
      if(sign)sign.position.y=model.stars.position.y+.14;
      if(kira)model.stars.visible=true;
    }
    function ensureModel(){
      if(disposed||model||loading||age<retryAt)return;
      const lib=g.ForestBeasts;
      if(lib?.ready(D.asset)){mount();if(model)return;}
      if(!seed){seed=sprout(T,D);body.add(seed.group);hit.push(seed.hit);}
      retryAt=age+7;
      if(!lib)return;
      loading=true;
      lib.load(T,[D.asset]).then(mount).catch(()=>{}).finally(()=>{loading=false;});
    }
    if(!options.wild)ensureModel(); // followers and non-animated quest models
    B.hop=()=>{jump=.65;};
    B.update=(dt,t,moving)=>{
      if(disposed)return;
      age+=dt;if(!model)ensureModel();
      jump=Math.max(0,jump-dt);
      const bounce=jump>0?.21*Math.sin(Math.PI*jump/.65):0;
      body.position.y=bounce;
      if(sign)sign.position.y=(model?model.stars.position.y:D.h+.28)+.15+.037*Math.sin(3*t)+bounce;
      if(model){
        model.pose(jump>0||B.dance>0?'cheer':moving?'walk':'idle',dt);
        if(kira)model.stars.rotation.y+=dt*2.3;
      }else if(seed)seed.group.rotation.z=Math.sin(t*(moving?10:2.3))*(moving?.08:.03);
    };
    B.release=()=>{
      if(disposed)return;
      disposed=true;hit.length=0;removeSeed();
      if(sign){root.remove(sign);sign.material.dispose();sign=null;}
      if(model){body.remove(model.root);model.release();model=null;}
    };
    return B;
  }
  g.Otomo={NEED,DEFS,data,friends,make};
})(typeof window!=='undefined'?window:globalThis);
