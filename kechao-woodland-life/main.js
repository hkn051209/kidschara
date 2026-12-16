/* 画面と操作のまとめ役: おうち/おでかけの切りかえ、タップ・なでる、ごはん・あそぶ・ねる、保存。 */
{
  const T = THREE, C = window.CHARA, $ = (id) => document.getElementById(id);
  try { document.title = C.name + 'といっしょ' + (C.trial ? '（ためし版）' : ''); } catch (e) {}
  const store = window.Store;   // 保存は store.js だけを通す
  Care.pace = (store.getItem('kidschara.' + C.id + '.pace') || C.pace || 'fast');
  Sound.v = C.voice || 1;
  const now0 = Date.now();
  let {s, isNew, away, newDay} = Care.load(store, C.id, now0);
  s.field = s.field || {}; AdventureLevel.ensure(s);
  const houseZones=['home','yard','upstairs','cellar'];
  const houseNames={home:'1かい',yard:'あそび庭',upstairs:'2かい',cellar:'ちか'};
  const housePlan={
    yard:{req:{kiwood:2,donguri:2}},
    upstairs:{req:{kiwood:4,fluff:2},prev:'yard'},
    cellar:{req:{kiwood:3,stone:4,uroko:2},prev:'upstairs'}
  };
  let zone='home', houseUI=null;
  function expanded(){
    let d=s.houseExpansion;
    if(!d||typeof d!=='object'||Array.isArray(d))d=s.houseExpansion={};
    if(!d.open||typeof d.open!=='object'||Array.isArray(d.open))d.open={};
    if(!d.rooms||typeof d.rooms!=='object'||Array.isArray(d.rooms))d.rooms={};
    return d;
  }
  function placedIn(z){
    if(z==='home')return s.furn||(s.furn={});
    const d=expanded();
    return d.rooms[z]||(d.rooms[z]={});
  }
  const roomFurn=()=>placedIn(zone);
  const whereFurn=id=>houseZones.find(z=>Object.hasOwn(placedIn(z),id));
  const layoutSnapshot=()=>JSON.parse(JSON.stringify({furn:placedIn('home'),houseExpansion:expanded(),decor:s.decor,storedDecor:s.storedDecor||[]}));
  const canBuild=z=>{const a=housePlan[z],d=expanded();return !!a&&!d.open[z]&&(!a.prev||!!d.open[a.prev])&&Object.entries(a.req).every(([k,n])=>(s.bag[k]||0)>=n);};
  function houseState(){
    const d=expanded(), locks=Object.fromEntries(Object.entries(housePlan).map(([z,a])=>[z,{open:!!d.open[z],req:a.req,prev:a.prev,can:canBuild(z)}]));
    return {zone,locks,bag:s.bag,visible:mode==='home'&&!s.asleep&&!furnEdit&&!changingScene&&!$('homeNav').hidden&&$('book').hidden&&$('menu').hidden&&$('panel').hidden&&$('trip').hidden&&$('dlg').hidden};
  }
  const gotFav = !!newDay;
  // 編集中の自動保存は開始前の部屋だけを使い、育成の進行は止めない。
  let levelToastT=0;
  const levelBaseDamage=()=>Adventure.STYLES[window.__adv?.style||C.fight]?.dmg?.[0]||10;
  function showLevel(el){
    if(!el)return;
    const l=AdventureLevel.info(s),G=Care.gear(s),atk=Math.round(10*levelBaseDamage()*[.8,1,1.25][s.stage]*l.attack*G.atk)/10;
    const next=l.cap?'てっぺん！':'つぎまで '+(l.max-l.progress)+' XP';
    const key=[l.lv,l.xp,atk,G.hp].join('/');
    if(el.dataset.lvKey===key)return;el.dataset.lvKey=key;el.replaceChildren();
    const name=document.createElement('b');name.textContent='ぼうけん Lv.'+l.lv;el.append(name);
    const bar=document.createElement('div');bar.className='xpPipe';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','つぎの レベルまで');bar.setAttribute('aria-valuemax',l.max);bar.setAttribute('aria-valuenow',l.progress);
    const fill=document.createElement('i');fill.style.width=100*l.progress/l.max+'%';bar.append(fill);el.append(bar);
    const fact=document.createElement('small');fact.className='levelFacts';
    fact.textContent='こうげき '+atk+'（目安）　たいりょく '+(5+G.hp+l.hp)+'　'+next;el.append(fact);
    if(l.counter){const skill=document.createElement('small');skill.className='levelFacts';skill.textContent='はんげき：ぴったり よけてから こうげき！';el.append(skill);}
  }
  function levelUp(event){
    if(huntOrigin||!event?.up)return;
    const {after,before}=event,t=$('levelToast'),K=levelBaseDamage()*[.8,1,1.25][s.stage]*Care.gear(s).atk,delta=after.hp-before.hp;
    const ATK=x=>Math.round(x.attack*K*10)/10;
    t.querySelector('b').textContent='ぼうけん Lv.'+after.lv+' に なった！';
    t.querySelector('span').textContent='こうげき '+ATK(before)+' → '+ATK(after)+(delta?'　たいりょく ＋'+delta:'')+
      (after.counter&&!before.counter?'　はんげき を おぼえた！':'');
    t.hidden=false;clearTimeout(levelToastT);levelToastT=setTimeout(()=>{t.hidden=true},4000);
  }
  let roomBeforeEdit = null;
  let huntOrigin = null, huntWeapon = 'normal', huntRoundEnding = false;
  const save = () => { if (!huntOrigin) Care.save(store, C.id, roomBeforeEdit ? {...s,...roomBeforeEdit} : s, Date.now()); };

  // ---- 色と文字 ----
  const acc = new T.Color(C.color || '#7fcfb4');
  document.documentElement.style.setProperty('--acc', '#' + acc.getHexString());
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#' + acc.getHexString());
  const lum = .299 * acc.r + .587 * acc.g + .114 * acc.b;
  document.documentElement.style.setProperty('--accInk', lum > .55 ? '#2b2018' : '#ffffff');
  $('nameTxt').textContent = C.name;
  const foodName = (C.food && C.food.name) || 'すきなたべもの';

  // ---- 3D ----
  const canvas = $('c'), stage = $('stage');
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false});
  // がめんの きかいが つかれて 絵が とまった時(メモリ不足など)。もどったら また かく
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); oops('がめんが とまった(webgl lost)'); });
  canvas.addEventListener('webglcontextrestored', () => { banner('がめんが もどったよ', 2.5); });
  // うごきの とちゅうで エラーが でても ゲームを とめない。ためし版は 中身を 出す(スクショで おくってもらう)
  let oopsN = 0;
  function oops(what, err) {
    oopsN++; const msg = what + (err ? ': ' + (err && err.message || err) : '');
    try { console.error(msg, err); store.setItem('kidschara.lastError', new Date().toISOString() + ' ' + msg + (err && err.stack ? ' | ' + String(err.stack).split('\n').slice(0, 3).join(' / ') : '')); } catch (e2) {}
    if (oopsN <= 3) try { banner((C.trial ? 'エラー: ' + msg.slice(0, 90) : 'うまく うごかなかったよ'), 6); } catch (e3) {}
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  // 色の まとめ: 映画っぽい トーン(ACES)と 明るさ。太陽は Look.SUN ひとつを ぜんぶの 場面で つかう
  const LK = window.Look || {}, SUN = LK.SUN || {color: '#ffffff', int: .62, dir: [.35, .8, .5], exposure: 1};
  const DAY = LK.DAY || {}, ROOM = LK.ROOM || {hs: '#fff6ea', hg: '#b9a27f', hi: .62, sleep: .34};
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = SUN.exposure || 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, .1, 120);
  const hemi = new T.HemisphereLight(ROOM.hs, ROOM.hg, ROOM.hi); scene.add(hemi);
  const sunDir = new T.Vector3(...SUN.dir).normalize();
  const sun = new T.DirectionalLight(SUN.color, SUN.int); sun.position.copy(sunDir).multiplyScalar(30); scene.add(sun, sun.target);
  // かげ: 太陽は キャラの まわり(はば 36)だけを うつす。かるくする時は かげなし
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70}); sun.shadow.camera.updateProjectionMatrix();
  let shadowsOn = false, shadeT = 0;
  const dome = window.Look && Look.skyDome ? Look.skyDome(T) : null; if (dome) { dome.visible = false; scene.add(dome); }
  function setShadows(on) {
    shadowsOn = !!on; sun.castShadow = shadowsOn;
    if (shadowsOn && window.Look && Look.shade) Look.shade(scene);
  }
  // 太陽は いつも おなじ 向き。かげの はんいは キャラに ついていく(0.5 ずつ うごかして ちらつきを へらす)
  function sunFollow(p) {
    const fx = Math.round(p.x * 2) / 2, fz = Math.round(p.z * 2) / 2;
    sun.target.position.set(fx, 0, fz); sun.position.set(fx, 0, fz).addScaledVector(sunDir, 30); sun.target.updateMatrixWorld();
  }
  // 原っぱの 空(上は 青、下は 白っぽい 水色)と とおくの うすい 霧。環境光は 空の 色
  function setFieldLook() {
    const oc = (c) => window.Look && Look.outCol ? Look.outCol(T, c) : new T.Color(c);
    scene.background = oc(DAY.bot || '#bfe6ff'); scene.fog = new T.Fog(oc(DAY.fog || '#bfe6ff'), DAY.near || 22, DAY.far || 46);
    if(field.book){scene.fog=new T.Fog(Look.outCol(T,'#b8e6dd'),13,42);field.book.light(scene.fog);}
    if (window.Look && Look.setSky) Look.setSky(T, DAY.top, DAY.mid, DAY.bot);
    hemi.color.set(DAY.hs || '#fff6ea'); hemi.groundColor.set(DAY.hg || '#b9a27f'); hemi.intensity = DAY.hi || .62;
    sun.color.set(SUN.color); sun.intensity = SUN.int;
  }
  const home = Home.build(T, C), field = Field.build(T, C);
  scene.add(home.group, field.group); field.group.visible = false;
  const roomAdds=window.AdditionRooms.build(T,C);
  const sleepScene=window.HouseSleep.build(T,C,home);
  scene.add(sleepScene.group,...Object.values(roomAdds));
  const stageGroup=z=>z==='home'?home.group:roomAdds[z];
  const housePortals={};
  for(const z of houseZones){
    const {box,orb}=Wonders.kit(T,stageGroup(z)),o=new T.Group();stageGroup(z).add(o);
    o.position.set(3.52,0,-2.7);o.name='HouseStairs:'+z;
    for(let j=0;j<4;j++)box(z==='cellar'?'#719caa':'#d09a63',0,.091*(j+1),.57-j*.25,.95,.18*(j+1),.29,o);
    for(const k of [-1,1])for(const j of [0,3])box('#8e6151',k*.47,.35+j*.12,.63-j*.25,.085,.72,.085,o);
    for(const k of [-1,1]){const rail=box('#edc395',k*.47,.81,.29,.09,.10,.93,o);rail.rotation.x=.49;}
    orb('#f8dea1',0,.15,.8,.29,.06,.15,o);
    housePortals[z]=o;
  }
  function showHouse(next){
    home.group.visible=next==='home';
    for(const [z,group] of Object.entries(roomAdds))group.visible=next===z;
    if(!next)return;
    zone=next;
    stageGroup(zone).add(furnGrp,home.bowl);
    stageGroup(zone==='upstairs'?'upstairs':'home').add(home.bed);
    sleepScene.group.visible=false;
    stage.dataset.house=zone;
    placeFurn();
  }
  const homeWorkbench=new T.Group();
  homeWorkbench.name='HomeWorkbench';home.group.add(homeWorkbench);homeWorkbench.visible=false;
  const workbenchPin=document.createElement('button');
  workbenchPin.id='workbenchPin';workbenchPin.type='button';workbenchPin.hidden=true;
  workbenchPin.setAttribute('aria-label','さぎょうだい');
  const workbenchPinLabel=document.createElement('span');workbenchPinLabel.textContent='さぎょうだい';
  const workbenchPinNew=document.createElement('b');workbenchPinNew.textContent='NEW';workbenchPinNew.hidden=true;
  workbenchPin.append(workbenchPinLabel,workbenchPinNew);stage.append(workbenchPin);
  workbenchPin.onclick=()=>{Sound.unlock();openWorkbench();};
  const workbenchAnchor=new T.Vector3();
  function placeWorkbenchPin(){
    if(mode!=='home'||zone!=='home'||!homeWorkbench.visible||s.asleep||furnEdit||changingScene||!$('load').hidden||
      !$('book').hidden||!$('menu').hidden||!$('panel').hidden||!$('trip').hidden||!$('dlg').hidden||!$('photoDlg').hidden||!$('tray').hidden||$('roomTalkDialog')?.open){workbenchPin.hidden=true;return;}
    const v=screenOf(workbenchAnchor.copy(homeWorkbench.position).setY(.86));
    if(v.x<44||v.x>stage.clientWidth-44||v.y<141||v.y>stage.clientHeight-76){workbenchPin.hidden=true;return;}
    const pos='translate3d('+Math.round(v.x)+'px,'+Math.round(v.y)+'px,0) translate(-50%,-100%)';
    if(workbenchPin.style.transform!==pos)workbenchPin.style.transform=pos;
    workbenchPin.hidden=false;
  }
  {
    const {box,orb}=Wonders.kit(T,homeWorkbench);
    for(const x of [-.37,.37])for(const z of [-.18,.18])box('#ae7754',x,.25,z,.095,.50,.097);
    box('#d9a772',0,.53,0,.99,.14,.54);
    box('#b88564',0,.22,0,.89,.066,.48);
    box('#85aa91',.15,.62,-.09,.26,.05,.16);
    const handle=box('#a16d4c',-.18,.63,.04,.29,.041,.044);handle.rotation.y=.61;
    const head=box('#b2b9a4',-.28,.65,-.03,.145,.080,.10);head.rotation.y=.61;
    const book=box('#dcad71',.09,.66,-.11,.24,.042,.18);book.rotation.y=-.22;
    orb('#fff0bd',.14,.705,-.13,.035,.021,.035);
  }
  const me = Critter.make(T, C); scene.add(me.root);
  const shadowMat = new T.MeshBasicMaterial({map:Look.glowTex(T),color: 0x362016, transparent: true, opacity: .54, depthWrite: false});
  const shadow = new T.Mesh(new T.PlaneGeometry(1.68,1.68), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012; scene.add(shadow);
  const tmp = new T.Vector3(), ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  // おとも(なかまに なった子が 1ぴき そばにいる)
  let buddy = null;
  // つくりなおしが いるか(ちがう子・キラに なった・モデルが とどいた)
  function buddyStale(kind) {
    if ((buddy ? buddy.kind : null) !== kind) return true;
    if (!buddy) return false;
    const D = Otomo.DEFS[kind], kira = !!Otomo.data(s).kira[kind];
    return !!buddy.kira !== kira;
  }
  function buddyFor(kind) {
    if (!window.Otomo) return null;
    if (!buddyStale(kind)) return buddy;
    const old = buddy && buddy.root.position.clone();
    if (buddy) { scene.remove(buddy.root); if(buddy.release)buddy.release(); buddy = null; }
    if (!kind) return null;
    buddy = Otomo.make(T, kind, !!Otomo.data(s).kira[kind]); buddy.root.scale.setScalar(Otomo.DEFS[kind].h ? 1 : .8);
    if (window.Look && !buddy.kinokoGLB && !buddy.sharedForest) { Look.toonify(T, buddy.root); if (!(typeof adv !== 'undefined' && adv.lite())) Look.outline(T, buddy.root, {thick: .02}); }
    if (old) buddy.root.position.copy(old); else buddy.root.position.copy(me.root.position).add(new T.Vector3(.9, 0, .3));
    scene.add(buddy.root);
    return buddy;
  }
  // おともは一人で探索してから戻ってくる。家具を横切る行き先は選ばない。
  function playSpot(r,p){
    const avoid=Object.values(furnObjs);
    for(let i=0;i<9;i++){
      const a=Math.random()*Math.PI*2,dist=1.25+Math.random()*1.56;
      const point=new T.Vector3(p.x+dist*Math.sin(a),0,p.z+dist*Math.cos(a));
      if(Math.abs(point.x)>3.16||point.z<-1.9||point.z>2.62)continue;
      if(blocksFloor().some(([x,z,rad])=>Math.hypot(x-point.x,z-point.z)<rad+.34))continue;
      if(home.cushion.visible&&point.distanceTo(home.cushion.position)<.87)continue;
      const path=new T.Line3(r.clone().setY(0),point);
      const near=new T.Vector3();
      if(!avoid.some(o=>path.closestPointToPoint(o.root.position,true,near).distanceTo(o.root.position)<o.r+.28))return point;
    }
    return null;
  }
  function buddyStep(dt, t) {
    if (!window.Otomo) return;
    const want = Otomo.data(s).with || null;
    if (buddyStale(want)) buddyFor(want);
    if (!buddy || mode === 'adv') return;
    if (furnUse && furnUse.holdsBuddy) { buddy.update(dt, t, false); return; }
    const r = buddy.root, p = me.root.position;
    if(fieldSeat && mode==='field'){
      r.position.copy(fieldSeat.seat);
      r.position.x+=.42*Math.cos(fieldSeat.yaw);r.position.z-=.42*Math.sin(fieldSeat.yaw);
      r.rotation.y=fieldSeat.yaw-.12;buddy.update(dt,t,false);return;
    }
    if (buddyNapT > 0) buddyNapT -= dt;
    if(s.asleep&&mode==='home'){buddy.root.visible=true;buddy.update(dt,t,false);return;}
    const bed = mode === 'home' && furnObjs.otomobed && !furnEdit ? furnObjs.otomobed : null, nap = bed && (s.asleep || buddyNapT > 0);
    if (nap) {
      const n = Furn.nest(T, bed), dn = Math.hypot(n.x - r.position.x, n.z - r.position.z);
      if (dn < .35) { r.position.copy(n); buddy.update(dt, t, false); buddy._nap = true; (buddy.eyes || []).forEach(e => { if (e.userData.sy == null) e.userData.sy = e.scale.y; e.scale.y = e.userData.sy * .12; }); if (Math.random() < dt * .4) { const q = screenOf(r.position.clone().setY(.9)), z = document.createElement('div'); z.className = 'zzz'; z.textContent = 'z'; z.style.left = q.x + 'px'; z.style.top = q.y + 'px'; fx.appendChild(z); setTimeout(() => z.remove(), 2200); } return; }
    }
    if (buddy._nap && !nap) { buddy._nap = false; (buddy.eyes || []).forEach(e => { if (e.userData.sy != null) e.scale.y = e.userData.sy; }); }
    if(s.asleep && mode==='home'&&!bed){
      r.position.copy(home.bedPos);r.position.x+=.72;r.position.z+=.21;r.position.y=.32;
      r.rotation.y=.48;buddy.update(dt,t,false);buddy._nap=true;
      for(const e of buddy.eyes||[]){if(e.userData.sy==null)e.userData.sy=e.scale.y;e.scale.y=e.userData.sy*.1;}
      return;
    }
    const free=mode==='home'&&!furnEdit&&!goal&&!busy&&!nap&&!s.asleep&&!peek&&!ball&&!(buddy.dance>0);
    if(!free){buddy._roam=null;buddy._wait=4;}
    else if((buddy._wait=(buddy._wait??3)-dt)<=0){
      if(buddy._roam){buddy._roam=null;buddy._wait=4+Math.random()*5;}
      else{
        buddy._roam=playSpot(r.position,p);
        buddy._wait=4+Math.random()*2;buddy._played=false;
      }
    }
    const memory=mode==='field'&&secretBase.isInside()&&life().hutDetails?.photo?secretBase.target:null;
    const goalP = memory ? tmp.set(memory[0]-.48,0,memory[1]-.41) : buddy._roam || (nap ? Furn.nest(T, bed).setY(0) : s.asleep && mode === 'home' ? tmp.set(home.bedPos.x + 1.1, 0, home.bedPos.z + .6) : tmp.set(p.x + .95, 0, p.z + .35));
    // あるく/とまるの きりかえに はばを もたせて、はやさも なめらかに(ちかくで 止まったり 動いたりを くりかえして カクカクしないように)
    if(!nap&&!s.asleep){
      const trait=pal(buddy.kind).type;
      if(photoPose>0)goalP.copy(p).add(new T.Vector3(.51,0,.38).applyAxisAngle(new T.Vector3(0,1,0),camYaw));
      else if(!buddy._roam&&!memory){
        if(trait===0)goalP.lerp(p,.41);
        if(trait===1){goalP.x=p.x+Math.cos(t*.93);goalP.z=p.z+Math.sin(t*.93);}
        if(trait===2&&mode==='home'&&s.full<.52)goalP.copy(home.bowl.position).setY(0);
        if(trait===3)goalP.set(p.x-.45,0,p.z-.51);
        if(trait===4&&mode==='field'){
          const near=field.spots.find(a=>avail(a.id)&&p.distanceTo(a.pos)<4);if(near)goalP.lerp(near.pos,.68);
        }
      }
    }
    const onField = mode==='field', footX=r.position.x, footZ=r.position.z;
    const bridged=onField&&!!life().done[10];
    if(onField&&Field.waterAt(goalP.x,goalP.z,.20,bridged))goalP.copy(p);
    const dv = goalP.clone().sub(r.position).setY(0), dd = dv.length(), moving = buddy._walk ? dd > .12 : dd > .6;
    buddy._walk = moving;
    const aim = moving ? Math.min(3.6, .6 + dd * 1.5) : 0;
    buddy._spd = (buddy._spd || 0) + (aim - (buddy._spd || 0)) * Math.min(1, dt * 5);
    if (dd > 6) { r.position.copy(goalP); buddy._spd = 0; }
    else if (moving) { r.position.addScaledVector(dv.normalize(), Math.min(dd, buddy._spd * dt)); const fy = Math.atan2(dv.x, dv.z); let d = fy - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, dt * 6); }
    else { const fy = memory&&photoPose<=0?Math.PI:Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z); let d = fy - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, dt * 3); }
    if(onField&&dd<=6)Field.keepDry(r.position,footX,footZ,.18,bridged);
    r.position.y = onField ? Field.deckHeight(r.position.x,r.position.z,bridged) : 0;
    if(buddy._roam&&!moving&&!buddy._played){
      buddy._played=true;buddy.hop();
      if(Journal.love(s,buddy.kind)>=5)buddy.dance=1.55;
    }
    buddy.update(dt, t, moving);
    if(buddy.dance>0){
      buddy.dance=Math.max(0,buddy.dance-dt);
      buddy.body.rotation.y=buddy.dance/1.55*Math.PI*2;
      buddy.body.position.y+=.33*Math.abs(Math.sin(buddy.dance/1.55*Math.PI*3));
    }
  }
  function buddyTap(x, y) {
    if (!buddy || mode === 'adv') return false;
    ray.setFromCamera(ndc(x, y), camera);
    if (!ray.intersectObjects(buddy.hit, false).length) return false;
    buddy._roam=null;buddy._wait=6;
    if (buddyNapT > 0) buddyNapT = 0;
    buddy.hop(); voice(buddy.kind); Sound.happy();
    const at = buddy.root.position.clone().setY(1);
    if(performance.now()-lastPetFx>370){lastPetFx=performance.now();stamps.pop(buddy.root.position,'pat',adv.lite(),.83);}
    const now=performance.now()/1000;
    if(now-lastPat>3){lastPat=now;befriend(buddy.kind);save();}
    plus(traits[pal(buddy.kind).type]+' '+Otomo.DEFS[buddy.kind].name+' ♥ '+Journal.love(s,buddy.kind)+'/5',at);
    return true;
  }

  let mode = 'home', roomTalk = null;
  function setRoomMode(next) {
    mode = next;
    stage.dataset.scene = next;
    $('advUI').hidden = next !== 'adv';
    $('topBar').hidden = next === 'adv';
    if(next!=='home'){ showHouse(null); roomTalk?.reset(); closePanels(); } else showHouse('home');
    if (next !== 'field') $('outNav').hidden = true;
  }
  const journal=Journal.create(C,()=>s,save,()=>mode,canvas);
  const fieldExtras=Wonders.outing(T,field);
  const stamps=ForestEffects.ink(T,scene);
  let lastPetFx=-400,lastPat=-10, restWait=18,bedTime=0;
  function befriend(kind){
    const n=Journal.bond(s,kind);
    if(n===5&&buddy)buddy.dance=1.55;
    return n;
  }
  $('storyBtn').addEventListener('click',()=>{openBook('story');$('book').scrollTop=0;});
  window.__dbg = () => ({adv: typeof adv !== 'undefined' && adv.active ? adv.state() : null, mode, goal: goal && goal.pos.toArray().map(n=>+n.toFixed(2)), best: goal && goal.best, stuck: goal && goal.stuck, busy, pos: me.root.position.toArray().map(n=>+n.toFixed(2)), st: me.state, asleep: s.asleep});
  me.root.position.set(0, 0, .6);
  me.setStage(s.stage, Care.SIZE[s.stage]);

  function resize() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1 ? Math.min(68, 42 / (w / h) * .95) : 42;
    camera.updateProjectionMatrix();
  }
  if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(resize); ro.observe(stage); }
  window.addEventListener('resize', resize); resize();
  window.addEventListener('orientationchange', () => { setTimeout(resize, 120); setTimeout(resize, 500); });   // むきを かえた時(iPadは おそく とどく)

  // ---- ふきだし・ハートなど ----
  const fx = $('fx');
  function screenOf(v) { tmp.copy(v).project(camera); return {x: (tmp.x + 1) / 2 * stage.clientWidth, y: (1 - tmp.y) / 2 * stage.clientHeight}; }
  function headPos() { const z = Care.SIZE[s.stage], k = me.lie || 0; return me.root.position.clone().add(new T.Vector3(-.75 * z * k, (1.25 - .55 * k) * z + .15, 0)); }   // 横に なってる時は 頭が 左
  // カメラと全身の動きが確定した後で、話し手の顔と頭頂を画面に投影する。
  // 頭の真上を基本に、ゲージ・もう一人の顔と重なる時だけ左右に回り込む。
  function balloon(enemy) {
    const el = document.createElement('div');
    el.className = enemy ? 'bubble mon' : 'bubble';
    el.innerHTML = '<span></span><svg aria-hidden="true" width="1" height="1"><path/></svg>';
    fx.appendChild(el);
    return el;
  }
  const hatBox = new T.Box3(), aim = new T.Vector3();
  function speechPoint(actor) {
    const pos = (obj,x,y,z) => {
      aim.set(x,y,z).applyMatrix4(obj.matrixWorld).project(camera);
      return {x:(aim.x+1)*stage.clientWidth*.5,y:(1-aim.y)*stage.clientHeight*.5,z:aim.z};
    };
    let face, top, wide;
    if (!actor) {
      if (!me.root.visible && !furnUse) return null;
      const h = C.model && me.model ? C.model.height||1 : 1.12;
      face = pos(me.motion,0,h*.732,0);
      top = pos(me.motion,0,h*1.014,0);
      const base = pos(me.motion,0,h*.271,0);
      wide = Math.max(9,Math.hypot(face.x-base.x,face.y-base.y)*.73);
      if (me.hatObj && me.hatObj.visible) {
        hatBox.setFromObject(me.hatObj);
        const p = screenOf(hatBox.getCenter(aim).setY(hatBox.max.y));
        top.y = Math.min(top.y,p.y);
      }
      if (me.lie>.2) top.y=Math.min(top.y,face.y-wide);
    } else {
      if (actor.gone || !actor.parts || !actor.parts.root.visible || actor.parts.waiting) return null;
      const P=actor.parts;
      if (P.voice && P.sockets) {
        const h=P.voice, geom=h.geometry;
        if (!geom.boundingBox) geom.computeBoundingBox();
        const a=pos(P.sockets[0],0,0,0), b=pos(P.sockets[1],0,0,0);
        const center=pos(h,0,0,0);
        face={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:center.z};
        top=pos(h,0,geom.boundingBox.max.y,0);
        const brim=pos(h,0,geom.boundingBox.max.y,geom.boundingBox.max.z*.49);
        top.y=Math.min(brim.y,top.y);
        wide=Math.max(10,Math.abs(a.x-b.x)*1.04,Math.abs(top.y-center.y)*.47);
      } else {
        face=pos(P.root,0,actor.def.cy,0);
        top=pos(P.root,0,actor.def.cy*2,0);
        wide=Math.max(10,(face.y-top.y)*.72);
      }
    }
    if (!(face.z>=-1 && face.z<=1 && face.x>=0 && face.x<=stage.clientWidth &&
          face.y>=0 && face.y<=stage.clientHeight)) return null;
    return {x:face.x,y:face.y,top:Math.min(top.y,face.y-6),r:wide};
  }
  function speechStep(dt) {
    if (monBubbleT<=0 && bubbleT<=0) return;
    const advMode=mode==='adv', actor=advMode && adv.speaker;
    const hero=speechPoint(null), other=advMode && (monBubbleT>0?actor:adv.target);
    const monster=other && speechPoint(other);
    const W=stage.clientWidth,H=stage.clientHeight,stageBox=stage.getBoundingClientRect();
    const avoid=[];
    function block(node){
      if (!node || node.hidden) return;
      const b=node.getBoundingClientRect();
      if(b.width&&b.height)avoid.push({l:b.left-stageBox.left-4,r:b.right-stageBox.left+4,t:b.top-stageBox.top-4,b:b.bottom-stageBox.top+4});
    }
    if(advMode){
      block($('advMon'));block($('advVital').parentElement);block($('runBtn').parentElement);
      block($('lockBtn').parentElement);block($('feedBtn'));
      if($('advBanner').classList.contains('on'))block($('advBanner'));
    }else{
      block($('faceBtn'));block($('camBtn').parentElement);
      if($('banner').style.opacity==='1')block($('banner'));
    }
    block($('storyNews'));
    function place(el,p,neighbor,ttl) {
      if (!el) return;
      if (!p || ttl<=0) {el.style.opacity=0;el.style.visibility='hidden';return;}
      const w=el.offsetWidth,h=el.offsetHeight;
      const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
      let pick=null;
      function candidate(side,x,y,cost) {
        const l=clamp(x-w/2,6,W-6-w),t=clamp(y-h/2,6,H-6-h),r=l+w,b=t+h;
        const crosses=(a,d,c,e)=>l<c && r>a && t<e && b>d;
        cost+=Math.abs(x-l-w/2)*.25+Math.abs(y-t-h/2)*2;
        if (side===0 && b>p.top-3) cost+=350;
        if (side!==0 && (side>0?l-p.x:p.x-r)<p.r*.73) cost+=310;
        for (const o of avoid) if(crosses(o.l,o.t,o.r,o.b))cost+=650;
        if(neighbor && crosses(neighbor.x-neighbor.r,neighbor.y-neighbor.r*.81,neighbor.x+neighbor.r,neighbor.y+neighbor.r))cost+=144;
        if (crosses(p.x-p.r*.67,p.y-p.r*.61,p.x+p.r*.67,p.y+p.r*.55)) cost+=500;
        if(!pick || cost<pick.cost)pick={l,t,r,b,side,cost};
      }
      candidate(0,p.x,p.top-15-h/2,0);
      const dir=p.x>W/2?-1:1;
      for (const side of [dir,-dir]) {
        const x=p.x+side*(p.r+16+w/2);
        candidate(side,x,p.y-8,16);
        candidate(side,x,p.y-h*.75,25);
        candidate(side,x,p.y+h*.53,29);
        candidate(0,p.x+side*(w*.5-20),p.top-15-h*.5,11);
      }
      const {l,t,r,b,side}=pick;
      avoid.push({l:l-5,r:r+5,t:t-5,b:b+7});
      // 画面の端で本文が動いても、しっぽの先端は頭に向けたままにする。
      let d;
      if(side){
        const x=side>0?0:w-4, y=clamp(p.y-t-2,15,h-19);
        const dx=-side*14,dy=clamp(p.y-y-t-2,-18,18);
        d='M'+x+' '+(y-7)+'l'+dx+' '+(7+dy)+'L'+x+' '+(y+7);
      }else{
        const x=clamp(p.x-l-2,17,w-21),y=h-4;
        d='M'+(x-8)+' '+y+'l'+(8+clamp(p.x-x-l-2,-21,21))+' 12L'+(x+8)+' '+y;
      }
      el.lastChild.firstChild.setAttribute('d',d);
      el.style.transform='translate3d('+Math.round(l)+'px,'+Math.round(t)+'px,0)';
      el.style.visibility='visible';el.style.opacity=1;
    }
    if(monBubbleT>0){
      monBubbleT-=dt;
      place(monBubble,monster,hero,monBubbleT);
    }
    if(bubbleT>0){
      bubbleT-=dt;
      place(bubbleEl,hero,monster,bubbleT);
    }
  }
  let bubbleEl = null, bubbleT = 0;
  function say(text, dur = 2.2) {
    if (!bubbleEl) bubbleEl=balloon(false);
    bubbleEl.firstChild.textContent = text; bubbleT = text ? dur : 0;
    if(!bubbleT)bubbleEl.style.visibility='hidden';
  }
  const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#ff7a9c"/></svg>';
  const STAR = '<svg viewBox="0 0 20 20"><path d="M10 1l2.3 6.2L19 8l-5.2 4.1L15.6 19 10 15.3 4.4 19l1.8-6.9L1 8l6.7-.8z" fill="#f2c14e"/></svg>';
  function burst(html, cls, p, n = 1, life = 1300) {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('div'); e.className = cls; e.innerHTML = html;
      e.style.left = (p.x + (Math.random() - .5) * 30) + 'px'; e.style.top = (p.y + (Math.random() - .5) * 20) + 'px';
      e.style.setProperty('--dx', ((Math.random() - .5) * 50) + 'px'); e.style.setProperty('--dy', (-Math.random() * 40) + 'px');
      fx.appendChild(e); setTimeout(() => e.remove(), life);
    }
  }
  const hearts = (n = 3) => burst(HEART, 'heart', screenOf(headPos()), n, 1200);
  const sparks = (n = 6, at) => burst(STAR, 'spark', screenOf(at || headPos()), n, 1300);
  function plus(text, at) { const p = screenOf(at || headPos()), e = document.createElement('div'); e.className = 'plus'; e.textContent = text; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; fx.appendChild(e); setTimeout(() => e.remove(), 1500); }
  let bannerT = 0;
  function banner(text, dur = 3) { const b = $('banner'); b.classList.toggle('welcome',text.startsWith('はじめまして')); b.textContent = text; b.style.opacity = text ? 1 : 0; bannerT = dur; }
  let hintShown = false;
  let hintT = 0;
  function hint(text, o) { const h = $('hint'); h.textContent = text; h.classList.toggle('band', !!(o && o.band)); h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, (o && o.sec || 5) * 1000); }

  // ---- うごき ----
  let goal = null, fieldSeat = null;      // {pos, run, near, then}
  let busy = 0, busyKind = null, onBusyEnd = null;
  let idleT = 3, chase = null, chaseT = 0, ball = null, bubbles = [], foodObj = null;
  function walkTo(pos, opt = {}) { goal = {pos: pos.clone(), run: !!opt.run, near: opt.near || .05, then: opt.then || null, follow: opt.follow || null, approach:opt.approach||null, best: 1e9, stuck: 0}; }
  function stopAll() {
    if(busyKind==='rest')me.root.position.y=0;
    if (fieldSeat) {
      me.root.position.copy(fieldSeat.pos);
      fieldSeat = null;
    }
    if (furnUse) furnEnd(false);
    goal = null;
    chase = null;
    busy = 0;
    busyKind = null;
    onBusyEnd = null;
    if (!s.asleep) me.setState('idle');
  }
  function doFor(sec, kind, state, then) { busy = sec; busyKind = kind; onBusyEnd = then || null; if (state) me.setState(state); }
  function face(target) { const d = tmp.copy(target).sub(me.root.position); if (d.lengthSq() > 1e-4) me.root.rotation.y = Math.atan2(d.x, d.z); }
  function faceCamera() { face(camera.position.clone().setY(0)); }
  // ---- ながめる: さわらない時間が つづくと、カメラが へやを うごき、やがて こっちに よってくる ----
  const WAIT = C.trial ? {cam: 6, peek: 20} : {cam: 15, peek: 60};
  let quietT = 0, foundAt = -1e9, autoCam = null, peek = null, peekCool = 0, moodT = 4, moodHold = 0;
  const userCam = {yaw: 0, pitch: 0, zoom: 1};       // 指で うごかした ぶん
  const later = [];                                     // かんたんな タイマー [{t, fn}]
  const after = (t, fn) => later.push({t, fn});
  const baseFace = () => (s.sleepy > .55 ? 'half' : 'open');
  function nudge() {
    endGame();        // なにか さわった
    quietT = 0; autoCam = null;
    if (peek) endPeek(true);
    if (busyKind === 'doze') { stopAll(); me.doAct('surprise'); say('はっ！', 1.2); }
  }
  function startPeek() {
    const B = home.bounds, x = Math.max(B.minX + .6, Math.min(B.maxX - .6, camera.position.x * .5));
    peek = {phase: 'walk', t: 0, trick:(life().peek||0)%5}; life().peek=(life().peek||0)+1; autoCam = null; me.setFace('open');
    say('…？', 1.2);
    walkTo(new T.Vector3(x, 0, B.maxZ - .15), {then: () => { if (peek) { peek.phase = 'look'; peek.t = 0; } }});
  }
  function knock() {
    me.doAct('poke'); Sound.pop(); setTimeout(() => Sound.pop(), 170);
    const k = document.createElement('div'); k.className = 'knock'; fx.appendChild(k); setTimeout(() => k.remove(), 900);
    shakeHome = .25;
  }
  // 本体だけでのぞきこむ。操作時は直ちに通常のカメラへ。
  function lensOn(v){stage.classList.toggle('gripping',v);}
  let camRoll = 0;
  function peekStep(dt) {
    peek.t += dt; const t = peek.t;
    if (peek.phase === 'walk') { if (t > 9 || (!goal && !busy)) { peek.phase = 'look'; peek.t = 0; } return; }
    if (peek.phase !== 'look') return;
    faceCamera();
    const at = (a) => t >= a && t - dt < a;
    if (at(.05)) { me.doAct('surprise'); me.setFace('open', 'o1'); }
    if (at(.9)) { me.setFace('open'); say(['ねえねえ', 'だれか いるの？', 'のぞいちゃお', 'みえてる？'][Math.floor(Math.random() * 4)], 1.6); }
    if(peek.trick&&t<5.4)magic(peek.trick,t);
    if (at(2.7)&&!peek.trick) { me.doAct('poke'); lensOn(true); Sound.pop(); setTimeout(() => Sound.pop(), 140); shakeHome = .35; me.setFace('happy'); say('つかまえた！', 1.5); }
    if (at(3.4)) { me.setFace('closed'); }
    if (at(3.7)) { me.setFace('happy', 'o1'); shakeHome = .25; }
    if (at(4.8)) { lensOn(false);endGame(); me.setFace('happy'); say('えへへ', 1.4); }
    if (at(6)) me.setFace('closed');
    if (at(6.25)) me.setFace('open');
    // からだを かしげて のぞく(ひだり→みぎ)
    const lean = t < .9 ? 0 : t < 2.6 ? .16 * Math.sin((t - .9) * 3.7) : t < 4.8 ? .05 * Math.sin(t * 9) : .1 * Math.sin((t - 4.8) * 2) * Math.max(0, 1 - (t - 4.8) / 1.5);
    me.root.rotation.z = lean;
    if (t > 7.2) { me.root.rotation.z = 0; peek = null; peekCool = WAIT.peek * 1.5; quietT = WAIT.cam; me.setFace(baseFace()); walkTo(new T.Vector3((Math.random() - .5) * 2, 0, .3)); }
  }
  function endPeek(found) {
    endGame();const was = peek && peek.phase === 'look'; peek = null; me.setFace(baseFace()); peekCool = WAIT.peek; me.root.rotation.z = 0; lensOn(false);
    if (found && was) { foundAt = performance.now(); goal = null; me.setState('idle'); faceCamera(); me.doAct('happy'); Sound.happy(); say('みつけた！', 1.4); hearts(2); }
  }
  // ひまな時の あそび(おうち)
  function cushionRest() {
    if(!home.cushion.visible||s.asleep||mode!=='home'||furnEdit)return;
    stopAll();restWait=40;
    const at=home.cushion.position.clone();
    walkTo(at,{near:.075,then:()=>{
      if(!home.cushion.visible||at.distanceTo(home.cushion.position)>.03||me.root.position.distanceTo(at)>.32)return;
      me.root.position.copy(at);me.root.position.y=.234;
      faceCamera();doFor(5,'rest','sit',()=>{me.root.position.y=0;});say('ふかふか〜',1.6);
    }});
  }
  // キャラごとのおとも記録。写真・セーブの内容は通信に載せない。
  function pal(k){
    const pals=life().pals;
    return pals[k]||(pals[k]={type:(((s.born||0)%599)+k.charCodeAt(0)*13+k.length)%6});
  }
  const traits=['あまえんぼ','いたずらっこ','くいしんぼ','こわがり','たんけんか','おねぼう'];
  let callTime=-10,photoPose=0,homeTimer=0,notes=0,ambience=0,beatN=0,fieldBeat=0,welcomed=false;
  function voice(k){
    const now=performance.now();if(now-callTime<900)return;callTime=now;
    const f=({risu:845,usagi:720,ookami:368,kinoko:580,sheep:491,drop:990,chibimoko:622,mokodon:294})[k]||540;
    Sound.tone(f,.134,'sine',.056,f*1.43);Sound.tone(f*1.23,.18,'sine',.05,f*.96,.14);
  }
  const prop=document.createElement('span');prop.className='lifeProp';fx.append(prop);
  const fog=document.createElement('canvas');fog.width=480;fog.height=300;
  Object.assign(fog.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:2});
  fog.hidden=true;fx.append(fog);const brush=fog.getContext('2d');
  let wipe=false,gesture=0,pointX=0,propT=0,lookT=0;
  function showThing(icon,t){prop.textContent=icon;propT=t;}
  function endGame(){fog.hidden=true;wipe=false;propT=0;prop.textContent='';if(gesture){me.root.position.y=0;gesture=0;}}
  function magic(i,t){
    if(t<1.38||t>4.77)return;
    if(!peek.done){
      peek.done=true;
      say(['','ふ〜っ！ ふいてね','いない いない…','なにが かけるかな？','これ みて！'][i],2.4);
      if(i===1||i===3){fog.hidden=false;brush.clearRect(0,0,480,300);
        if(i===1){brush.fillStyle='#e4f9ffd1';brush.fillRect(0,0,480,300);Sound.whoosh();}
      }
      if(i===4)showThing(s.bag.berry?'🍓':'🍎',2.9);
    }
    if(i===2){
      gesture=1;me.root.position.y=-.69*Care.SIZE[s.stage]*Math.min(1,(t-1.38)*3,Math.max(0,(3.48-t)*6));
      if(t>=3.48&&!peek.pop){peek.pop=true;say('ばあっ！');Sound.giggle();me.doAct('happy');}
    }
    if(i===3){
      brush.lineWidth=6;brush.lineCap='round';brush.strokeStyle='#fffce4';brush.shadowBlur=3;brush.shadowColor='#d12a6a';
      const a=Math.min(6.29,(t-1.38)*2.48);
      brush.beginPath();for(let v=0;v<a;v+=.045)brush.lineTo(240+105*Math.sin(v)**3,147-5*(13*Math.cos(v)-5*Math.cos(2*v)-2*Math.cos(3*v)-Math.cos(4*v)));brush.stroke();
    }
  }
  function wipeLens(e){
    const r=stage.getBoundingClientRect();brush.clearRect((e.clientX-r.x)*480/r.width-36,(e.clientY-r.y)*300/r.height-36,72,72);
  }
  document.addEventListener('pointerdown',e=>{
    if(e.target===canvas&&peek?.trick===1&&!fog.hidden){e.stopImmediatePropagation();wipe=true;wipeLens(e);}
  },true);
  document.addEventListener('pointermove',e=>{
    if(wipe){wipeLens(e);return;}
    if(mode==='home'&&!busy&&!goal&&!s.asleep&&!peek&&e.target===canvas){pointX=e.clientX/innerWidth-.5;lookT=.54;}
  },true);
  document.addEventListener('pointerup',()=>{if(wipe){wipe=false;nudge();}},true);
  function livingPlay(){
    if(homeTimer>0||s.asleep||goal||busy||furnEdit||peek)return false;
    homeTimer=21;const h=new Date().getHours(),L=life();
    const today=new Date().toDateString();
    if(h<12&&L.morning!==today){
      L.morning=today;me.doAct('yawn');say('おはよう！');
      walkTo(new T.Vector3(-1.25,0,-2.55),{then:()=>{face(new T.Vector3(-1,0,-5));home.openCurtain?.();say('きょうは なにしよう？');
        doFor(2,'sun','idle',()=>{buddy?.hop();walkTo(home.bowl.position.clone().setY(0),{near:.62,then:()=>say('あさごはん♪')});});}});return true;
    }
    const lamp=furnObjs.caplamp,chair=furnObjs.stool,near=(a,b)=>a.root.position.distanceTo(b)<2.65;
    const act=L.act||0;L.act=(act+1)%7;
    if((act===0&&chair&&near(chair,new T.Vector3(-1,0,-3.7)))||(act===1&&lamp&&near(lamp,home.bedPos))){
      const q=act===0?chair:lamp;walkTo(Furn.approach(T,q),{then:()=>{faceCamera();showThing('📖',4);say('むかし むかし…');buddy?.hop();doFor(4,'story','sit',()=>{if(h>=18&&lamp?.P.on)useFurn('caplamp',true);});}});return true;
    }
    if(act===2&&buddy){buddy.hop();say('もう いいかい？');buddy._roam=new T.Vector3(-2.5,0,-3.46);buddy._wait=4;buddy._played=false;return true;}
    if(act===3&&furnObjs.gemclock){useFurn('gemclock',true);buddy?.hop();return true;}
    if(act===4){me.doAct('spin');say('ららら〜♪');[392,494,587,523].forEach((f,j)=>Sound.tone(f,.24,'sine',.04,null,j*.23));return true;}
    if(act===5){walkTo(new T.Vector3(0,0,home.bounds.maxZ-.18),{then:()=>{faceCamera();say('ここだよ！');me.doAct('poke');}});return true;}
    if(act===6){me.doAct('yawn');doFor(4,'doze','sleep',()=>say('はっ！'));return true;}
    return false;
  }
  function lifeStep(dt){
    photoPose-=dt;homeTimer-=dt;
    if(propT>0&&(propT-=dt)<=0)prop.textContent='';
    if(lookT>0){lookT-=dt;if(mode==='home'&&!goal&&!peek&&!busy&&!s.asleep)turnSmooth(camYaw+pointX*1.84,dt);}
    if(!welcomed&&mode==='home'&&!s.asleep&&!busy&&away>=3600&&!isNew){
      welcomed=true;say('おかえりー！');walkTo(new T.Vector3(0,0,home.bounds.maxZ-.5),{run:true,then:()=>{faceCamera();me.doAct('happy');hearts(4);}});
    }
    if(mode==='home'&&buddy&&pal(buddy.kind).type===5&&buddyNapT<=0&&furnObjs.otomobed&&quietT>9&&Math.random()<dt*.02)buddyNapT=8;
    if(document.hidden||Sound.muted||!Sound.ready)return;
    if(mode==='adv'&&adv.starActive?.())return; // The forest has its own adaptive score.
    const fight=mode==='adv'&&adv.target,night=new Date().getHours(),river=mode==='field'&&Math.abs(me.root.position.z+5)<3&&me.root.position.x>6;
    if(!life().quietMusic&&(notes-=dt)<=0){
      const tune=fight?[262,392,330,494,392,440,330,392]:mode==='home'?[392,494,587,0,523,494,392,0]:[330,392,494,587,0,494,440,0];
      const f=tune[beatN++%8];notes=fight?.39:mode==='home'?.94:.73;
      if(f)Sound.tone(f*(night>=19||night<6?.75:1),fight?.27:.65,'sine',.029);
    }
    if((ambience-=dt)<=0){
      ambience=river?.75:3+Math.random()*6;
      if(mode==='home')Sound.noise(.05,.023,1200);
      else if(river)Sound.noise(1.24,.054,680);
      else if(!fight){const n=night<6||night>=19;Sound.noise(1.16,.021,520);for(let j=0;j<(n?4:2);j++)Sound.tone(n?3100:1590,.118,'sine',.014,n?3400:2140,.18*j);}
    }
    if(me.state==='run'||me.state==='walk'){if((fieldBeat-=dt)<0){Sound.noise(.055,.037,mode==='home'?270:960);fieldBeat=me.state==='run'?.26:.43;}}
  }

  function homePlay() {
    if(lookNext<=0&&$('trip').hidden){
      const obj=nature.look();
      if(obj){
        lookNext=48;
        const p=obj.root.position;
        walkTo(obj.root.localToWorld(new T.Vector3(0,0,1.42)),{near:.24,then:()=>{
          face(p);say(obj.fish?'おさかなさん、ごはんだよ！':'わあ、うごいた！',2.8);
          if(obj.fish)obj.food=3;
          buddy?.hop();doFor(3.5,'observe','sit',()=>{me.doAct('happy');faceCamera()})
        }});return
      }
    }
    if(livingPlay())return;
    if(restWait<=0&&!goal&&!busy&&!furnEdit){
      restWait=38;
      if(furnObjs.meadowmat){useFurn('meadowmat',true);return;}
      if(home.cushion.visible){cushionRest();return;}
    }
    const fk = Object.keys(furnObjs).filter(k=>!tankId(k));
    if (fk.length && Math.random() < .4) {     // かぐ・あそびどうぐで あそぶ
      if (furnObjs.otomobed && buddy && buddyNapT <= 0 && Math.random() < .2) { buddyNapT = 10 + Math.random() * 6; return; }
      const w = fk.filter(k=>k!=='otomobed'&&k!=='caplamp').map(k => [k, k === 'toilet' ? .25 : k === 'bath' ? (s.mood < .6 ? 1 : .5) : (k === 'stool' || k === 'bench') && s.sleepy > .45 ? 1.6 : 1]);
      let tot = w.reduce((a, b) => a + b[1], 0), q = Math.random() * tot;
      const pick = w.find(([, v]) => (q -= v) < 0);
      if (pick) { useFurn(pick[0], true); return; }
    }
    const r = Math.random(), B = home.bounds;
    if (r < .28) { const a = Math.random() * 6.28, rr = Math.random() * 2.2; walkTo(new T.Vector3(Math.cos(a) * rr, 0, .2 + Math.sin(a) * rr * .8)); return; }
    if (r < .4) {     // きょろきょろ
      const look = (k) => { if (goal || busy || peek) return; me.root.rotation.y = (Math.random() - .5) * 2.6; if (k) after(.9, () => look(k - 1)); else faceCamera(); };
      look(2); return;
    }
    if (r < .5) {     // まどの そとを みる
      walkTo(new T.Vector3(-.2 + Math.random() * .4, 0, B.minZ + .25), {then: () => { me.root.rotation.y = Math.PI; say(['いい てんき〜', 'おそと…', '〜♪'][Math.floor(Math.random() * 3)], 1.5); after(2.6, () => { if (!goal && !busy) faceCamera(); }); }});
      return;
    }
    const floor = decorObjs.filter(o => o.position.y < .1);
    if (r < .62 && floor.length) {   // かざりで あそぶ
      const o = floor[Math.floor(Math.random() * floor.length)], to = o.position.clone(); to.x += to.x < 0 ? .7 : -.7;
      walkTo(to, {near: .2, then: () => { face(o.position); me.doAct(Math.random() < .5 ? 'happy' : 'spin'); say('〜♪', 1.2); sparks(3, o.position.clone().setY(.6)); }});
      return;
    }
    if (r < .72 && buddy) {          // おともと あそぶ
      const bp = buddy.root.position;
      walkTo(bp, {near: .75, then: () => { face(bp); me.doAct('happy'); buddy.hop(); hearts(1); }});
      return;
    }
    if (r < .8 && s.sleepy > .3) { me.setFace('closed'); doFor(4 + Math.random() * 2, 'doze', 'sleep', () => { me.doAct('surprise'); say('はっ！', 1.2); me.setFace(baseFace()); }); return; }
    if (r < .87) { me.doAct('yawn'); Sound.yawn(); return; }
    if (r < .94) { faceCamera(); me.doAct(Math.random() < .5 ? 'spin' : 'happy'); return; }
    faceCamera();
  }
  function watchStep(dt) {
    for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const f = later[i].fn; later.splice(i, 1); f(); } }
    if (mode !== 'home') { autoCam = null; if (peek) endPeek(false); return; }
    const open = !$('panel').hidden || !$('menu').hidden || !$('book').hidden || !$('tray').hidden || !$('dlg').hidden || !$('trip').hidden || !!furnEdit;
    if (open || s.asleep) quietT = 0; else quietT += dt;
    if (peekCool > 0) peekCool -= dt;
    if (!autoCam && !peek && quietT > WAIT.cam) autoCam = {shot: 0, t: 0, dur: 0, side: 1};
    if (!peek && quietT > WAIT.peek && peekCool <= 0 && !goal && busy <= 0 && !chase && !ball && !me.act) startPeek();
    if (peek) peekStep(dt);
    // ひょうじょう: ときどき にっこり、ねむい時は とろん
    if (!peek && busy <= 0 && !me.act) {
      if (moodHold > 0) { moodHold -= dt; if (moodHold <= 0) me.setFace(baseFace()); }
      else if ((moodT -= dt) <= 0) {
        moodT = 3 + Math.random() * 4; const r = Math.random(), f = Care.feel(s);
        if (r < (f === 'happy' ? .4 : .22)) { me.setFace('happy'); moodHold = 1.2 + Math.random(); }
        else if (r < .34) { me.setFace('closed'); moodHold = .8; }
        else if (r < .4 && s.sleepy < .55) { me.setFace('half'); moodHold = 1.4; }
        else me.setFace(baseFace());
      }
    }
  }
  function turnSmooth(yaw, dt) { let d = yaw - me.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); me.root.rotation.y += d * Math.min(1, dt * 10); }

  function moveStep(dt) {
    if (!goal) return;
    if (goal.follow) goal.pos.copy(goal.follow);
    const p = me.root.position, d = tmp.copy(goal.pos).sub(p); d.y = 0;
    const dist = d.length();
    // 木などにぶつかって進めない時は、近ければ着いたことに、遠ければあきらめる
    if (dist < goal.best - .05) { goal.best = dist; goal.stuck = 0; } else goal.stuck += dt;
    goal.age = (goal.age || 0) + dt;
    if ((goal.stuck > .7 || goal.age > 14) && !goal.follow) {
      const then = dist < 1.3 ? goal.then : null; goal = null; me.setState('idle'); if (then) then(); return;
    }
    if (dist <= goal.near + .02) {
      const then = goal.then; goal = null; me.setState('idle'); if (then) then(); return;
    }
    const size = Care.SIZE[s.stage];
    let speed = (goal.run ? 3.4 : 1.5) * (.75 + size * .25);
    if (mode === 'field' && s.full < .1) speed *= .6;
    const step = Math.min(dist - goal.near, speed * dt);
    d.x /= dist; d.z /= dist;
    if (mode === 'home' && furnSteer(p, d, dist,goal.approach)) goal.stuck = Math.max(0, goal.stuck - dt);
    turnSmooth(Math.atan2(d.x, d.z), dt);
    const beforeX=p.x,beforeZ=p.z;
    p.x += d.x * step; p.z += d.z * step;
    if (mode === 'field') {
      Field.push(p, field.colliders, .35 * size);
      const fixed=!!life().done[10];
      Field.keepDry(p,beforeX,beforeZ,.28 * size,fixed);p.y=Field.deckHeight(p.x,p.z,fixed);
      Care.walkCost(s, Math.hypot(p.x-beforeX,p.z-beforeZ));
    }
    else { furnPush(p,goal.approach); const b = home.bounds; p.x = Math.max(b.minX, Math.min(b.maxX, p.x)); p.z = Math.max(b.minZ, Math.min(b.maxZ, p.z)); }
    me.setState(goal.run ? 'run' : 'walk');
  }

  // ---- 育ち ----
  function grew(did) {
    if (!did) return;
    setTimeout(() => {
      Sound.grow(); sparks(12);
      banner(C.name + 'が ' + Care.STAGES[s.stage] + 'に なったよ！', 4);
      growFrom = me.root.scale.x; growT = 0;
      save(); refresh();
      const wz = (Adventure.WAZA || []).find(w => w.stage === s.stage);
      if (wz) setTimeout(() => { banner('あたらしい わざ「' + wz.name + '」を おぼえた！', 4); sparks(8); Sound.happy(); }, 4300);
    }, 900);
  }
  let growFrom = null, growT = 0;

  // ---- ごはん ----
  function foodMesh(kind) {
    const g2 = new T.Group(), m = (geo, c, x, y, z) => { const o = new T.Mesh(geo, new T.MeshStandardMaterial({color: c, roughness: .6})); o.position.set(x, y, z); g2.add(o); return o; };
    if (kind === 'basic') for (let i = 0; i < 9; i++) m(new T.SphereGeometry(.06, 8, 6), '#c98f4a', Math.cos(i * 2.4) * .12 * Math.sqrt(i / 9), .12 + (i % 3) * .02, Math.sin(i * 2.4) * .12 * Math.sqrt(i / 9));
    else if (kind === 'berry') for (let i = 0; i < 5; i++) m(new T.SphereGeometry(.06, 10, 8), '#e2465b', Math.cos(i * 1.3) * .08, .13, Math.sin(i * 1.3) * .08);
    else if (kind === 'apple') { m(new T.SphereGeometry(.14, 16, 12), '#e8503e', 0, .2, 0); m(new T.CylinderGeometry(.012, .012, .08, 5), '#7a5233', 0, .35, 0); }
    else if (kind === 'bigberry') { m(new T.SphereGeometry(.16, 16, 12), '#7b4fd6', 0, .22, 0); m(new T.CylinderGeometry(.012, .012, .08, 5), '#5fae57', 0, .4, 0); }
    else if (kind === 'mushroom') { m(new T.CylinderGeometry(.05, .06, .14, 10), '#f6ead6', 0, .16, 0); const c = m(new T.SphereGeometry(.13, 14, 8, 0, 6.29, 0, 1.6), '#e8584a', 0, .22, 0); c.scale.y = .8; }
    else if (kind === 'fav') {
      if (C.food && C.food.image && T.TextureLoader) {
        const sp = new T.Sprite(new T.SpriteMaterial({map: new T.TextureLoader().load(C.food.image)})); sp.position.y = .35; sp.scale.set(.5, .5, 1); g2.add(sp);
      } else {
        const plate = m(new T.CylinderGeometry(.26, .22, .03, 24), '#ffffff', 0, .1, 0);
        const cake = m(new T.CylinderGeometry(.17, .17, .16, 24), '#fff3e3', 0, .2, 0);
        m(new T.CylinderGeometry(.175, .175, .04, 24), '#' + acc.clone().lerp(new T.Color('#ffffff'), .3).getHexString(), 0, .29, 0);
        m(new T.SphereGeometry(.05, 10, 8), '#e2465b', 0, .34, 0);
      }
    }
    return g2;
  }
  function feed(kind) {
    closeTray();
    if (s.asleep) { say('すやすや…'); return; }
    const ok = Care.canEat(s, kind);
    if (ok === 'none') { say('もうないよ'); return; }
    if (ok === 'full') { stopAll(); faceCamera(); me.doAct('no'); Sound.no(); say('おなか いっぱい'); return; }
    stopAll();
    if (foodObj) home.bowl.remove(foodObj);
    foodObj = foodMesh(kind); home.bowl.add(foodObj);
    Sound.pop();
    const spot = home.bowlPos.clone().add(new T.Vector3(0, 0, .55));
    walkTo(spot, {then: () => {
      face(home.bowlPos);
      if (kind === 'fav') say(foodName + '！', 1.6);
      const dur = kind === 'basic' ? 2.4 : 2;
      doFor(dur, 'eat', 'eat', () => {
        if (foodObj) { home.bowl.remove(foodObj); foodObj = null; }
        const g = Care.eat(s, kind, Date.now());
        faceCamera();
        if (kind === 'fav') { me.doAct('happy'); Sound.happy(); hearts(6); say('だいすき！'); }
        else { me.doAct('happy'); Sound.happy(); hearts(2); say(['おいしい！', 'もぐもぐ ごちそうさま', 'まんぷく〜'][Math.floor(Math.random() * 3)]); }
        grew(g); save(); refresh();
      });
    }});
  }

  // ---- あそぶ ----
  function startBall() {
    closeTray(); if (s.asleep) { say('すやすや…'); return; }
    stopAll();
    const mesh = new T.Mesh(new T.SphereGeometry(.2, 20, 14), new T.MeshStandardMaterial({color: '#7cc6fe', roughness: .5}));
    const stripe = new T.Mesh(new T.TorusGeometry(.2, .03, 8, 24), new T.MeshStandardMaterial({color: '#ffffff'})); mesh.add(stripe);
    mesh.position.set((Math.random() - .5) * 3, .2, (Math.random() - .5) * 2); scene.add(mesh);
    ball = {mesh, vel: new T.Vector3((Math.random() - .5) * 3, 0, (Math.random() - .5) * 3), kicks: 0, t: 0};
    Sound.pop(); say('ボールだ！', 1.4);
  }
  function ballStep(dt) {
    if (!ball) return;
    const b = ball, p = b.mesh.position;
    b.t += dt;
    p.addScaledVector(b.vel, dt); b.vel.multiplyScalar(Math.pow(.45, dt));
    const B = home.bounds;
    if (p.x < B.minX || p.x > B.maxX) { b.vel.x *= -.8; p.x = Math.max(B.minX, Math.min(B.maxX, p.x)); }
    if (p.z < B.minZ || p.z > B.maxZ) { b.vel.z *= -.8; p.z = Math.max(B.minZ, Math.min(B.maxZ, p.z)); }
    b.mesh.rotation.x += b.vel.z * dt * 5; b.mesh.rotation.z -= b.vel.x * dt * 5;
    if (busy > 0) return;
    const d = me.root.position.distanceTo(tmp.set(p.x, 0, p.z));
    if (d < .45 + .2 * Care.SIZE[s.stage]) {
      const dir = tmp.set(p.x, 0, p.z).sub(me.root.position).setY(0).normalize();
      b.vel.copy(dir.multiplyScalar(3.2 + Math.random())).applyAxisAngle(new T.Vector3(0, 1, 0), (Math.random() - .5) * .8);
      b.kicks++; Sound.kick(); goal = null;
      if (b.kicks >= 4 || b.t > 18) {
        const g = Care.play(s, Date.now());
        scene.remove(b.mesh); ball = null;
        faceCamera(); me.doAct('spin'); Sound.happy(); hearts(4); say('たのしかった！');
        grew(g); save(); refresh();
      } else { me.doAct('happy'); doFor(.5, 'kick', 'idle'); }
    } else if (!goal) walkTo(p, {run: true, near: .3, follow: p});
  }
  function startBath() {
    closeTray(); if (s.asleep) { say('すやすや…'); return; }
    stopAll(); faceCamera();
    say('あわあわ〜', 2.5); Sound.splash();
    for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(new T.SphereGeometry(.05 + Math.random() * .08, 12, 8), new T.MeshStandardMaterial({color: '#e8f6ff', roughness: .05, transparent: true, opacity: .55, depthWrite: false}));
      const a = Math.random() * 6.28, r = .3 + Math.random() * .4;
      m.position.set(me.root.position.x + Math.cos(a) * r, Math.random() * .8, me.root.position.z + Math.sin(a) * r);
      scene.add(m); bubbles.push({m, v: .2 + Math.random() * .5, life: 2 + Math.random() * 1.5});
    }
    me.doAct('spin', 1.4);
    doFor(2.6, 'bath', 'idle', () => { const g = Care.bath(s, Date.now()); me.doAct('happy'); Sound.happy(); say('さっぱり！'); hearts(2); grew(g); save(); refresh(); });
  }

  // ---- ねる ----
  function goSleep() {
    if (s.asleep) { wakeUp(true); return; }
    if(!['home','upstairs'].includes(zone)){changeZone(expanded().open.upstairs?'upstairs':'home',true);return;}
    stopAll(); Sound.pop();
    walkTo(new T.Vector3(home.bedPos.x, 0, home.bedPos.z + .9), {then: () => {
      me.root.position.set(home.bedPos.x, home.bedPos.y, home.bedPos.z);
      me.root.rotation.y = 0;
      expanded().sleep=zone; Care.sleep(s); me.setState('sleep'); Sound.yawn(); save(); refresh();
    }});
  }
  function wakeUp(byTap) {
    delete expanded().sleep; Care.wake(s); me.root.position.set(home.bedPos.x, 0, home.bedPos.z + 1);
    me.setState('idle'); faceCamera(); me.doAct(byTap ? 'surprise' : 'yawn');
    say(byTap ? 'ふぁ… おはよう' : 'よくねた！'); Sound.happy(); save(); refresh();
  }

  function changeZone(next,doze=false){
    if(mode!=='home'||furnEdit||changingScene||!houseZones.includes(next)||(next!=='home'&&!expanded().open[next]))return false;
    if(s.asleep){say('おきてから いどうしよう',1.7);return false;}
    if(next===zone){if(doze)goSleep();return true;}
    closePanels();closeTray();stopAll();cleanupPlay();
    return fadeTo(()=>{
      showHouse(next); setHomeLook();
      me.root.position.set(.0,0,.66);me.root.rotation.y=0;me.setState('idle');
      if(buddy){buddy.root.position.set(.82,0,.97);buddy._roam=null;}
      Object.assign(userCam,{yaw:0,pitch:0,zoom:1});snapCam=true;autoCam=null;quietT=0;
      if(doze)goSleep();else say(houseNames[next]+'だよ',1.2);
      save();refresh();
    });
  }
  function doBuild(z){
    if(mode!=='home'||s.asleep||furnEdit||changingScene||!canBuild(z))return false;
    for(const [k,n] of Object.entries(housePlan[z].req))s.bag[k]-=n;
    expanded().open[z]=true;save();Sound.happy();return changeZone(z);
  }

  // ---- おでかけ ----
  let trip = {};
  let changingScene = false;
  function fadeTo(fn) {
    if (changingScene) return false;
    changingScene = true;
    const f = $('fade'); stage.classList.add('is-changing'); f.style.opacity = 1;
    try { Sound.whoosh(); } catch (e) { oops('きりかえの おと', e); }
    setTimeout(() => {
      changingScene = false; // Enter may request a recovery transition.
      try { fn(); } catch (e) { oops('がめんの きりかえ', e); }
      finally { if (!changingScene) { f.style.opacity = 0; stage.classList.remove('is-changing'); } }
    }, 380);
    return true;
  }
  // おでかけ手帳。未完了の操作は保存せず、達成した結果だけをキャラに残す。
  const life=()=>{
    const L=s.life&&typeof s.life==='object'&&!Array.isArray(s.life)?s.life:(s.life={});
    // Early or partially written saves sometimes only have the play counts.
    // Fill missing keys; do not reset an existing garden, friends or outing data.
    if(!L.done||typeof L.done!=='object')L.done={};
    if(!L.pals||typeof L.pals!=='object')L.pals={};
    if(!Array.isArray(L.beds))L.beds=[];
    if(!Array.isArray(L.paths))L.paths=[];
    return L;
  };
  const seasons=['はる','なつ','あき','ふゆ'], season=()=>Math.floor((new Date().getMonth()+10)%12/3);
  const routes=[
    ['さかなつり','dodge',[[8.65,-1.30]],'おさかなを まってね'],
    ['むしとり','aim',[[-5,8]],'ちょうちょを つかまえて'],
    ['おはなばたけ','status-mood',[[2,5]],'たねを まこう'],
    ['たからさがし','quest',[[-3,4],[-6,0],[-10,-7]],'あしあとを たどろう'],
    ['ピクニック','food',[[4,1]],'おやつに しよう'],
    ['はっぱの ふね','outing',[[11.05,-1.54]],'ふねを すすませよう'],
    ['まいごさがし','status-bond',[[-3,-4],[-7,5]],'おうちまで いっしょに'],
    ['しゃしん','camera',[[ -11,-7]],'はなの アーチを とろう'],
    ['おてがみ','book',[[0,5],[-7,5]],'ふうしゃへ とどけよう'],
    ['ひみつきち','craft',[[6,7]],'きのえだを あつめよう'],
    ['はしの しゅうり','home',[Field.brookPoint(Field.BROOK.repairX,1.48)],'いたを はめよう'],
    ['きのみの き','play',[[3,-2]],'きのみを うめよう']
  ];
  // 手帳の並びは表示用。元の行き先ID・達成データ・自動案内は変えない。
  const trailGroups=[
    ['みつける','sky',[0,1,3,6]],
    ['つくる・そだてる','leaf',[2,11,9,10]],
    ['のんびり','peach',[4,5,7,8]]
  ];
  const trailArt=i=>'icons/'+(i===7?'camera':'trail'+i)+'.svg';
  const land=document.createElement('div');
  land.innerHTML=`
    <div id="ramble" hidden>
      <section role="dialog" aria-labelledby="trailTitle" aria-describedby="trailHelp">
        <header><div><div class="trailName"><b id="trailTitle"></b><span id="trailCount"></span></div>
          <div id="trailHelp">えらぶと そこまで あるくよ</div></div>
          <button id="closeMap">とじる</button></header>
        <div class="outing-map-tabs" role="group" aria-label="あそびの 手帳">
          <button type="button" id="showPlayMap" aria-pressed="true">ちず</button>
          <button type="button" id="showPlayList" aria-pressed="false">あそび 一覧</button>
        </div>
        <div id="outingAtlas" class="outing-atlas">
          <div class="atlas-canvas"><canvas id="outingMap" role="img" aria-label="外のちず。行き先は あそび一覧からも えらべます。"></canvas>
            <div class="atlas-zoom"><button id="outMinus" type="button" aria-label="縮小" disabled>−</button><button id="outPlus" type="button" aria-label="拡大">＋</button></div>
          </div>
          <div class="atlas-destination"><span id="outingPick">遊びの マークを おしてみよう</span><button id="outingAim" type="button" hidden>あんない</button></div>
        </div>
        <div id="trails" hidden></div>
      </section>
    </div>
    <div id="route" hidden>
      <div class="trailPlace"><span id="trailBearing" aria-hidden="true"><i></i></span>
        <span id="trailDestination"></span></div>
      <button id="goSpot" aria-live="polite"></button>
      <button id="cancelSpot" aria-label="あんないを やめる">×</button>
    </div>
    <div id="playSigns" aria-hidden="true"></div>
    <section id="playNearby" aria-label="ここで あそぶ" hidden>
      <span class="playHead">ここで あそぶ</span><div id="playActions"></div>
    </section>`;
  stage.append(...land.children);
  const bookBtn=document.createElement('button');
  bookBtn.id='walkBook';bookBtn.setAttribute('aria-controls','ramble');
  bookBtn.setAttribute('aria-expanded','false');
  bookBtn.innerHTML='<img class="ico" src="icons/map.svg" alt="">あそびをえらぶ';
  $('outNav').append(bookBtn);
  let outing=null,meter=0,landOwner=null,landStamp='',garden=null,boat,lost,picnic,lostCover,picnicTimer=0;
  const goSpot=$('goSpot'), routeHud=$('route');
  const playSigns=$('playSigns'),playNearby=$('playNearby'),playActions=$('playActions');
  const bank=Field.BROOK, bridgeFar=Field.brookPoint(bank.repairX,-1.46);
  const secretBase=SecretBase.create({
    T,stage,life,save,say,photos:()=>photoList(),photo:()=>takePhoto(),
    relax:()=>{ me.doAct('happy');buddy?.hop();Sound.happy(); },
    souvenirs:()=>['flower','stone','goldleaf','fluff'].filter(k=>(s.bag[k]||0)>0).map(k=>({key:k,name:itemName(k)})),
    enter(front,center){
      stopAll();closePanels();closeTray();
      const [x,z]=secretBase.isInside()?center:front;
      me.root.position.set(x,0,z);me.root.rotation.y=0;snapCam=true;
      me.doAct('happy');buddy?.hop();
    },
    leave(was,front){
      if(was){me.root.position.set(front[0],0,front[1]+.46);me.root.rotation.y=0;}
      camYaw=0;snapCam=true;
    },
    onComplete(){
      const L=life();if(!L.done[9]){L.done[9]=1;gain('apple',1);window.Net?.recordAction?.('outing',9);}
      save();
    },
    fx(type,point){
      if(type==='find'||type==='complete'){
        Sound.happy();stamps.pop(point?new T.Vector3(point[0],0,point[1]):me.root.position,'treasure',adv.lite());
      }else Sound.pop();
    }
  });
  const spotsForPlay=routes.map((r,i)=>({i,point:r[2][0],tag:'main',site:i===0?1:i===1?2:null}));
  spotsForPlay.push({i:0,point:Field.brookPoint(.62,1.42),tag:'river',site:0});
  spotsForPlay.push({i:10,point:bridgeFar,tag:'far',site:null,repairedOnly:true});
  for(const [twig,point] of SecretBase.anchors.entries())spotsForPlay.push({i:9,twig,point,tag:'twig'+twig,site:null});
  const localArt=o=>Number.isInteger(o.twig)?'icons/outing-twigs.svg':trailArt(o.i);
  for(const o of spotsForPlay){
    const marker=document.createElement('span');marker.hidden=true;
    const img=document.createElement('img');img.src=localArt(o);img.alt='';marker.append(img);playSigns.append(marker);o.marker=marker;
  }
  const playVector=new T.Vector3(), worldVector=new T.Vector3();
  const compactActions=['つる','むしとり','たねを まく','たからさがし','ピクニック','はっぱの ふね','まいごさがし','しゃしん','てがみを ひろう','ひみつきち','はしを なおす','きのみを うめる'];
  let catchArt=null,lastCatch=null,showUntil=0;
  const tankId=k=>/^(aqua|terra)[1-9][0-9]*$/.test(k);
  const nature=Nature.create({T,renderer,inRoom:()=>mode==='home',editRoom:furnEditOn,levelUp,placedAnywhere:id=>!!whereFurn(id),state:()=>s,save,lite:()=>adv.lite(),
    won(a){lastCatch=a;
      const i=a.fish?0:1,L=life();
      trip['nature'+a.id]=(trip['nature'+a.id]||0)+1;updateFound();
      if(!L.done[i])gain(i?'fluff':'stone');
      L.done[i]=(L.done[i]||0)+1;save();window.Net?.recordAction?.('outing',i);
      me.doAct('happy');buddy?.hop();stamps.pop(me.root.position,'treasure',adv.lite());
    },
    leave(){
      quietT=0;idleT=6;clearTrail();
      if(lastCatch&&mode==='field'){
        faceCamera();me.doAct('happy');say(lastCatch.name+'！',1.9);
        catchArt?.remove();catchArt=nature.art(lastCatch);catchArt.className='myCatch';
        fx.append(catchArt);showUntil=performance.now()+2350;lastCatch=null
      }
    }
  });
  $('aquaBtn').onclick=()=>{closePanels();closeTray();clearTrail();nature.manager(true)};
  $('natureBook').onclick=()=>{closePanels();closeTray();clearTrail();nature.book()};
  let lookNext=0,plantedOutingTree=null;
  const trailDial=$('trailBearing'),trailPointer=trailDial.firstElementChild;
  const trailDestination=$('trailDestination'),ramble=$('ramble');
  const outingName=['fish','bug','flower','treasure','picnic','boat','friend','camera','note','base','bridge','field'];
  const outingShort=['つり','むし','はな','たから','おやつ','ふね','まいご','しゃしん','手がみ','ひみつきち','はし','木の実'];
  const outingColor=['#598f9a','#b57653','#c27583','#c18251','#b77860','#548c88','#c18092','#628f9b','#a47888','#5c8b71','#946e50','#9c8752'];
  let outChoice=null,outTips=[];
  const outingView=window.PaperAtlas.mount($('outingMap'),{
    isOpen:()=>!ramble.hidden&&!$('outingAtlas').hidden,
    select(i){if(!Number.isInteger(i))return;outChoice=i;Sound.pop();paintOutingMap();}
  });
  function chooseTrail(i){
    ramble.hidden=true;bookBtn.setAttribute('aria-expanded','false');
    outing={i,j:0,n:0,t:0,spot:spotsForPlay[i],near:false};routeHud.hidden=false;seek();
    const [x,z]=routes[i][2][0],p=me.root.position;
    guideDisplay(outing,x-p.x,z-p.z,goal?.life?'あるいてるよ…':'あんないする');
  }
  function paintOutingMap(){
    const chosen=$('outingPick'),i=outChoice,L=life();
    $('outingAim').hidden=i===null;
    if(i!==null){
      const b=document.createElement('b'),small=document.createElement('small');
      b.textContent=routes[i][0];small.textContent=(outTips[i]||routes[i][3])+(L.done[i]?'　✓ あそんだよ':'');
      chosen.replaceChildren(b,small);
    }else chosen.textContent='遊びの マークを おしてみよう';
    const pt=me.root.position,a=Field.BROOK,v=(u,t=0)=>Field.brookPoint(u,t);
    const road=(x,z,u,w,r=1.08)=>[[x,z],[u,w],r];
    const turn=Math.PI/2-a.yaw;
    const roads=[road(-4.8,4.5,-13,-12,.79),road(0,14.8,.3,10,1.13),road(.3,10,-4.8,4.5,.92),
      road(.3,10,8.4,-1.25),road(.3,10,-1,-3),road(...v(a.repairX-.70,2.85),...v(a.repairX,1.12),.78),
      road(...v(a.repairX-.71,-2.7),...v(a.repairX,-1.12),.78)];
    const areas=[{id:'house',x:0,z:13.6,r:4.2},{id:'field',x:0,z:2.2,r:6.5},{id:'river',x:8.8,z:-1.55,r:5.1},
      {id:'hana',x:-6,z:-4,r:4.4},{id:'shroom',x:5.92,z:7.76,r:3.3}];
    const coords=routes.map(r=>r[2][0]);
    const nodes=routes.map((r,j)=>({id:j,name:r[0],short:outingShort[j],icon:outingName[j],color:outingColor[j],
      x:coords[j][0],z:coords[j][1],done:!!L.done[j],visited:true}));
    nodes.push({id:'house',name:'おうち',short:'おうち',icon:'house',color:'#b27548',x:0,z:14.2,visited:true});
    // Use the walkable route as a highlighted guide, with the repaired bridge
    // in the same state as the field's collider.
    const path=i!==null?Field.pathTo(pt,...coords[i],field.colliders,.28,!!L.done[10]):null;
    outingView.paint({mode:'out',bounds:[-16,-16,17.3,17.7],areas,roads,nodes,
      rivers:[{r:a.halfWidth,pairs:[[v(a.mid-a.halfLength),v(a.mid+a.halfLength)]]}],
      bridges:[{x:v(a.bridgeX)[0],z:v(a.bridgeX)[1],angle:turn,len:2.4,width:1.5},{x:v(a.repairX)[0],z:v(a.repairX)[1],angle:turn,len:2.4,width:1.45,closed:!L.done[10]}],
      ponds:[{x:9,z:-5,r:3}],position:[pt.x,pt.z],yaw:me.root.rotation.y,path,pathEnd:i===null?null:coords[i],choice:i});
  }
  function outingViewMode(map){
    $('outingAtlas').hidden=!map;$('trails').hidden=map;
    $('showPlayMap').setAttribute('aria-pressed',String(map));$('showPlayList').setAttribute('aria-pressed',String(!map));
    if(map){paintOutingMap();}
  }
  $('showPlayMap').onclick=()=>{Sound.pop();outingViewMode(true);};
  $('showPlayList').onclick=()=>{Sound.pop();outingViewMode(false);};
  $('outingAim').onclick=()=>{if(outChoice!==null)chooseTrail(outChoice);};
  const zoomOutMap=v=>{const k=outingView.zoom(v);$('outMinus').disabled=k<=1.01;$('outPlus').disabled=k>=1.87;};
  $('outMinus').onclick=()=>zoomOutMap(-.44);$('outPlus').onclick=()=>zoomOutMap(.44);
  // The clue branches and the treasure are physical scene props, not quiz answers.
  const treasureBranches=[
    {from:[-3,4],next:[-6,0],wrong:[.0,.9]},
    {from:[-6,0],next:[-10,-7],wrong:[-1.4,-4.1]}
  ];
  const treasureTrail=new T.Group();treasureTrail.visible=false;field.group.add(treasureTrail);
  function clearTreasureArt(){
    treasureTrail.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});treasureTrail.clear();
  }
  function paintTreasure(u){
    clearTreasureArt();
    const segment=treasureBranches[u.j];
    function oval(x,z,w,l,rot,material,h=.059){
      const mesh=new T.Mesh(new T.CircleGeometry(1,12),material);
      mesh.rotation.set(-Math.PI/2,0,rot);mesh.scale.set(w,l,1);
      mesh.position.set(x,h,z);treasureTrail.add(mesh);return mesh;
    }
    const color=c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.86});
    if(segment){
      const {from,next,wrong}=segment,dx=next[0]-from[0],dz=next[1]-from[1],angle=Math.atan2(-dx,-dz);
      for(let j=1;j<=5;j++){
        const a=j/5.9,off=(j%2?.16:-.16);
        const x=from[0]+dx*a+off*Math.cos(angle),z=from[1]+dz*a+off*Math.sin(angle);
        oval(x,z,.20,.27,angle,color('#e9c488'));
        oval(x,z,.16,.224,angle,color('#755136'),.064);
        for(let k=-1;k<=1;k++){
          const toeX=x+dx*.043+k*.12*Math.cos(angle),toeZ=z+dz*.043+k*.12*Math.sin(angle);
          oval(toeX,toeZ,.065,.087,angle,color('#e9c488'),.061);
          oval(toeX,toeZ,.046,.066,angle,color('#755136'),.068);
        }
        if(j%2===0){
          oval(x+.24,z+.09,.061,.25,angle+.78,color('#aaba64'),.063);
          oval(x+.3,z+.18,.062,.24,angle+.53,color('#73954a'),.064);
        }
      }
      for(let j=1;j<=3;j++)oval(from[0]+(wrong[0]-from[0])*j/3.4,from[1]+(wrong[1]-from[1])*j/3.4,.08,.223,.8*j,color('#a4a768'),.060);
    }else{
      const [x,z]=treasureBranches[1].next;
      const mound=new T.Mesh(new T.SphereGeometry(1,14,8),new T.MeshStandardMaterial({color:'#916b45',roughness:1}));
      mound.position.set(x,.035,z);mound.scale.set(.57,.25,.48);treasureTrail.add(mound);
      for(let i=0;i<5;i++)oval(x+Math.cos(i*1.23)*.49,z+Math.sin(i*1.23)*.40,.035,.08,i,color('#c5ab65'),.065);
    }
    treasureTrail.visible=true;
  }
  function frameTreasure(segment,p){
    // Frame both trails, rather than pointing at the correct fork.
    if(!segment)return;
    const midX=(segment.next[0]+segment.wrong[0])/2,midZ=(segment.next[1]+segment.wrong[1])/2;
    camYaw=Math.atan2(p.x-midX,p.z-midZ);
  }
  function treasureRoute(u,p){
    const segment=treasureBranches[u.j];
    if(segment&&Math.hypot(p.x-segment.next[0],p.z-segment.next[1])<1.42){
      u.j++;u.hint=false;u.wrong=false;paintTreasure(u);frameTreasure(treasureBranches[u.j],p);(Sound.trailClue||Sound.pick)();
      say(u.j===2?'つちが もりあがってる！':'あしあとが つづいてる！',1.8);
      buddy?.hop();
    }else if(segment&&!u.wrong&&Math.hypot(p.x-segment.wrong[0],p.z-segment.wrong[1])<1.05){
      u.wrong=true;say('ここは はっぱだけ。あしあとを さがそう',2.2);
      Sound.pop();
    }
    const [x,z]=treasureBranches[Math.min(u.j,1)].next;
    const dig=u.j===2&&withinPlay([x,z],1.55);
    routeHud.hidden=false;goSpot.disabled=false;
    const title=u.j===2?'つちの やま':'あしあと '+(u.j+1)+'/2';
    if(trailDestination.textContent!==title)trailDestination.textContent=title;
    const label=dig?'つちを はらう':u.hint?'ここを みよう':'ヒント';
    if(goSpot.textContent!==label)goSpot.textContent=label;
    trailDial.classList.toggle('arrived',!u.hint||dig);
    if(u.hint&&!dig){
      const m=camera.matrixWorld.elements,dx=x-p.x,dz=z-p.z;
      const bearing=Math.round(Math.atan2(dx*m[0]+dz*m[2],dx*m[4]+dz*m[6])*180/Math.PI);
      trailPointer.style.transform='rotate('+bearing+'deg)';
    }
  }
  function startTreasure(u){
    stopAll();u.treasure=true;u.j=0;u.hint=false;u.wrong=false;
    paintTreasure(u);frameTreasure(treasureBranches[0],me.root.position);snapCam=true;
    say('あしあとが つづいてる。どっちかな？',2.3);
    treasureRoute(u,me.root.position);
  }
  function useTreasure(u){
    const [x,z]=treasureBranches[1].next;
    if(u.j===2&&withinPlay([x,z],1.55)){
      stopAll();
      window.OutingCraft?.open(3,u,s,result=>{
        if(!result?.treasure||outing!==u||mode!=='field')return;
        const L=life(),discovered=window.KechaoWorkbench?.discover('bench')===true;
        if(!L.done[3])gain('goldleaf',1);
        if(discovered)gain('kiwood',1);
        L.done[3]=(L.done[3]||0)+1;save();window.Net?.recordAction?.('outing',3);
        stamps.pop(me.root.position,'treasure',adv.lite());Sound.happy();buddy?.hop();
        say(discovered?'はなの ベンチの つくりかた！':'おたから みっけ！',2.6);clearTrail();
      });return;
    }
    if(u.hint){
      const end=treasureBranches[Math.min(u.j,1)].next;
      seek(end);return;
    }
    u.hint=true;buddy?.hop();(Sound.trailClue||Sound.pop)();
    say(buddy?'おともが くんくん。矢印の ほうへ！':'あしあとの むきに 矢印を だしたよ',2.6);
    treasureRoute(u,me.root.position);
  }
  function clearTrail(){
    if(outing&&goal?.life){goal=null;me.setState('idle');}
    if(outing?.treasure){treasureTrail.visible=false;clearTreasureArt();stopAll();}
    outing=null;routeHud.hidden=true;ramble.hidden=true;
    bookBtn.setAttribute('aria-expanded','false');
    if(boat)boat.visible=lost.visible=picnic.visible=false;
  }
  $('cancelSpot').onclick=$('closeMap').onclick=()=>{
    clearTrail();bookBtn.focus({preventScroll:true});
  };
  bookBtn.onclick=()=>{
    if(!ramble.hidden){$('closeMap').click();return;}
    secretBase.close();clearTrail();closePanels();closeTray();stopAll();Sound.unlock();Sound.pop();hint('');
    const L=life(),trails=$('trails');
    const tips=['影と ウキを みよう','葉や 灯りを しらべる','色を えらぶ','しるしを たどる',
      'おやつを えらぶ','流れを えらぶ','草の ゆれを さがす','ポーズを えらぶ',
      '印を えらんで とどける',secretBase.tip(),
      L.done[10]?'はしを わたる':'ぴったりの 板を えらぶ',L.tree==null?'どんな木を うえる？':'そだてた 木を みる'];
    outTips=tips;outChoice=null;
    $('trailTitle').textContent=seasons[season()]+'の あそび';
    $('trailCount').textContent='あそんだ '+routes.filter((_,i)=>L.done[i]).length+' / '+routes.length;
    trails.replaceChildren();
    for(const [title,tint,ids] of trailGroups){
      const group=document.createElement('div');
      group.className='trailGroup '+tint;group.setAttribute('role','group');group.setAttribute('aria-label',title);
      const head=document.createElement('h3');head.textContent=title;group.append(head);
      for(const i of ids){
        const name=routes[i][0],el=document.createElement('button');
        el.dataset.trail=i;el.classList.toggle('done',!!L.done[i]);
        el.setAttribute('aria-label',name+'。'+tips[i]+(L.done[i]?'。あそんだよ':''));
        el.innerHTML='<img src="'+trailArt(i)+'" alt=""><span>'+name+'<small>'+tips[i]+'</small></span>';
        el.onclick=()=>chooseTrail(i);
        group.append(el);
      }
      trails.append(group);
    }
    ramble.hidden=false;bookBtn.setAttribute('aria-expanded','true');trails.scrollTop=0;
    outingView.reset();$('outMinus').disabled=true;$('outPlus').disabled=false;outingViewMode(true);
    $('closeMap').focus({preventScroll:true});
  };
  ramble.addEventListener('keydown',e=>{if(e.key==='Escape')$('closeMap').click();});
  // 画面上の方角に合わせ、目的地までの向きを示す。経路の判定とは独立。
  function guideDisplay(u,dx,dz,label){
    routeHud.hidden=!!u.near;
    const [name,,places]=routes[u.i],moving=!u.near&&!!goal?.life;
    const title=name+(places.length>1?' '+(u.j+1)+'/'+places.length:'');
    if(trailDestination.textContent!==title)trailDestination.textContent=title;
    if(goSpot.textContent!==label)goSpot.textContent=label;
    if(goSpot.disabled!==moving)goSpot.disabled=moving;
    goSpot.classList.toggle('ready',!!u.near);
    trailDial.classList.toggle('arrived',!!u.near);
    if(!u.near){
      const m=camera.matrixWorld.elements;
      const bearing=Math.round(Math.atan2(dx*m[0]+dz*m[2],dx*m[4]+dz*m[6])*180/Math.PI);
      if(u.bearing!==bearing){u.bearing=bearing;trailPointer.style.transform='rotate('+bearing+'deg)';}
    }
  }
  function rebuild(){
    const L=life(),craft=L.outingCraft||{},repair=outing?.i===10?outing.n:0,key=[season(),L.done[6],L.done[10],repair,L.beds.length,secretBase.key(),L.tree,L.paths.length,s.outings,craft.rev||0].join('|');
    if(landOwner===L&&key===landStamp)return;
    landOwner=L;landStamp=key;
    if(!garden){
      garden=new T.Group();field.group.add(garden);
      const k=Wonders.kit(T,field.group);
      boat=k.groupAt(0,.12,0);k.orb('#90c748',0,0,0,.38,.065,.17,boat);k.box('#905021',0,.16,0,.03,.35,.03,boat);k.box('#ffe1ae',.095,.25,0,.19,.17,.02,boat);
      lost=Otomo.make(T,'usagi',false).root;lost.scale.setScalar(.52);field.group.add(lost);
      lostCover=k.groupAt(-3,0,-4);
      for(let j=0;j<3;j++){
        const tuft=k.groupAt((j-1)*.43,0,0,lostCover);
        for(let v=0;v<5;v++){const a=k.orb(v%2?'#83a964':'#638c54',(v-2)*.066,.18,-.034*v,.09,.19,.069,tuft);a.rotation.z=(v-2)*.37;}
      }
      lostCover.visible=false;
      picnic=k.groupAt(4,.045,1);k.box('#fff4be',0,0,0,2.5,.035,1.9,picnic);
      for(let j=-3;j<=3;j++)k.box('#ee7f66',j*.33,.023,0,.135,.01,1.86,picnic);
      for(let j=0;j<3;j++)k.orb(j?'#ff6650':'#ffc853',j*.26,.16,.53,.14,.14,.14,picnic);
      boat.visible=lost.visible=picnic.visible=false;
    }
    const mats=new Set(),geos=new Set();
    garden.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});
    garden.clear();geos.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());
    const K=Wonders.kit(T,garden), {orb,box}=K,palette=['#ffb1cc','#8aca58','#ef993e','#e0f5ff'],hue=palette[season()];
    const flowers=[];
    function flower(x,z,grown,paint=hue){
      box('#639942',x,.15,z,.036,.29,.036);
      if(grown){
        for(let k=0;k<5;k++)flowers.push([paint,x+.095*Math.cos(k*1.257),.32,z+.095*Math.sin(k*1.257),.079,.072,.079]);
        flowers.push(['#ffe062',x,.376,z,.074,.07,.074]);
      }else orb('#b4e46d',x,.28,z,.126,.087,.058);
    }
    const flowerSlots=window.OutingMemory?.bedding(L)||[];
    L.beds.forEach((n,i)=>{
      const [x,z]=window.OutingMemory?.positions[flowerSlots[i]]||[1.5+i%4*.43,4.3-Math.floor(i/4)*.5];
      flower(x,z,n<s.outings,window.OutingCraft?.flowers.find(v=>v[0]===craft.flower?.[i])?.[2]||hue);
    });
    L.paths.forEach(([x,z])=>flower(x+.46,z,true));
    if(flowers.length)Wonders.bunch(T,garden,flowers);
    plantedOutingTree=null;
    if(L.tree!=null){
      const a=Math.min(1,.43+.25*(s.outings-L.tree)+.08*(craft.waterAt===s.outings));
      const x=3,z=-2.9;
      plantedOutingTree=Field.storyTree?.(T,garden,{x,z,height:3.7*a,variant:craft.tree==='berry'?1:0});
      if(!plantedOutingTree){
        const group=K.groupAt(x,0,z);
        box('#986341',0,.55*a,0,.19*a,1.12*a,.19*a,group);
        orb('#71934d',0,1.42*a,.02,.74*a,.66*a,.68*a,group);
      }
      if(s.outings-L.tree>=2&&craft.lastFruit!==s.outings){
        const col=craft.tree==='berry'?'#8055a8':'#bb554d';
        const fruitPos=[[-.48,1.84,.37],[.29,1.69,.42]].slice(0,window.OutingMemory?.harvestCount(L,s.outings)||1);
        for(const [dx,y,dz] of fruitPos)orb(col,x+dx,y,z+dz,.10,.11,.10);
      }
    }
    secretBase.paint(garden,K);
    const bridge=K.groupAt(bank.x,.018,bank.z,garden);bridge.rotation.y=bank.yaw;
    for(const side of [-1,1]){
      const x=bank.repairX+side*.69;
      for(const v of [-1.04,1.04])box('#8b5a3d',x,.22,v,.12,.48,.13,bridge);
      if(L.done[10])box('#ab7048',x,.32,0,.10,.11,2.16,bridge);
      else for(const v of [-.91,.91]){const beam=box('#b47751',x,.095,v,.10,.11,.38,bridge);beam.rotation.y=side*.22;}
    }
    for(const [i,v] of (L.done[10]?[-.96,-.72,-.48,-.24,0,.24,.48,.72,.96]:[-.98,-.75,.75,.98,...[-.50,.50].slice(0,repair)]).entries()){
      const plank=box(i%2?'#d09257':'#e2ae71',bank.repairX,.080,v,1.43,.08,.235,bridge);
      if(!L.done[10])plank.rotation.y=(i%2?1:-1)*.12;
    }
    if(L.done[6]){orb('#fff0cd',-6,.36,4.85,.33,.36,.31);for(const a of [-1,1]){orb('#ffe5bd',-6+.13*a,.77,4.85,.084,.217,.088);orb('#593c32',-6+.109*a,.41,5.14,.031,.044,.039)}}
  }
  function trailPoint(o){return o.j===0&&o.spot?o.spot.point:routes[o.i][2][o.j];}
  function withinPlay(point,r=1.8){
    const p=me.root.position,[x,z]=point;
    if(Math.hypot(p.x-x,p.z-z)>r)return false;
    return !Field.lineWater(x,z,p.x,p.z,.01,!!life().done[10]);
  }
  function playObscured(){
    return mode!=='field'||secretBase.isOpen()||stage.classList.contains('is-changing')||
      ['ramble','panel','menu','tray','book','trip','photoDlg','nature','credit','outingCraftDialog','outingWaterDialog','secretBaseDialog'].some(id=>{const q=$(id);return q&&!q.hidden&&(q.tagName!=='DIALOG'||q.open);});
  }
  function localLabel(i,u,L){
    if(i===4)return 'おやつを えらぶ';
    if(i===5)return 'ふねを ながす';
    if(i===8&&u?.j)return 'てがみを わたす';
    if(i===6&&u?.j)return 'おうちだよ';
    if(i===3&&u?.j===2)return 'ここを ほる';
    if(i===3&&u?.j===1)return 'あしあとを おう';
    if(i===9)return secretBase.title(u?.spot?.twig);
    if(i===10)return L.done[10]?'はしを わたる':compactActions[i];
    if(i===11&&L.tree!=null)return s.outings-L.tree>=2&&L.outingCraft?.lastFruit!==s.outings?'木の 実を とる':'みずを あげる';
    return compactActions[i];
  }
  let playSignature='';
  function hidePlaySpots(){
    if(playNearby.hidden&&playSignature==='')return;
    playNearby.hidden=true;playSignature='';
    for(const o of spotsForPlay)o.marker.hidden=true;
  }
  function paintPlaySpots(){
    if(playObscured()){
      if(playSigns.dataset.on){for(const o of spotsForPlay)o.marker.hidden=true;delete playSigns.dataset.on;}
      hidePlaySpots();return;
    }
    const p=me.root.position,L=life(), visible=[],near=[];
    for(const o of spotsForPlay){
      if(outing?.treasure&&o.i===3)continue;
      if(o.repairedOnly&&!L.done[10])continue;
      if(Number.isInteger(o.twig)&&!secretBase.active(o.twig))continue;
      const on=outing?.i===o.i&&outing.spot===o;
      const u=on?outing:null, point=u?trailPoint(u):o.point,d=Math.hypot(p.x-point[0],p.z-point[1]);
      if(withinPlay(point,u?.near?2.03:1.8)){
        // If pond and river both qualify, use the closer of their fishing spots.
        const prior=near.findIndex(q=>q.o.i===o.i);
        if(prior<0)near.push({o,u,d});else if(u||(!near[prior].u&&d<near[prior].d))near[prior]={o,u,d};
      }else if(d<=7.5){
        visible.push({o,point,d});
      }
    }
    near.sort((a,b)=>Number(!!b.u)-Number(!!a.u)||a.d-b.d||a.o.i-b.o.i);
    const cards=near.map(({o,u})=>({o,label:o.i===9?secretBase.title(o.twig):localLabel(o.i,u,L),active:!!u}));
    const sig=cards.map(q=>q.o.i+':'+q.o.tag+':'+q.label+':'+q.active).join('|');
    if(sig!==playSignature){
      playSignature=sig;playActions.replaceChildren();
      for(const {o,label,active} of cards){
        const b=document.createElement('button');b.type='button';b.dataset.playSpot=String(o.i);b.dataset.spotTag=o.tag;
        if(active)b.classList.add('is-guided');
        const art=document.createElement('img');art.src=localArt(o);art.alt='';
        const title=document.createElement('span');title.textContent=label;
        b.setAttribute('aria-label',routes[o.i][0]+'：'+label);b.append(art,title);
        b.addEventListener('click',()=>startPlayAt(o));playActions.append(b);
      }
    }
    playNearby.hidden=!cards.length;
    const w=stage.clientWidth,h=stage.clientHeight;
    const bottom=cards.length?104:routeHud.hidden?55:92;
    const positions=[],keep=new Set();
    for(const {o,point} of visible.sort((a,b)=>a.d-b.d)){
      if(positions.length>=3||near.some(r=>r.o.i===o.i))continue;
      worldVector.set(point[0],.83,point[1]);
      if(playVector.copy(worldVector).applyMatrix4(camera.matrixWorldInverse).z>=-.05)continue;
      playVector.copy(worldVector).project(camera);
      const x=(playVector.x+1)*w/2,y=(1-playVector.y)*h/2;
      if(x<22||x>w-22||y<70||y>h-bottom||positions.some(p=>Math.hypot(x-p[0],y-p[1])<44))continue;
      positions.push([x,y]);keep.add(o);
      o.marker.style.transform='translate3d('+Math.round(x-15)+'px,'+Math.round(y-19)+'px,0)';
      o.marker.hidden=false;
    }
    for(const o of spotsForPlay)if(!keep.has(o))o.marker.hidden=true;
    if(positions.length)playSigns.dataset.on='1';else delete playSigns.dataset.on;
  }
  function startPlayAt(o){
    if(playObscured()||(Number.isInteger(o.twig)&&!secretBase.active(o.twig)))return;
    const same=outing?.spot===o, point=same?trailPoint(outing):o.point;
    if(!withinPlay(point,same&&outing.near?2.03:1.8))return;
    if(!same){
      clearTrail();
      outing={i:o.i,j:0,n:0,t:0,spot:o,near:true};
    }else outing.near=true;
    if(goal)stopAll();
    Sound.unlock();useTrail();
    paintPlaySpots();
  }

  // 格子で障害物を避ける。指で別の場所を選べばすぐに中断できる。
  function seek(target){
    const u=outing;if(!u)return;
    const [x,z]=target||trailPoint(u),p=me.root.position;
    const queue=[[Math.round(p.x),Math.round(p.z),null]],seen=new Set(),path=[];
    let last=null;
    for(let j=0;j<queue.length&&j<1600;j++){
      let q=queue[j];
      if(Math.hypot(q[0]-x,q[1]-z)<1.4&&!Field.lineWater(q[0],q[1],x,z,.28,!!life().done[10])){last=q;break;}
      for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const X=q[0]+a,Z=q[1]+b,key=X*64+Z;
        if(seen.has(key)||Math.hypot(X,Z)>18)continue;seen.add(key);
        if(Field.lineWater(q[0],q[1],X,Z,.35,!!life().done[10])||field.colliders.some(o=>Math.hypot(X-o.x,Z-o.z)<o.r+.46))continue;
        queue.push([X,Z,q]);
      }
    }
    if(!last){
      const around=Field.pathTo(p,x,z,field.colliders,.28,!!life().done[10]);
      if(!around){say('ちがう みちを ためそう',2);return;}
      path.push(...around);
    } else {
      while(last&&last[2]){path.unshift(last);last=last[2];}
      path.push([x,z]);
    }
    stopAll();
    function next(){
      if(outing!==u||mode!=='field'||!path.length)return;
      let q=path.shift();
      while(path.length>1&&((q[0]===path[0][0]&&path[0][0]===path[1][0])||(q[1]===path[0][1]&&path[0][1]===path[1][1])))q=path.shift();
      walkTo(new T.Vector3(q[0],0,q[1]),{run:true,near:path.length?.15:.61,then:next});goal.life=true;
    }
    next();say(target?'あしあとを たどろう！':routes[u.i][0]+'に いこう！',1.4);Sound.pop();
  }
  function outsideLife(dt){
    rebuild();
    const p=me.root.position,L=life();
    if(buddy&&buddy.kind&&L.pals[buddy.kind]?.seat&&!buddy._remember&&L.pals[buddy.kind].seat.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<2)){
      buddy._remember=true;buddy.hop();say('ここで すわったね！',1.8);
    }
    if(goal&&(meter+=dt)>9&&L.paths.length<12){meter=0;if(!L.paths.some(a=>Math.hypot(a[0]-p.x,a[1]-p.z)<2))L.paths.push([p.x,p.z]);}
    if(picnicTimer>0&&(picnicTimer-=dt)<=0&&outing?.i!==4)picnic.visible=false;
    const u=outing;
    if(lostCover)lostCover.visible=!!(u?.i===6&&!u.j);
    if(!u)return;
    if(u.treasure){treasureRoute(u,p);return;}
    const [x,z]=trailPoint(u);
    if(u.i===6){
      lost.visible=!!u.j;
      if(lostCover){lostCover.position.set(x,0,z);lostCover.children[(s.outings+1)%3].rotation.z=.14*Math.sin(u.t*5);}
      if(u.j){
        const a=me.root.rotation.y,tx=p.x-.50*Math.sin(a)+.52*Math.cos(a),tz=p.z-.50*Math.cos(a)-.52*Math.sin(a);
        const k=Math.min(1,dt*6);lost.position.x+=(tx-lost.position.x)*k;lost.position.z+=(tz-lost.position.z)*k;
        lost.position.y=Field.deckHeight(lost.position.x,lost.position.z,!!L.done[10])+.046*Math.abs(Math.sin(u.t*7));
        lost.rotation.y=a;
      }else lost.position.set(x,0,z);
    }
    u.t+=dt;u.near=withinPlay([x,z],u.near?2.03:1.80);
    let label=goal?.life?'あるいてるよ…':'ここへ いく';
    if(u.near){
      if(goal?.life)stopAll();
      label=['','','たねを まく',u.j===2?'ここを ほる':'あしあとを おう','おやつを たべる','ふねを うごかす',u.j?'おうちだよ':'おいで！', 'しゃしんを とる',u.j?'わたす':'てがみを ひろう',secretBase.title(u.spot?.twig),L.done[10]?'わたる':'はしを なおす',L.tree==null?'うめる':'おみずを あげる'][u.i];
      if(u.i===5){boat.visible=true;boat.position.set(9+u.n*.65,.14+.04*Math.sin(u.t*5),-5.7+u.n*.133);}
      if(u.i===4)picnic.visible=true;
    }
    guideDisplay(u,x-p.x,z-p.z,label);
  }
  function useTrail(choice){
    const u=outing;if(!u||mode!=='field')return;
    if(u.treasure){useTreasure(u);return;}
    if(!u.near){if(!goal?.life)seek();return;}
    const L=life(),i=u.i;
    if(i===3){startTreasure(u);return;}
    if(i===9){const twig=u.spot?.twig;stopAll();clearTrail();secretBase.act(twig);return;}
    if(i<2){
      const site=u.spot?.site;stopAll();me.setState('idle');clearTrail();
      nature.play(i===0,site==null?undefined:site);return;
    }
    if(!choice){
      if(i===5||(i===10&&!L.done[10])){
        if(!window.OutingWater){say('あそびを よみこめなかったよ。もういちど 開いてね。',2.4);return;}
        window.OutingWater.open(i,{finish:()=>{if(outing===u)useTrail({waterGame:true});},cancel:()=>{}});return;
      }
      if(window.OutingMemory?.open(i,u,s,result=>{if(outing===u)useTrail(result);},{
        hasBuddy:!!buddy,
        favorite:buddy&&(['usagi','drop','semisan'].includes(buddy.kind)?'apple':'berry'),
        munch:()=>Sound.munch(),
        preview:()=>{try{renderer.render(scene,camera);const cv=renderer.domElement;return {src:cv.toDataURL('image/jpeg',.55),ratio:cv.width/cv.height};}catch(e){return null;}}
      }))return;
      if(window.OutingCraft?.open(i,u,s,result=>{if(outing===u)useTrail(result);}))return;
    }
    const craft=L.outingCraft||(L.outingCraft={});
    const change=()=>craft.rev=(craft.rev||0)+1;
    if(i===8&&u.j===0&&choice){u.stamp=choice.stamp;if(choice.read&&craft.letter){craft.letter.read=true;if(choice.hint)craft.mailHint=choice.hint;}Sound.paper?.();save();}
    if(u.j+1<routes[i][2].length){
      u.j++;u.near=false;stamps.pop(me.root.position,'find',adv.lite());
      if(i===6){say('ゆっくり いっしょに あるこう。風車の 方だよ。',2.4);return;}
      seek();return;
    }
    stopAll();Sound.pop();me.doAct('happy');
    if((i===5||i===10&&!L.done[i])&&!choice?.waterGame)return;
    if(i===2){
      const colors=Array.isArray(craft.flower)?craft.flower:(craft.flower=Array(L.beds.length).fill(null));
      while(colors.length<L.beds.length)colors.push(null);
      if(Number.isInteger(choice?.slot)&&window.OutingMemory){
        const slots=window.OutingMemory.bedding(L);
        if(choice.slot<0||choice.slot>=8||slots.includes(choice.slot))return;
        craft.flowerSlots=slots.concat(choice.slot);
      }else if(L.beds.length>=8){L.beds.shift();colors.shift();}
      L.beds.push(s.outings);colors.push(choice?.flower||'peach');Sound.plant?.();change();
    }
    if(i===11){
      if(L.tree==null){L.tree=s.outings;craft.tree=choice?.tree==='berry'?'berry':'apple';change();}
      else if(choice?.fruit&&s.outings-L.tree>=2&&craft.lastFruit!==s.outings){const count=window.OutingMemory?.harvestCount(L,s.outings)||1;craft.lastFruit=s.outings;gain(craft.tree==='berry'?'berry':'apple',count);change();}
      else if(choice?.water){craft.waterAt=s.outings;Sound.splash();change();}
    }
    if(i===8&&choice?.send){craft.letter={trip:s.outings,stamp:u.stamp||'star',read:false};Sound.paper?.();}
    if(i===4){
      if(['berry','apple'].includes(choice?.food)&&s.bag[choice.food]>0)s.bag[choice.food]--;
      s.full=Math.min(1,s.full+.12);
      if(buddy){buddy.hop();if(choice?.food===(['usagi','drop','semisan'].includes(buddy.kind)?'apple':'berry'))hearts(3);}
      me.doAct('happy');if(!choice?.shared)Sound.munch();
    }
    if(i===7)takePhoto(choice?.pose,choice?.frame==='near'?{near:true,x:choice.frameX}:null);
    if(i===10&&L.done[10]){const end=u.spot?.tag==='far'?spotsForPlay[10].point:bridgeFar;clearTrail();fieldWalk(new T.Vector3(end[0],0,end[1]));return;}
    if(!L.done[i])gain(['stone','fluff','flower','goldleaf','berry','stone','fluff','flower','berry','apple','stone','berry'][i],1);
    L.done[i]=(L.done[i]||0)+1;save();window.Net?.recordAction?.('outing',i);
    if(i!==7)say(['つれた！ にがして あげよう','つかまえた！','つぎに きたら さくよ','おたから みっけ！','おいしいね！','ゴール！','また あそぼうね','はい ちーず','とどいたよ！','ぼくらの きち！','はしが つかえるよ','おおきく なあれ'][i],2);
    stamps.pop(me.root.position,'treasure',adv.lite());Sound.happy();clearTrail();if(i===4){picnic.visible=true;picnicTimer=3;}
  }
  goSpot.onclick=()=>useTrail();

  function goOut() {
    closeTray();
    if (s.asleep) { say('すやすや…'); return; }
    if (s.full < .15) { faceCamera(); me.doAct('no'); say('おなか すいて うごけない…'); return; }
    stopAll();
    walkTo(home.doorPos, {then: () => fadeTo(() => {
      stamps.clear();setRoomMode('field'); banner('',0); trip = {}; cleanupPlay(); field.showScenery(); field.chest.open = false;
      home.group.visible = false; field.group.visible = true;
      setFieldLook();
      me.root.position.copy(field.start); me.root.rotation.y = Math.PI;
      camYaw = Math.PI; snapCam = true;   // まえから うつす(いえの やねに かくれない)
      $('homeNav').hidden = true; $('outNav').hidden = false; updateFound();
      say('いってきまーす！'); me.doAct('happy');
      if (!s._fieldHint) { hint('気になる 目印の 近くへ。遊ぶ ボタンが 出るよ！'); s._fieldHint = 1; }
    })});
  }
  let pendGain = [];   // ゆさゆさ の あと まだ 手に 入っていない もの(すぐ かえっても なくさない)
  function goHome() {
    secretBase.close();clearTrail();
    pendGain.splice(0).forEach(pg => { clearTimeout(pg.h); pg.fn(); });
    stopAll();
    fadeTo(() => {
      stamps.clear();setRoomMode('home'); chase = null;
      field.group.visible = false; home.group.visible = true;
      setHomeLook();
      me.root.position.set(home.doorPos.x, 0, home.doorPos.z + .4); me.root.rotation.y = 0; snapCam = true;
      $('homeNav').hidden = false; $('outNav').hidden = true; $('tripTitle').textContent = 'おかえり！ きょう みつけたもの';
      const g = Care.backHome(s, Date.now());
      placeDecor(); save(); refresh();
      const keys = Object.keys(trip);
      recordFurnitureRecipes(trip);
      if (keys.length || workbenchState().recipeNews.length) {
        $('tripGot').innerHTML = '';
        keys.forEach(k => { const e = document.createElement('span'); e.textContent = itemName(k) + ' ×' + trip[k]; $('tripGot').appendChild(e); });
        finishTrip('field',{items:trip});
      } else say('ただいま！');
      grew(g);
    });
  }
  function finishTrip(kind, info = {}, wins = 0){
    const nodes=$('trip'), items=$('tripGot'), details=$('tripDetails');
    const news=workbenchState().recipeNews.filter(id=>isFurnitureRecipe(id));
    const keys=Object.keys(info.items||{}), itemCount=keys.reduce((n,k)=>n+Number(info.items[k]||0),0);
    const add=(text)=>{const n=document.createElement('span');n.textContent=text;return n;};
    $('tripTitle').textContent='おかえり！';
    $('tripType').textContent=kind==='adv'?'ぼうけんの きろく':'おでかけの きろく';
    $('tripHighlight').textContent=news.length ? itemName(news[0])+'の つくりかたを みつけたよ！' :
      info.otomo&&window.Otomo&&Otomo.DEFS[info.otomo] ? Otomo.DEFS[info.otomo].name+'が なかまに なったよ！' :
      info.opened ? 'だいボスの ひろばへの みちが ひらいたよ！' :
      info.firstWins?.includes('mokodon') ? 'おくのもりへの みちが ひらいたよ！' :
      info.hunts?.length ? 'いらいを クリアしたよ！' :
      kind==='adv'&&wins ? 'もりから ぶじに かえったよ！' : 'きょうの おみやげ';
    const stars=$('starResult'), story=kind==='adv'?(info.trails||[]):[];
    $('levelToast').hidden=true;
    stars.replaceChildren();stars.hidden=!story.length;
    if(story.length){
      const pages=[...new Map(story.map(n=>[n.id,n])).values()].reverse();
      for(const n of pages){
        const el=document.createElement('div'),pic=document.createElement('img'),word=document.createElement('span');
        let motif=pic;
        if(n.echo){
          motif=document.createElement('i');motif.className='echo-emblem';motif.textContent='♪';
          motif.setAttribute('aria-hidden','true');el.className='echo-note';
        }else{pic.src='portraits/'+n.image+'-new.webp';pic.alt='';}
        const title=document.createElement('b');title.textContent=n.echo?'もりの おと　'+n.count+' / 3':n.stamp?'もりの印　'+n.count+' / 9':'みちの つづき';
        word.append(title,document.createTextNode(n.text));
        if(n.earned){
          const prize=document.createElement('small');prize.className='star-earned';
          prize.textContent=n.earned;word.append(prize);
        }
        el.append(motif,word);stars.append(el);
      }
      if(!news.length&&pages.some(n=>n.stamp))$('tripHighlight').textContent='もりの印を もらったよ！';
      else if(!news.length&&pages.some(n=>n.echo))$('tripHighlight').textContent='もりの おとを みつけたよ！';
    }
    const counts=$('tripCounts');counts.replaceChildren();
    if(kind==='adv'&&info.trailLevel&&AdventureLevel.info(s).lv>info.trailLevel){
      const to=AdventureLevel.info(s).lv;
      counts.append(add('Lv.'+info.trailLevel+' → '+to));
      if(info.trailLevel<3&&to>=3)items.append(add('はんげき を おぼえた！'));
    }
    if(itemCount)counts.append(add('おみやげ '+itemCount+'こ'));
    if(wins)counts.append(add('かった '+wins+'かい'));
    if(info.xp)counts.append(add('けいけん ＋'+info.xp));
    if(info.hunts?.length)counts.append(add('いらい '+info.hunts.length+'こ'));
    counts.hidden=!counts.childElementCount;
    if(info.wins?.length)items.append(add('かった あいて：'+[...new Set(info.wins)].map(k=>Adventure.MONS[k]?.name||k).join('・')));
    if(news.length>1)items.append(add('あたらしい つくりかた：'+news.map(itemName).join('・')));
    details.open=false;details.hidden=!items.childElementCount;
    $('tripWorkbench').hidden=!news.length;
    $('tripWorkbench').onclick=()=>{nodes.hidden=true;openWorkbench(news[0]);};
    nodes.hidden=false;$('tripBody').scrollTop=0;$('tripOk').focus({preventScroll:true});
  }
  const itemName = (k) => tankId(k)?nature.name(k):k.startsWith('nature')?Nature.list[+k.slice(6)].name:k === 'fav' ? foodName : (Care.ITEMS[k] ? Care.ITEMS[k].name : k);
  function respawnMs(k) { return (Care.pace === 'fast' ? 60 : 30 * 60) * 1000 * (k === 'fluff' ? 1.5 : 1); }
  const avail = (id) => (s.field[id] || 0) <= Date.now();
  function gain(item, n = 1, at) {
    for (let i = 0; i < n; i++) Care.take(s, item);
    trip[item] = (trip[item] || 0) + n;
    if(mode==='field')stamps.pop(at||me.root.position,ForestEffects.loot(item),adv.lite());
    plus(itemName(item) + ' +' + n, at); Sound.pick(); updateFound(); save();
  }
  function updateFound() {
    const k = Object.keys(trip);
    $('foundTxt').textContent = k.length ? k.map(x => itemName(x) + ' ×' + trip[x]).join('　') : 'まだ ないよ';
  }
  function tapField(hit, point) {
    if(secretBase.isOpen())return;
    if(outing?.treasure&&outing.j===2&&point){
      const [x,z]=treasureBranches[1].next;
      if(Math.hypot(point.x-x,point.z-z)<.82&&withinPlay([x,z],1.55)){
        useTreasure(outing);return;
      }
    }
    if (fieldSeat && hit === fieldSeat) return;
    stopAll();
    if (hit && hit.kind === 'bench') {
      fieldWalk(hit.pos, {near: .14, run: me.root.position.distanceTo(hit.pos) > 6, then: () => {
        if (me.root.position.distanceTo(hit.pos) > .35) { say('もうすこし ちかづこう'); return; }
        fieldSeat = hit;
        me.root.position.copy(hit.seat);
        if(buddy){
          me.root.position.x-=.35*Math.cos(hit.yaw);me.root.position.z+=.35*Math.sin(hit.yaw);
          const mem=pal(buddy.kind);mem.seat=[[hit.pos.x,hit.pos.z]];buddy._remember=true;befriend(buddy.kind);journal.record('seat');save();
        }
        me.root.rotation.y = hit.yaw;
        me.setState('sit');
        say('ベンチで ひとやすみ');
        Sound.happy();
      }});
      return;
    }
    if (hit && hit.kind === 'house') { fieldWalk(hit.pos, {near: .4, then: goHome}); return; }
    if (hit && hit.kind === 'critter') { chase = hit; chaseT = 0; me.doAct('surprise'); say('まてまて〜', 1.5); return; }
    if (hit && hit.kind === 'chest') {
      fieldWalk(hit.pos, {near: .2, then: () => {
        face(hit.obj.position);
        if (!Care.chestReady(s, Date.now())) { say('あしたまた あくよ'); hit.open = false; return; }
        hit.open = true; Care.openChest(s, Date.now()); Sound.catch_(); stamps.pop(hit.obj.position,'treasure',adv.lite());
        trip.fav = (trip.fav || 0) + 1; plus(foodName + ' +1');
        const bonus = ['flower', 'stone'][Math.floor(Math.random() * 2)];
        setTimeout(() => gain(bonus, 1), 700);
        me.doAct('happy'); say('たからものだ！'); save();
      }});
      return;
    }
    if (hit && hit.kind === 'spot') {
      const sp = hit, stand = sp.pos.clone().add(tmp.copy(me.root.position).sub(sp.pos).setY(0).normalize().multiplyScalar(sp.r + .45));
      fieldWalk(stand, {then: () => {
        face(sp.pos);
        if (!avail(sp.id)) { say('まだ ないみたい'); me.doAct('no'); return; }
        s.field[sp.id] = Date.now() + respawnMs(sp.item);
        const top = sp.pos.clone().setY(1);
        if (sp.item === 'apple' || sp.item === 'berry') {
          me.doAct('shake'); Sound.kick(); say(sp.item === 'apple' ? 'ゆさゆさ！' : 'つんつん', 1.2);
          const pg = {fn: () => { gain(sp.item, sp.item === 'berry' ? 3 : 1, top); me.doAct('happy'); }};
          pg.h = setTimeout(() => { pendGain = pendGain.filter(x => x !== pg); pg.fn(); }, 700); pendGain.push(pg);
        } else { me.doAct('happy'); gain(sp.item, 1, top); say(Care.ITEMS[sp.item].name + ' みっけ！', 1.6); }
      }});
      return;
    }
    if (point) fieldWalk(point);
  }
  function fieldWalk(point,opt={}){
    const p=me.root.position,r=.28 * Care.SIZE[s.stage],fixed=!!life().done[10];
    if(Field.waterAt(point.x,point.z,r,fixed)){say('おみずには はいれないよ。はしを わたろう',2.4);return;}
    const run=opt.run??point.distanceTo(p)>6;
    if(!Field.lineWater(p.x,p.z,point.x,point.z,r,fixed)){walkTo(point,{...opt,run});return;}
    const path=Field.pathTo(p,point.x,point.z,field.colliders,r,fixed);
    if(!path){say('はしの ほうから いこう',1.8);return;}
    const next=()=>{
      if(mode!=='field'||!path.length)return;
      const [x,z]=path.shift();walkTo(new T.Vector3(x,0,z),{run,near:path.length?.07:(opt.near??.12),then:path.length?next:opt.then});
    };
    next();

  }
  function chaseStep(dt) {
    if (!chase) return;
    chaseT += dt;
    if (chase.gone) { chase = null; return; }
    const d = me.root.position.distanceTo(chase.pos);
    if (d < .6 + .2 * Care.SIZE[s.stage]) {
      const c = chase; chase = null; goal = null;
      s.field[c.id] = Date.now() + respawnMs('fluff');
      face(c.pos); me.doAct('happy'); Sound.catch_(); hearts(3);
      gain('fluff', 1, c.pos.clone().setY(.8)); say('つかまえた！');
      return;
    }
    if (chaseT > 9) { chase = null; goal = null; me.doAct('no'); say('にげられちゃった'); return; }
    walkTo(chase.pos, {run: true, near: .3});
  }

  // ---- かざり ----
  const decorObjs = [];
  function placeDecor() {
    decorObjs.forEach(o => home.decorGrp.remove(o)); decorObjs.length = 0;
    s.decor = s.decor || [];
    s.decor.forEach((k, i) => {
      const o = Home.decorMesh(T, k, i + 1), p = home.slots[i]; if (!p) return;
      o.position.copy(p); home.decorGrp.add(o); decorObjs.push(o);
    });
  }

  // ---- かぐ・あそびどうぐ(furniture.js)。roomFurn() = {id: [x, z, ry]} が へやに おいてある もの ----
  const furnGrp = new T.Group(); home.group.add(furnGrp);
  const furnObjs = {};                 // id -> {id, root, P, r}
  const homeFurnCache=new Map();
  let furnUse = null, furnEdit = null, buddyNapT = 0;
  const furnLog = [];
  const clearSpots=[];
  const FURN_BLOCK = [[home.bedPos.x, home.bedPos.z, 1.35], [home.bowlPos.x, home.bowlPos.z, .65], [home.doorPos.x, home.doorPos.z + .3, 1.15], [-4.6, -.3, 1.0], [-4.6, 1.2, .8], [4.1, -2.0, .8], [4.0, -.2, .8]];
  const furnOwned = (id) => tankId(id)?!!nature.lookup(id):s.bag[id] > 0;
  const radius=id=>tankId(id)?.92:Furn.DEFS[id].r;
  // 小物だけ、家具どうしの余白を小さくする。物の重なりと通路はそのまま守る。
  const isSmallRoomItem = id => ['caplamp','gemclock','pocketboss','starlamp','pinwheel','gemstand'].includes(id);
  const playClear={slide:[[0,-1.47,.49],[0,1.66,.58]],swing:[[0,1.18,.51],[0,-1.26,.51]],seesaw:[[-1.25,.75,.56],[1.24,.76,.56]],trampoline:[[0,1.02,.54]]};
  const blocksFloor=()=>zone==='home'?FURN_BLOCK.concat([[3.52,-2.7,.64]],homeWorkbench.visible?[[homeWorkbench.position.x,homeWorkbench.position.z,.52]]:[]):[[3.52,-2.7,.72],[home.bowlPos.x,home.bowlPos.z,.63],...(zone==='upstairs'?[[home.bedPos.x,home.bedPos.z,1.36]]:[])];
  function floorAllows(id,z=zone){return z!=='cellar'||!['slide','swing','trampoline','seesaw'].includes(id);}
  function playSpace(id,x,z,ry){
    const a=playClear[id]||[],c=Math.cos(ry),sn=Math.sin(ry);
    return a.map(([u,v,r])=>[x+u*c+v*sn,z+v*c-u*sn,r]);
  }
  function furnIssue(id, x, z, ry) {
    if(!floorAllows(id))return 'この へやでは つかえないよ';
    if(!Number.isFinite(x)||!Number.isFinite(z))return 'ゆかを えらんでね';
    const r = radius(id), B = home.bounds, small = isSmallRoomItem(id);
    if (ry == null) ry = roomFurn()[id] ? roomFurn()[id][2] || 0 : 0;
    // つかう ときに たつ ところも へやの なかで、ほかの ものに かさならない
    const [ax, az] = Furn.approachXZ(id, x, z, ry);
    const own=playSpace(id,x,z,ry);
    for(const [px,pz,pr] of own){
      if(px-pr<B.minX||px+pr>B.maxX||pz-pr<B.minZ||pz+pr>B.maxZ)return 'あそぶ ばしょが はみ出るよ';
      if(blocksFloor().some(([bx,bz,br])=>Math.hypot(px-bx,pz-bz)<pr+br*.90))return 'あそぶ ばしょを あけよう';
    }
    for(const [other,q] of Object.entries(roomFurn())){
      if(other===id||!furnObjs[other])continue;
      if(own.some(([px,pz,pr])=>Math.hypot(px-q[0],pz-q[1])<pr+radius(other)))return 'あそぶ ばしょを あけよう';
      for(const [px,pz,pr] of playSpace(other,q[0],q[1],q[2]||0)){
        if(Math.hypot(px-x,pz-z)<pr+r||Math.hypot(px-ax,pz-az)<pr+.25)return 'あそびどうぐの そばを あけよう';
        if(own.some(([u,v,w])=>Math.hypot(u-px,v-pz)<pr+w))return 'あそぶ ばしょを あけよう';
      }
    }
    if (ax < B.minX + .1 || ax > B.maxX - .1 || az < B.minZ + .1 || az > B.maxZ - .1) return 'かぐの まえを あけよう';
    for (const b of blocksFloor()) if (Math.hypot(ax - b[0], az - b[1]) < b[2] * .8) return 'とびらや 備えつけの そばを あけよう';
    for (const k in roomFurn()) { if (k === id || !furnObjs[k]) continue; const q = roomFurn()[k]; if (Math.hypot(ax - q[0], az - q[1]) < radius(k) + .35) return 'かぐの まえを あけよう'; }
    if (x - r < B.minX - .35 || x + r > B.maxX + .35 || z - r < B.minZ - .35 || z + r > B.maxZ + .2) return 'ゆかの 中に おこう';
    for (const b of blocksFloor()) if (Math.hypot(x - b[0], z - b[1]) < r + b[2]) return 'とびらや 備えつけの そばを あけよう';
    for (const k in roomFurn()) {
      if (k === id || !furnObjs[k]) continue;
      const q = roomFurn()[k];
      const margin = small ? .10 : tankId(k) && tankId(id) ? .015 : .85;
      if (Math.hypot(x - q[0], z - q[1]) < r + radius(k) + margin) return 'ほかの かぐと かさなるよ';
      // 小物の横をつめても、すでに置いたかぐの前に立てるように空けておく。
      if (small) {
        const [kx, kz] = Furn.approachXZ(k, q[0], q[1], q[2] || 0);
        if (Math.hypot(x - kx, z - kz) < r + .35) return 'かぐの まえを あけよう';
      }
    }
    return '';
  }
  function furnFits(id,x,z,ry){return !furnIssue(id,x,z,ry);}
  function positionWorkbench(){
    if(zone!=='home')return;
    const B=home.bounds, preferred=[[.55,-2.51],[-1.17,-2.61],[-3.38,1.14],[3.36,.86],[.25,2.16]];
    for(let z=B.minZ+.41;z<=B.maxZ-.52;z+=.48)for(let x=B.minX+.57;x<=B.maxX-.57;x+=.48)preferred.push([x,z]);
    const obstacles=FURN_BLOCK.concat([[3.52,-2.7,.78]],Object.values(furnObjs).map(o=>[o.root.position.x,o.root.position.z,o.r]),Object.entries(roomFurn()).flatMap(([id,q])=>playSpace(id,q[0],q[1],q[2]||0)));
    const good=([x,z])=>obstacles.every(([a,b,r])=>Math.hypot(x-a,z-b)>r+.53);
    const where=preferred.find(good);
    homeWorkbench.visible=!!where;
    if(where){homeWorkbench.position.set(where[0],0,where[1]);homeWorkbench.updateMatrixWorld(true);}
  }
  function placeFurn() {
    Object.keys(furnObjs).forEach(k => { furnGrp.remove(furnObjs[k].root); delete furnObjs[k]; });
    Object.keys(roomFurn()).forEach(id => {
      if ((!tankId(id)&&!Furn.DEFS[id]) || !furnOwned(id)) { delete roomFurn()[id]; return; }
      const q = roomFurn()[id];
      let F=tankId(id)?nature.build(id):homeFurnCache.get(id);
      if(!F){F=Furn.build(T,id,C.color);homeFurnCache.set(id,F);}
      F.root.position.set(q[0], 0, q[1]); F.root.rotation.y = q[2] || 0;
      F.root.updateMatrixWorld(true); furnGrp.add(F.root); furnObjs[id] = F;
    });
    positionWorkbench(); placeCushion();
    if (furnEdit) furnRing();
  }
  function placeCushion(){
    const pos=[[-1.31,.55],[1.33,-.6],[-1.56,1.61],[.08,-1.7],[-2.52,.11]].find(([x,z])=>
      !Object.values(furnObjs).some(o=>Math.hypot(o.root.position.x-x,o.root.position.z-z)<o.r+.81));
    home.cushion.visible=zone==='home'&&!!pos&&!furnEdit;
    if(pos)home.cushion.position.set(pos[0],0,pos[1]);
  }
  function furnHitId(x, y) {
    ray.setFromCamera(ndc(x, y), camera);
    for (const h of ray.intersectObjects(furnGrp.children, true)) { let o = h.object; while (o && !(o.userData && o.userData.furn)) o = o.parent; if (o && furnObjs[o.userData.furn]) return o.userData.furn; }
    // すきまを さわっても その かぐに(ゆかの 上で いちばん ちかい もの)
    const p = groundAt(x, y); if (!p) return null;
    let best = null, bd = 1e9;
    for (const k in furnObjs) { const fp = furnObjs[k].root.position, d = Math.hypot(p.x - fp.x, p.z - fp.z) / (furnObjs[k].r + .15); if (d < 1 && d < bd) { bd = d; best = k; } }
    return best;
  }
  const FURN_SND = {whee: 'whoosh', boing: 'pop', splash: 'splash', happy: 'happy', giggle: 'giggle', pop: 'pop'};
  function furnFx(t, v, d) {
    if (t === 'say') say(v, d || 1.6);
    else if (t === 'sound') { const k = FURN_SND[v]; if (k && Sound[k]) Sound[k](); }
    else if (t === 'sparks') sparks(v);
    else if (t === 'hearts') hearts(v);
    else if (t === 'bubbles') {
      const c = me.root.position;
      for (let i = 0; i < v; i++) {
        const m = new T.Mesh(new T.SphereGeometry(.05 + Math.random() * .07, 12, 8), new T.MeshStandardMaterial({color: '#e8f6ff', roughness: .05, transparent: true, opacity: .55, depthWrite: false}));
        const a = Math.random() * 6.28, r = .15 + Math.random() * .45;
        m.position.set(c.x + Math.cos(a) * r, .5 + Math.random() * .3, c.z + Math.sin(a) * r * .7);
        scene.add(m); bubbles.push({m, v: .2 + Math.random() * .4, life: 1.6 + Math.random() * 1.4});
      }
    }
  }
  // Find a clear path to the marked entry; a straight line often crosses the
  // slide itself when approaching the ladder from the front.
  function walkToFurniture(id,F,finish){
    const end=Furn.approach(T,F),start=me.root.position.clone().setY(0),B=home.bounds, pad=.25+.18*Care.SIZE[s.stage];
    const obstacles=Object.values(furnObjs).map(o=>[o.id,o.root.position.x,o.root.position.z,o.r]);
    const clear=(ax,az,bx,bz)=>{
      const dx=bx-ax,dz=bz-az,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
      for(let i=1;i<=n;i++){
        const x=ax+i*dx/n,z=az+i*dz/n;
        for(const [k,u,v,r] of obstacles){
          if(k===id&&Math.hypot(x-end.x,z-end.z)<.44)continue;
          if(Math.hypot(x-u,z-v)<r+pad &&
            !(i<=2&&Math.hypot(ax-u,az-v)<r+pad&&Math.hypot(x-u,z-v)>Math.hypot(ax-u,az-v)))return false;
        }
      }
      return true;
    };
    const directly=()=>walkTo(end,{near:.20,approach:id,then:finish});
    if(clear(start.x,start.z,end.x,end.z)){directly();return;}
    const nodes=[[start.x,start.z]];
    for(let z=B.minZ+.23;z<=B.maxZ-.20;z+=.41)for(let x=B.minX+.23;x<=B.maxX-.20;x+=.41){
      if(!obstacles.some(([,u,v,r])=>Math.hypot(x-u,z-v)<r+pad))nodes.push([x,z]);
    }
    const open=[0],seen=new Map([[0,-1]]);let dest=-1;
    while(open.length){
      const i=open.shift(),[x,z]=nodes[i];
      if(clear(x,z,end.x,end.z)){dest=i;break;}
      for(let j=1;j<nodes.length;j++){
        if(seen.has(j))continue;
        const [u,v]=nodes[j],dist=Math.hypot(x-u,z-v);
        if(dist>.7||!clear(x,z,u,v))continue;
        seen.set(j,i);open.push(j);
      }
    }
    if(dest<0){directly();return;}
    const route=[];
    for(let i=dest;i>0;i=seen.get(i))route.unshift(nodes[i]);
    let a=[start.x,start.z];const turns=[];
    while(route.length){
      if(clear(...a,end.x,end.z))break;
      let ix=route.length-1;
      while(ix>0&&!clear(...a,...route[ix]))ix--;
      a=route[ix];turns.push(a);route.splice(0,ix+1);
    }
    const next=()=>{if(!turns.length){directly();return;}const [x,z]=turns.shift();walkTo(new T.Vector3(x,0,z),{near:.14,then:next});};
    next();
  }
  // つかう: ちかくまで あるいてから
  function useFurn(id, self) {
    if(tankId(id)){if(!self)nature.show(id);return}
    const F = furnObjs[id]; if (!F || mode !== 'home' || furnEdit) return;
    if (s.asleep) { say('すやすや…'); return; }
    if (id === 'otomobed') { if (buddy) { buddyNapT = 9; say(Otomo.DEFS[buddy.kind].name + '、おひるね？', 1.6); } else say('おともが いたら ねてくれるよ', 1.8); return; }
    if (peek) endPeek(false);
    stopAll(); if (!self) Sound.pop();
    walkToFurniture(id,F,() => {
      if (!furnObjs[id] || s.asleep || mode !== 'home') return;
      const bud = (id === 'seesaw' || id === 'bench') && buddy ? buddy : null;
      if(id==='bench'&&bud){befriend(bud.kind);journal.record('seat');save();}
      const u = Furn.start(T, F, {me, buddy: bud, h: 1.25 * Care.SIZE[s.stage], fx: furnFx});
      u.p0 = me.root.position.clone(); furnUse = u; goal = null; furnLog.push(id);
      doFor(u.dur, 'furn', null, () => furnEnd(true));
    });
  }
  function furnStep(dt) {
    const u = furnUse; if (!u) return;
    u.t += dt; u.step(u.t);
    if (u.t < .3) { const k = u.t / .3; me.root.position.lerpVectors(u.p0, me.root.position.clone(), k * k * (3 - 2 * k)); }
  }
  function furnEnd(ok) {
    const u = furnUse; furnUse = null; if (!u) return;
    try { if (u.end) u.end(); } catch (e) { oops('かぐ', e); }
    me.root.visible = true; if (u.exit) me.root.position.copy(u.exit);
    const B = home.bounds, p = me.root.position; p.y = 0; p.x = Math.max(B.minX, Math.min(B.maxX, p.x)); p.z = Math.max(B.minZ, Math.min(B.maxZ, p.z));
    if (!ok) { furnLog.push('x:' + u.F.id); return; }
    let g = false;
    if (u.kind === 'play') g = Care.play(s, Date.now());
    else if (u.kind === 'bath') { g = Care.bath(s, Date.now()); say('さっぱり！', 1.4); }
    else { s.mood = Math.min(1, s.mood + .05); if (u.kind === 'sit') s.sleepy = Math.max(0, s.sleepy - .04); Care.ev(s, 'furn'); }
    grew(g); save(); refresh();
  }
  // かぐの まわりを よけて あるく: まっすぐ いくと ぶつかる 時は、ふちに そって まわりこむ
  function furnSteer(p, d, goalDist, approach) {
    const rr = .22 + .18 * Care.SIZE[s.stage];
    for (const k in furnObjs) {
      if(k===approach&&goalDist<.75)continue;
      const fp = furnObjs[k].root.position, m = furnObjs[k].r + rr + .08, vx = fp.x - p.x, vz = fp.z - p.z, dist = Math.hypot(vx, vz);
      if (dist > m + .7 || dist < 1e-4) continue;
      const t = vx * d.x + vz * d.z; if (t <= 0 || goalDist < t - m * .5) continue;
      if (Math.hypot(vx - d.x * t, vz - d.z * t) > m) continue;
      const ax = vz / dist, az = -vx / dist, sgn = ax * d.x + az * d.z >= 0 ? 1 : -1;
      d.x = ax * sgn; d.z = az * sgn; return true;
    }
    return false;
  }
  // おうちで ぶつからない(つかっている 時は ここを とおらない)
  function furnPush(p,approach) {
    const rr = .22 + .18 * Care.SIZE[s.stage];
    for (const k in furnObjs) {
      if(k===approach&&goal?.pos.distanceToSquared(p)<.5)continue;
      const F = furnObjs[k], fp = F.root.position, dx = p.x - fp.x, dz = p.z - fp.z, d = Math.hypot(dx, dz), m = F.r + rr;
      if (d < m) { if (d < 1e-4) { p.x += m; continue; } p.x = fp.x + dx / d * m; p.z = fp.z + dz / d * m; }
    }
  }
  // もようがえ: 置ける位置だけに印。未配置の家具は選んだだけでは保存しない。
  const roomTools = document.createElement('style');
  roomTools.textContent = `
    #stage.roomEditing #topBar {visibility:hidden;pointer-events:none}
    #roomEditHead{position:absolute;z-index:5;top:max(8px,env(safe-area-inset-top));left:12px;right:12px;display:flex;align-items:center;justify-content:space-between;gap:7px;pointer-events:none}
    #roomEditHead strong{border:1px solid #cf9d5b;border-radius:18px;color:#245b4d;background:#fff7df;padding:8px 12px;box-shadow:0 2px 0 #99714b}
    #roomEditHead button{pointer-events:auto;min-height:44px;font-size:13px;font-weight:700;color:#714a36;border-color:#bb9777;background:#fff9e8}
    #stage #tray[data-kind=food]{background-color:#f2debd}
    #stage #tray[data-kind=food] button:not(.close){background:linear-gradient(#fffcf0,#fbf1d6);border-color:#d2ad7d;color:#523727}
    #stage #tray[data-kind=food] button:not(.close) img{width:48px;height:48px}
    @media(max-width:340px){#stage #tray[data-kind=food]{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:7px}#stage #tray[data-kind=food] button:not(.close){padding:4px 2px;font-size:12px}#stage #tray[data-kind=food] button:not(.close) img{width:34px;height:34px}}
    #stage.roomEditing #furnBar #furnTxt[data-fits=bad]{background:#934e43;color:#fff8e9} #stage.roomEditing #furnBar #furnTxt[data-fits=good]{background:#1b5e51;color:#fff6d7}
    #furnTxt small{display:block;color:#ffebc3;font-size:11px} #furnTxt[data-fits=bad] small{color:#fff1d8}
    #stage.roomEditing #topBar *{pointer-events:none}
    #stage.roomEditing :is(#banner,#hint){visibility:hidden}
    #stage #furnBar{padding:9px;gap:6px;bottom:max(8px,env(safe-area-inset-bottom))}
    #furnBar #furnTxt{font-size:14px;line-height:1.35}
    #furnBar div{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
    #furnBar button{min-height:44px;font-size:14px;line-height:1.2;padding:3px 4px;border-radius:15px}
    #furnBar #furnDone{background:#79e1bd;color:#154e43;border:2px solid #55bc9b}
    #furnShelf{display:flex;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;align-items:center}
    #furnShelf button[data-place]{touch-action:pan-x;cursor:grab;user-select:none}
    #furnShelf button{flex:none;padding:4px 11px;white-space:nowrap;font-size:13px;gap:4px;background:#fff3d7;color:#674327;border:2px solid #efd9b2}
    #furnShelf button[data-active=true]{background:#d7faed;border-color:#369f86;color:#135444}
    #furnShelf button:first-child{background:#f4e6ff;color:#664383;border-color:#d9bee9}
    #furnMarks{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}
    #furnMarks button{position:absolute;width:44px;height:44px;min-height:0;left:0;top:0;border:0;padding:0;background:none;pointer-events:auto}
    #furnMarks button:before{content:"＋";display:block;background:#cbffe4e8;color:#0d684f;border:2px dashed #168768;border-radius:50%;width:29px;line-height:25px;box-sizing:border-box;box-shadow:0 0 0 2px #fff9ecda;font-size:19px;font-weight:bold}
    #furnMarks button:active:before{background:#fff2a8}
    #furnMarks.dragging button{pointer-events:none;opacity:.48}
    @media(max-height:490px){
      #stage #furnBar{padding:5px;gap:3px;bottom:3px;width:min(535px,96vw)}
      #furnBar button{min-height:38px} #furnBar #furnTxt{font-size:12px}
    }`;
  document.head.append(roomTools);
  const furnShelf = document.createElement('section'), furnMarks = document.createElement('section');
  furnShelf.id='furnShelf'; furnMarks.id='furnMarks'; furnShelf.setAttribute('aria-label','おへやの もちもの');
  $('furnTxt').setAttribute('role','status'); $('furnTxt').after(furnShelf); stage.append(furnMarks);
  const roomEditHead=document.createElement('header');
  roomEditHead.id='roomEditHead';roomEditHead.hidden=true;
  roomEditHead.innerHTML='<strong>もようがえ</strong><button type="button">やめる（保存しない）</button>';
  stage.append(roomEditHead);
  roomEditHead.querySelector('button').onclick=()=>furnEditOff(true);
  function furnMessage(msg,status='',name=''){
    const el=$('furnTxt');el.dataset.fits=status;el.textContent=msg;
    if(name){const sub=document.createElement('small');sub.textContent=name;el.append(sub)}
  }
  const furnUndo = document.createElement('button');
  furnUndo.id='furnUndo'; furnUndo.textContent='もどす'; $('furnDone').before(furnUndo);
  function furnRemember(){
    const history=furnEdit.history;
    history.push(JSON.stringify(layoutSnapshot()));
    if(history.length>16)history.shift();
  }
  furnUndo.onclick=()=>{
    if(!furnEdit?.history.length||furnEdit.drag)return;
    Object.assign(s,JSON.parse(furnEdit.history.pop()));
    furnEdit.sel=null; furnEdit.drag=null; placeDecor();placeFurn();furnRefresh(); Sound.pop();
  };
  function furnDecor(){
    const list=Object.keys(Care.ITEMS).filter(k=>Care.ITEMS[k].kind==='decor'&&(s.bag[k]>0||s.decor.includes(k)));
    const full=s.decor.length>=4;
    if(s.decor.length)furnChip('ぜんぶ しまう',()=>{
      furnRemember();s.storedDecor=s.decor.slice();s.decor=[];placeDecor();furnRefresh();
    });
    else if(s.storedDecor?.length)furnChip('まえの かざりを もどす',()=>{
      // しまった後で材料に使った分は戻さない。個数・図鑑は触らない。
      const stock={...s.bag};furnRemember();s.decor=s.storedDecor.filter(k=>stock[k]-- > 0);
      s.storedDecor=[];placeDecor();furnRefresh();
    });
    for(const k of list){
      const on=s.decor.includes(k);
      const b=furnChip((on?'✓ ':'＋ ')+itemName(k),()=>{
        furnRemember();
        if(on)s.decor=s.decor.filter(id=>id!==k);else if(s.decor.length<4)s.decor.push(k);
        placeDecor();furnRefresh(); Sound.pop();
      },on);
      b.disabled=!on&&full;
    }
    return !list.length?'おでかけで おはなや いしを ひろおう':full?'✓ を おすと しまえるよ':'たなに かざろう　'+s.decor.length+' / 4';
  }
  function furnChip(name,fn,active=false){
    const b=document.createElement('button');b.textContent=name;b.dataset.active=String(active);b.onclick=fn;
    furnShelf.append(b);return b;
  }
  const furnKeys=()=>Furn.IDS.filter(id=>furnOwned(id)&&floorAllows(id)).concat(nature.cases().map(d=>d.key));
  function furnRefresh(){
    const e=furnEdit;if(!e)return;
    const scroll=furnShelf.scrollLeft;
    furnShelf.replaceChildren();
    if(zone==='home')furnChip(e.decor?'‹ かぐ':'おみやげ',()=>{furnDrop(true);e.decor=!e.decor;e.sel=null;furnShelf.scrollLeft=0;furnRefresh()});
    const ids=furnKeys();
    let hint;
    const id=e.sel;
    if(e.decor)hint=furnDecor();
    else{
      for(const k of ids){const prev=whereFurn(k);const chip=furnChip((roomFurn()[k]?'✓ ':prev?'↪ '+houseNames[prev]+'：':'＋ ')+itemName(k),()=>{
        furnDrop(true);e.sel=e.sel===k?null:k;e.angle=0;furnRefresh();Sound.pop();
      }, k===id);chip.dataset.place=k;}
      hint=id?'みどりの ＋ に おけるよ':ids.length?'かぐを うえに ひっぱるか、えらんでね':'「もちもの作り」で かぐを つくろう';
    }
    furnShelf.scrollLeft=scroll;
    const chosen=furnShelf.querySelector('[data-active="true"]');
    if(id&&chosen)chosen.scrollIntoView({block:'nearest',inline:'nearest'});
    $('furnRot').disabled=!id;$('furnAway').disabled=!roomFurn()[id];furnUndo.disabled=!e.history.length;
    furnRing(); furnCandidates();
    if(id&&roomFurn()[id])hint='みどりの ＋ を おすか、ゆびで うごかそう';
    if(id&&whereFurn(id)&&whereFurn(id)!==zone)hint=houseNames[whereFurn(id)]+'から ここへ うつすよ。みどりの ＋ を おしてね';
    if(id&&playClear[id])hint+='（ まえ・うしろの あそぶ ばしょも ひつよう ）';
    if(id&&!e.spots.length)hint='ここは いっぱい。「くるっ」で むきを かえてね';
    if(id&&e.spots.length)hint='あお緑の ゆかに おけるよ';
    furnMessage(hint,'',id?itemName(id)+' ｜ ゆかの かぐ':'');
  }
  let floorPreview=null;
  function clearFloorPreview(){
    if(!floorPreview)return;
    floorPreview.removeFromParent();floorPreview.geometry.dispose();floorPreview.material.dispose();floorPreview=null;
  }
  function paintFloorPreview(id,ry){
    if(!id)return;
    const grid=[], hues=[], B=home.bounds, stride=.6;
    const good=new T.Color('#73e6be'),bad=new T.Color('#e6a298');
    for(let z=B.minZ+.3;z<B.maxZ;z+=stride)for(let x=B.minX+.3;x<B.maxX;x+=stride){
      const r=.28,q=!furnIssue(id,x,z,ry),c=q?good:bad;
      const pts=q?[[-r,-r],[r,-r],[r,r],[-r,-r],[r,r],[-r,r]]:[[-.075,-.045],[.075,-.045],[0,.065]];
      for(const [dx,dz] of pts){grid.push(x+dx,.016,z+dz);hues.push(c.r,c.g,c.b);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(grid,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(hues,3));
    floorPreview=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.31,depthWrite:false}));
    floorPreview.raycast=()=>{};floorPreview.userData.noCast=floorPreview.userData.noLine=true;furnGrp.add(floorPreview);
  }
  // 描画と確定で同じ家具サイズ・使用位置・向きのチェックを共有する。
  function furnCandidates(){
    furnMarks.replaceChildren();furnMarks.classList.remove('dragging');clearFloorPreview();
    const e=furnEdit,id=e?.sel;if(!e)return;
    e.spots=[];e.layout=null;
    if(!id)return;
    const q=roomFurn()[id],ry=q?q[2]||0:e.angle;paintFloorPreview(id,ry);
    const add=(x,z)=>{
      x=+x.toFixed(2);z=+z.toFixed(2);
      if(q&&Math.hypot(x-q[0],z-q[1])<radius(id)+.35)return;
      if(!furnFits(id,x,z,ry))return;
      if(e.spots.some(v=>Math.hypot(v.x-x,v.z-z)<.99))return;
      e.spots.push(new T.Vector3(x,.04,z));
    };
    if(tankId(id))for(const z of [-1.75,.23,2.17])for(const x of [-1.12,.82,-3.06,2.76])add(x,z);
    if(isSmallRoomItem(id)){
      const B=home.bounds,r=radius(id);
      // 床の広場だけでなく、壁と家具のすき間も候補にする。
      const l=B.minX+r-.20, u=B.maxX-r+.20, back=B.minZ+r-.20;
      for(let x=l;x<=u;x+=1.05)add(x,back);
      for(let z=back+1;z<=B.maxZ-r;z+=1.05){add(l,z);add(u,z)}
      for(const v of Object.keys(furnObjs)){
        if(v===id)continue;
        const at=roomFurn()[v],d=radius(v)+r+.15;
        for(const [dx,dz] of [[-d,0],[d,0],[0,-d],[0,d]])add(at[0]+dx,at[1]+dz);
      }
    }
    for(let zi=-7;zi<=7;zi++)for(let xi=-10;xi<=10;xi++)add(xi*.4,zi*.4);
  }
  function furnPaint(){
    const e=furnEdit;if(!e?.spots.length)return;
    const w=stage.clientWidth,h=stage.clientHeight,b=$('furnBar').offsetTop;
    const key=[w,h,b,...camera.matrixWorld.elements.map(v=>Math.round(v*200))].join(',');
    if(key===e.layout)return;e.layout=key;
    const points=[], spacing=w<380?57:63, maxVisible=w<450?7:11;
    for(const v of e.spots){
      if(points.length>=maxVisible)break;
      const p=screenOf(v);
      if(p.x<22||p.x>w-22||p.y<22||p.y>b-24||points.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<spacing))continue;
      let button=furnMarks.children[points.length];
      if(!button){
        button=document.createElement('button');button.setAttribute('aria-label','ここに おく '+(points.length+1));
        button.onclick=()=>{if(furnEdit===e&&e.sel&&!e.drag)furnAt(button.spot)};
        furnMarks.append(button);
      }
      button.spot=v;
      const pr=e.sel,ry=roomFurn()[pr]?.[2]||e.angle;
      button.dataset.lane=playClear[pr]?'true':'false';
      button.style.transform='translate('+Math.round(p.x-22)+'px,'+Math.round(p.y-22)+'px)';
      points.push(p);
    }
    while(furnMarks.children.length>points.length)furnMarks.lastChild.remove();
  }
  function furnAt(p){
    const e=furnEdit,id=e?.sel;if(!id||!p)return;
    const q=roomFurn()[id],ry=q?q[2]||0:e.angle;
    const x=+p.x.toFixed(2),z=+p.z.toFixed(2);
    const reason=furnIssue(id,x,z,ry);if(reason){furnMessage('× '+reason,'bad',itemName(id));Sound.no();return;}
    furnRemember();for(const v of houseZones)if(v!==zone)delete placedIn(v)[id];roomFurn()[id]=[x,z,ry];
    if(q){const f=furnObjs[id].root;f.position.set(x,0,z);f.updateMatrixWorld(true)}
    else placeFurn();
    furnRefresh();Sound.pop();
  }
  let furnRingM = null;
  function furnRing() {
    for(const m of clearSpots.splice(0)){furnGrp.remove(m);m.geometry.dispose();m.material.dispose();}
    if(furnRingM){furnGrp.remove(furnRingM);furnRingM.geometry.dispose();furnRingM.material.dispose();furnRingM=null}
    const id=furnEdit?.sel;if(!id||!furnObjs[id])return;
    const r=radius(id);
    furnRingM=new T.Mesh(new T.RingGeometry(r,r+.09,48),new T.MeshBasicMaterial({color:'#5fd18a',transparent:true,opacity:.85,depthWrite:false}));
    furnRingM.rotation.x=-Math.PI/2;furnRingM.position.copy(furnObjs[id].root.position).setY(.04);furnGrp.add(furnRingM);
    const q=roomFurn()[id];
    if(q)for(const [x,z,p] of playSpace(id,q[0],q[1],q[2]||0)){
      const m=new T.Mesh(new T.RingGeometry(p*.84,p,24),new T.MeshBasicMaterial({color:'#74daca',transparent:true,opacity:.65,depthWrite:false}));
      m.rotation.x=-Math.PI/2;m.position.set(x,.036,z);clearSpots.push(m);furnGrp.add(m);
    }
  }
  function furnEditOn(sel) {
    if(mode!=='home'||furnEdit)return;
    closePanels();closeTray();stopAll();if(s.asleep)wakeUp(true);
    roomBeforeEdit=layoutSnapshot();
    furnEdit={sel:sel&&furnKeys().includes(sel)?sel:null,drag:null,angle:0,history:[],cam:{...userCam}};
    Object.assign(userCam,{yaw:0,pitch:.18,zoom:1.00});snapCam=true;stage.classList.add('roomEditing');
    placeCushion();roomEditHead.hidden=false;$('furnBar').hidden=false;$('homeNav').hidden=true;furnRefresh();Sound.pop();
  }
  function furnEditOff(cancel=false) {
    if(!furnEdit)return;
    shelfFinish(true);furnDrop(true);Object.assign(userCam,furnEdit.cam);furnEdit=null;furnRing();furnCandidates();placeCushion();
    if(cancel&&roomBeforeEdit){Object.assign(s,roomBeforeEdit);placeDecor();placeFurn();}
    stage.classList.remove('roomEditing');roomBeforeEdit=null;roomEditHead.hidden=true;
    $('furnBar').hidden=true;$('homeNav').hidden=false;save();if(cancel){Sound.pop();say('もとの おへやに もどしたよ',1.5);return}Sound.happy();faceCamera();me.doAct('happy');say('いい へやに なった！',1.6);
  }
  function furnGrab(x,y) {
    const id=furnHitId(x,y);if(!id)return false;
    const p=groundAt(x,y),fp=furnObjs[id].root.position;
    furnEdit.decor=false;furnEdit.sel=id;furnEdit.drag={id,off:p?fp.clone().sub(p).setY(0):new T.Vector3(),from:roomFurn()[id].slice(),ok:true};
    furnRefresh();Sound.pop();return true;
  }
  function furnDrag(x,y) {
    const d=furnEdit?.drag;if(!d||ptr.moved<9)return;
    const p=groundAt(x,y);if(!p)return;
    p.add(d.off);p.x=+p.x.toFixed(2);p.z=+p.z.toFixed(2);
    // 指が離れるまでは3D表示だけを動かす。途中の自動保存に無効な座標を残さない。
    d.point=p;d.reason=furnIssue(d.id,p.x,p.z,d.from[2]||0);d.ok=!d.reason;
    furnObjs[d.id].root.position.set(p.x,0,p.z);furnMarks.classList.add('dragging');
    furnMessage(d.ok?'○ ここに おけるよ':'× '+d.reason,d.ok?'good':'bad',itemName(d.id));
    if(furnRingM){furnRingM.position.set(p.x,.04,p.z);furnRingM.material.color.set(d.ok?'#5fd18a':'#ff6b6b')}
  }
  function furnDrop(cancel=false) {
    const d=furnEdit?.drag;if(!d)return;
    furnEdit.drag=null;furnMarks.classList.remove('dragging');
    if(!d.point)return;
    if(!cancel&&d.ok){furnAt(d.point);return}
    const f=furnObjs[d.id].root;f.position.set(d.from[0],0,d.from[1]);f.updateMatrixWorld(true);furnRefresh();
    if(!cancel){furnMessage('× '+d.reason,'bad',itemName(d.id));Sound.no()}
  }
  $('furnRot').addEventListener('click',()=>{
    const e=furnEdit,id=e?.sel;if(!id||e.drag)return;
    const q=roomFurn()[id];let ry=q?q[2]||0:e.angle,ok=false;
    for(let i=0;i<8&&!ok;i++){ry=+((ry+Math.PI/4)%(Math.PI*2)).toFixed(3);ok=!q||furnFits(id,q[0],q[1],ry)}
    if(!ok){$('furnTxt').textContent='ここだと まわせないよ';Sound.no();return}
    if(q){furnRemember();q[2]=ry;furnObjs[id].root.rotation.y=ry;furnObjs[id].root.updateMatrixWorld(true)}
    else e.angle=ry;
    furnRefresh();Sound.pop();
  });
  $('furnAway').addEventListener('click',()=>{
    const id=furnEdit?.sel;if(!id||furnEdit.drag||!roomFurn()[id])return;
    furnRemember();delete roomFurn()[id];furnEdit.sel=null;placeFurn();furnRefresh();Sound.pop();
  });
  // 棚の家具を上に引っぱる。横方向は棚のスクロールのまま。
  let shelfDrag=null, shelfClickUntil=0;
  function shelfFinish(cancel,x,y){
    const d=shelfDrag;if(!d)return;
    shelfDrag=null;furnMarks.classList.remove('dragging');
    if(!d.active)return;
    shelfClickUntil=performance.now()+450;
    if(d.ghost){
      stageGroup(zone).remove(d.ghost);
      d.geo.dispose();d.mat.dispose();
    }
    if(!furnEdit)return;
    const box=stage.getBoundingClientRect();
    const p=!cancel&&x>=box.left&&x<box.right&&y>=box.top&&y<$('furnBar').getBoundingClientRect().top
      ?groundAt(x,y):null;
    if(p) furnAt(p); else furnRefresh();
  }
  furnShelf.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-place]');
    if(!b||!furnEdit||!e.isPrimary||e.button!==0)return;
    shelfDrag={id:b.dataset.place,pid:e.pointerId,x:e.clientX,y:e.clientY,active:false};
  });
  document.addEventListener('pointermove',e=>{
    const d=shelfDrag;if(!d||d.pid!==e.pointerId||!furnEdit)return;
    if(!d.active){
      const dx=e.clientX-d.x,dy=d.y-e.clientY;
      if(dy<12||dy<Math.abs(dx)*1.05)return;
      d.active=true;furnDrop(true);furnEdit.sel=d.id;furnEdit.angle=0;furnEdit.decor=false;
      const r=radius(d.id);d.geo=new T.RingGeometry(r*.78,r,40);
      d.mat=new T.MeshBasicMaterial({color:'#81d5ac',transparent:true,opacity:.78,depthWrite:false});
      d.ghost=new T.Mesh(d.geo,d.mat);d.ghost.rotation.x=-Math.PI/2;d.ghost.renderOrder=3;stageGroup(zone).add(d.ghost);
      furnRefresh();furnMarks.classList.add('dragging');
    }
    const p=groundAt(e.clientX,e.clientY),on=!!p&&e.clientY<$('furnBar').getBoundingClientRect().top;
    d.ghost.visible=on;
    if(on){
      const why=furnIssue(d.id,+p.x.toFixed(2),+p.z.toFixed(2),roomFurn()[d.id]?.[2]||0),ok=!why;
      d.ghost.position.set(p.x,.055,p.z);d.mat.color.set(ok?'#65dba0':'#f38073');
      furnMessage(ok?'○ ゆびを はなして おく':'× '+why,ok?'good':'bad',itemName(d.id));
    }
  });
  document.addEventListener('pointerup',e=>{if(shelfDrag?.pid===e.pointerId)shelfFinish(false,e.clientX,e.clientY)});
  document.addEventListener('pointercancel',e=>{if(shelfDrag?.pid===e.pointerId)shelfFinish(true)});
  window.addEventListener('blur',()=>shelfFinish(true));
  furnShelf.addEventListener('click',e=>{if(performance.now()<shelfClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
  $('furnDone').addEventListener('click',()=>furnEditOff(false));

  // ためし版: かぐの そざいを ぜんぶ もらう
  $('creditBtn').addEventListener('click', () => { $('menu').hidden = true; $('credit').hidden = false; });
  $('creditOk').addEventListener('click', () => { $('credit').hidden = true; });
  $('furnGiftBtn').addEventListener('click', () => {
    const need = {};
    Object.keys(Care.RECIPES).filter(id => Care.ITEMS[id] && Care.ITEMS[id].kind === 'furn').forEach(id => { const N = Care.RECIPES[id].need; Object.keys(N).forEach(k => { need[k] = (need[k] || 0) + N[k]; }); });
    Object.keys(need).forEach(k => { s.bag[k] = (s.bag[k] || 0) + need[k]; s.dex[k] = (s.dex[k] || 0) + need[k]; });
    closePanels(); save(); refresh(); banner('かぐの そざいを ぜんぶ もらったよ(ためし)。もちもの作りで つくれるよ', 4); Sound.happy();
  });

  // ---- 入力 ----
  const ptr = {down: false, x: 0, y: 0, sx: 0, sy: 0, t: 0, onMe: false, petT: 0, moved: 0, id: null};
  function ndc(x, y) { const r = canvas.getBoundingClientRect(); return new T.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1); }
  function hitMe(x, y) { ray.setFromCamera(ndc(x, y), camera); return ray.intersectObjects(me.hit, false).length > 0; }
  function groundAt(x, y) { ray.setFromCamera(ndc(x, y), camera); const p = new T.Vector3(); return ray.ray.intersectPlane(ground, p) ? p : null; }
  // どこを さわっても「さわった」に かぞえる(ながめる カメラを とめる)
  document.addEventListener('pointerdown', () => { if (mode !== 'adv') nudge(); }, true);
  document.addEventListener('keydown', () => { if (mode !== 'adv') nudge(); }, true);
  // 2本ゆびで よる・はなれる
  const touches = new Map(); let pinch = null;
  const tDist = () => { const v = [...touches.values()]; return Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y) || 1; };
  const clampCam = () => { userCam.yaw = Math.max(-1.1, Math.min(1.1, userCam.yaw)); userCam.pitch = Math.max(-.4, Math.min(.35, userCam.pitch)); userCam.zoom = Math.max(.45, Math.min(1.45, userCam.zoom)); };
  canvas.addEventListener('pointerdown', (e) => {
    if (mode === 'adv') return;
    touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (touches.size === 2) { furnDrop(true); pinch = {d: tDist(), zoom: userCam.zoom}; ptr.down = false; return; }
    if (touches.size > 2) return;
    Sound.unlock(); closePanels();
    ptr.down = true; ptr.id = e.pointerId; ptr.x = ptr.sx = e.clientX; ptr.y = ptr.sy = e.clientY; ptr.t = performance.now(); ptr.moved = 0; ptr.kind = null;
    ptr.onMe = hitMe(e.clientX, e.clientY); ptr.petT = 0;
    if (furnEdit && mode === 'home') { ptr.onMe = false; if (furnGrab(e.clientX, e.clientY)) ptr.kind = 'furn'; }
    try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pinch && touches.size === 2) { userCam.zoom = pinch.zoom * pinch.d / tDist(); clampCam(); return; }
    if (!ptr.down || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY;
    ptr.moved += Math.hypot(dx, dy);
    if (ptr.kind === 'furn') { furnDrag(e.clientX, e.clientY); return; }
    if (furnEdit && !ptr.kind && ptr.moved > 12) ptr.kind = 'cam';
    if (ptr.moved > 12 && !ptr.kind) ptr.kind = ptr.onMe || hitMe(e.clientX, e.clientY) ? 'pet' : 'cam';
    if (ptr.kind === 'cam' && mode === 'home') { userCam.yaw -= dx * .006; userCam.pitch += dy * .004; clampCam(); return; }
    if (ptr.moved > 12 && hitMe(e.clientX, e.clientY)) {
      ptr.onMe = true; ptr.petT += Math.hypot(dx, dy);
      if (ptr.petT > 60) {
        ptr.petT = 0; burst(HEART, 'heart', {x: e.clientX - canvas.getBoundingClientRect().left, y: e.clientY - canvas.getBoundingClientRect().top}, 1, 1100);
        if (s.asleep) { Care.pet(s, .01); return; }
        Care.pet(s, .03); Care.ev(s, 'pet');
        if (!me.act) { goal = null; me.doAct('pet'); faceCamera(); if (Math.random() < .3) Sound.giggle(); }
        if (Math.random() < .08) say(['えへへ', 'きもちいい〜', 'すき！'][Math.floor(Math.random() * 3)], 1.4);
      }
    } else if (!ptr.onMe && mode === 'field' && ptr.moved > 12) camYaw -= dx * .008;
  });
  function onUp(e) {
    if (!ptr.down || e.pointerId !== ptr.id) return;
    ptr.down = false;
    if (ptr.kind === 'furn') { furnDrop(); return; }
    if (ptr.moved < 12 && performance.now() - ptr.t < 600) tap(e.clientX, e.clientY);
    else if (ptr.onMe) { refresh(); save(); }
  }
  const lift = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
  canvas.addEventListener('pointerup', (e) => { lift(e); onUp(e); });
  canvas.addEventListener('pointercancel', (e) => { lift(e); if (ptr.kind === 'furn') furnDrop(true); ptr.down = false; });
  canvas.addEventListener('wheel', (e) => { if (mode === 'adv') return; e.preventDefault && e.preventDefault(); userCam.zoom *= Math.exp((e.deltaY || 0) * .0012); clampCam(); }, {passive: false});
  // ためし版: またずに ためせる
  $('watchCamBtn').addEventListener('click', () => { closePanels(); quietT = WAIT.cam + .1; });
  $('watchPeekBtn').addEventListener('click', () => { closePanels(); quietT = WAIT.peek + .1; peekCool = 0; });
  $('camBtn').addEventListener('click', () => { userCam.yaw = 0; userCam.pitch = 0; userCam.zoom = 1; Sound.pop(); });
  // ---- 見くらべ(ためし版): 森の入口・花の小道・家の前 を 前の 見た目 と 今の 見た目 で とって ならべる ----
  let kurabeOn = false, oldField = null;
  const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
  const rawC = (c, hex) => c.setRGB((hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);   // 前の 色の きまり(色コードを そのまま)
  function grab() {
    const src = renderer.domElement, k = Math.min(1, 720 / Math.max(src.width || 1, src.height || 1));
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(src.width * k)); cv.height = Math.max(1, Math.round(src.height * k));
    const x = cv.getContext && cv.getContext('2d'); if (!x || !cv.toDataURL) return null;
    x.drawImage(src, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', .84);
  }
  async function kurabe() {
    if (kurabeOn) return;
    if (mode === 'adv') { banner('おうちか はらっぱで つかってね', 3); return; }
    closePanels(); closeTray(); banner('くらべる しゃしんを とってるよ…', 8);
    const keep = {homeV: home.group.visible, fieldV: field.group.visible, pos: me.root.position.clone(), ry: me.root.rotation.y, buddyV: buddy ? buddy.root.visible : null};
    const shots = [];
    try {
      await field.showScenery();
      if (!oldField) {
        const CM = T.ColorManagement, o = CM ? CM.legacyMode : undefined;
        try { if (CM) CM.legacyMode = true; oldField = Field.build(T, C, {v: 1}); } finally { if (CM) CM.legacyMode = o; }
        oldField.group.visible = false; scene.add(oldField.group);
      }
      await oldField.showScenery();
      kurabeOn = true;
      await new Promise(r => setTimeout(r, 300));
      const SPOTS = [{name: '森の入口', p: [-13.4, -6.4], yaw: Math.PI / 2 + .3}, {name: '花の小道', p: [-2.2, 7.4], yaw: Math.PI - .6}, {name: '家の前', p: [0, 14.6], yaw: Math.PI}];
      home.group.visible = false; if (buddy) buddy.root.visible = false;
      for (const sp of SPOTS) for (const v of [1, 2]) {
        oldField.group.visible = v === 1; field.group.visible = v === 2;
        me.root.position.set(sp.p[0], 0, sp.p[1]); me.root.rotation.y = sp.yaw;
        if (v === 1) {   // 前: トーンなし・かげなし・白い 太陽・1色の 空
          renderer.toneMapping = T.NoToneMapping; setShadows(false); if (dome) dome.visible = false;
          rawC(hemi.color, 0xfff6ea); rawC(hemi.groundColor, 0xb9a27f); hemi.intensity = .62; rawC(sun.color, 0xffffff); sun.intensity = .62;
          scene.background = rawC(new T.Color(), 0xbfe6ff); scene.fog = new T.Fog(rawC(new T.Color(), 0xbfe6ff), 22, 46); shadowMat.opacity = .18;
        } else {
          renderer.toneMapping = T.ACESFilmicToneMapping; setShadows(true); setFieldLook(); if (dome) dome.visible = true; shadowMat.opacity = .1;
        }
        const portrait = camera.aspect < 1, d = portrait ? 10.5 : 9, h = portrait ? 8 : 6.6;
        camera.position.set(sp.p[0] + Math.sin(sp.yaw) * d, h, sp.p[1] + Math.cos(sp.yaw) * d); camera.lookAt(sp.p[0], .8, sp.p[1]);
        sunFollow(me.root.position); if (v === 1) sun.position.copy(sun.target.position).add(new T.Vector3(3, 8, 5));
        if (dome) dome.position.copy(camera.position);
        shadow.position.set(sp.p[0], .012, sp.p[1]);
        renderer.render(scene, camera); await nextFrame(); await nextFrame();   // 絵の じゅんびが できてから
        renderer.render(scene, camera); shots.push({name: sp.name, v, url: grab()});
      }
    } catch (e) { oops('見くらべ', e); }
    finally {
      kurabeOn = false;
      if (oldField) oldField.group.visible = false;
      home.group.visible = keep.homeV; field.group.visible = keep.fieldV; if (buddy && keep.buddyV != null) buddy.root.visible = keep.buddyV;
      me.root.position.copy(keep.pos); me.root.rotation.y = keep.ry; snapCam = true;
      renderer.toneMapping = T.ACESFilmicToneMapping; setShadows(!adv.lite());
      if (mode === 'home') setHomeLook(); else setFieldLook();
    }
    if (shots.length) showKurabe(shots);
  }
  function showKurabe(shots) {
    let box = $('kurabe');
    if (!box) {
      box = document.createElement('div'); box.id = 'kurabe';
      box.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(40,30,22,.86);overflow:auto;padding:14px 10px 30px;color:#fff8ee;font-weight:700;-webkit-overflow-scrolling:touch';
      document.body.appendChild(box);
    }
    const rows = ['森の入口', '花の小道', '家の前'].map(n => {
      const a = shots.find(q => q.name === n && q.v === 1), b = shots.find(q => q.name === n && q.v === 2);
      const im = (q) => q && q.url ? '<img src="' + q.url + '" style="width:100%;border-radius:10px;display:block">' : '<div style="padding:30px;text-align:center">とれなかった</div>';
      return '<div style="margin:10px 0 4px">' + n + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div>' + im(a) + '<div style="font-size:13px;margin-top:3px">まえ</div></div><div>' + im(b) + '<div style="font-size:13px;margin-top:3px">いま</div></div></div>';
    }).join('');
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><span>見くらべ(まえ / いま)</span><button id="kurabeX" style="font:inherit;padding:6px 14px;border-radius:14px;border:0">とじる</button></div>' + rows + '<p style="font-size:12px;opacity:.85">しゃしんは ながおしで ほぞん できるよ。キャラの いろは いまの まま。</p>';
    box.hidden = false; $('kurabeX').addEventListener('click', () => { box.hidden = true; });
  }
  // ---- しゃしん: いまの 3Dの がめんを とる(ボタンや 文字は うつらない)。アルバムに 8まい まで のこる ----
  const PHOTO_KEY = 'kidschara.' + C.id + '.photos', PHOTO_MAX = 8;
  let photoNow = null, photoIdx = -1, shotBusy = false;
  function photoList() { try { const a = JSON.parse(store.getItem(PHOTO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function photoKeep(list) {   // はいらない時は ふるい ほうから へらす
    list = list.slice(0, PHOTO_MAX);
    if(!list.length){store.removeItem(PHOTO_KEY);return [];}
    try {
      const v=JSON.stringify(list);store.setItem(PHOTO_KEY,v);
      if(store.getItem(PHOTO_KEY)===v)return list;
    }catch(e){}
    return photoList();
  }
  function snapNow(frame) {
    renderer.render(scene, camera);
    const src = renderer.domElement, sw = src.width || 1, sh = src.height || 1;
    const near=frame?.near,w=near?Math.max(1,Math.round(sw*.48)):sw,h=near?Math.max(1,Math.round(sh*.68)):sh;
    const cx=near?Math.min(.72,Math.max(.28,Number(frame.x)||.5)):.5;
    const left=Math.round(sw*cx-w/2),top=near?Math.round((sh-h)*.5):0;
    const mk = (k, q, stamp) => {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      const ctx = cv.getContext && cv.getContext('2d'); if (!ctx || !cv.toDataURL) return null;
      ctx.drawImage(src,left,top,w,h,0,0,cv.width,cv.height);
      if (stamp) {   // したに なまえと ひづけ
        const d = new Date(), txt = C.name + '  ' + (d.getMonth() + 1) + '/' + d.getDate(), fs = Math.max(12, Math.round(Math.min(cv.width, cv.height) * .05));
        ctx.font = '700 ' + fs + 'px "Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif';
        const tw = ctx.measureText ? ctx.measureText(txt).width : fs * 6, pad = fs * .55, x = cv.width - tw - pad * 3, y = cv.height - fs - pad * 3;
        ctx.fillStyle = 'rgba(255,250,243,.88)'; if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, tw + pad * 2, fs + pad * 1.6, fs * .6); ctx.fill(); } else ctx.fillRect(x, y, tw + pad * 2, fs + pad * 1.6);
        ctx.fillStyle = '#5a3b22'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + pad, y + (fs + pad * 1.6) / 2);
      }
      return cv.toDataURL('image/jpeg', q);
    };
    const kb = Math.min(1, 1600 / Math.max(w, h)), ks = Math.min(1, 640 / Math.max(w, h));
    return {big: mk(kb, .9, true), small: mk(ks, .72, true)};
  }
  function takePhoto(pose,frame) {
    if (shotBusy || huntOrigin) return; Sound.unlock(); closeTray(); closePanels();
    shotBusy = true;
    const go = () => {
      let r = null; try { r = snapNow(frame); } catch (e) { oops('しゃしん', e); }
      shotBusy = false;
      const fl = $('shotFlash'); if (fl) { fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 60); }
      Sound.shutter();
      if (!r || !r.big) { say('しゃしんが とれなかった…', 1.6); return; }
      const at=Date.now(), list = photoKeep([{at, url: r.small}].concat(photoList()));
      photoNow = r.big; photoIdx = list[0]?.at===at ? 0 : -1;
      showPhoto(r.big, photoIdx===0?'アルバムに入ったよ。この画像を端末にも保存できるよ。':'アルバムには入らなかったよ。「画像を保存」で端末に残せるよ。');
    };
    if(buddy&&mode!=='adv'&&!fieldSeat&&!s.asleep){buddy.hop();buddy._roam=null;buddy._wait=4;photoPose=.91;}
    if (fieldSeat) { say('はい、ちーず！', 1); setTimeout(go, 350); }
    else if (mode !== 'adv' && !s.asleep) {
      faceCamera();
      if(pose==='look')me.root.rotation.y+=1.12;
      me.doAct(pose==='jump'?'happy':pose==='look'?'surprise':'happy');
      say(pose==='look'?'いい 景色だね':'はい、ちーず！',1);
      setTimeout(go,pose==='jump'?330:650);
    }
    else go();
  }
  function showPhoto(url, tip) {
    const d = $('photoDlg'); $('photoGrid').hidden = true; $('photoImg').hidden = false; $('photoImg').src = url;
    $('photoTip').textContent = tip || ''; $('photoActions').hidden = false; $('photoDel').hidden = photoIdx < 0; d.hidden = false;
  }
  function showAlbum() {
    closePanels(); const list = photoList(), g2 = $('photoGrid'); g2.innerHTML = '';
    list.forEach((p, i) => {
      const b = document.createElement('button'); b.setAttribute('aria-label', (i + 1) + 'まいめ');
      const im = document.createElement('img'); im.src = p.url; im.alt = ''; b.appendChild(im);
      b.addEventListener('click', () => { photoNow = p.url; photoIdx = i; showPhoto(p.url, 'ながおし しても ほぞん できるよ'); });
      g2.appendChild(b);
    });
    $('photoImg').hidden = true; g2.hidden = false; $('photoActions').hidden = true; $('photoDel').hidden = true;
    $('photoTip').textContent = list.length ? 'アルバム(あたらしい じゅん、' + PHOTO_MAX + 'まい まで)' : 'まだ しゃしんが ないよ。カメラの ボタンで とってね';
    $('photoDlg').hidden = false;
  }
  function photoFile(url) {
    const match = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(url || '');
    if (!match) return null;
    try {
      const binary=atob(match[3]), bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
      const name='kidschara-'+C.id+'-'+Date.now()+'.'+(match[2]==='jpeg'?'jpg':match[2]);
      return {blob:new Blob([bytes],{type:match[1]}),name};
    } catch(e){return null;}
  }
  function photoAction(el) {
    const url=photoNow, tip=$('photoTip'), f=photoFile(url);
    if(!f){tip.textContent='画像を よみこめなかったよ。アルバムから ひらきなおしてね。';return;}
    const note=line=>{if(photoNow===url&&!$('photoImg').hidden)tip.textContent=line;};
    if(el==='share'){
      try {
        const share={files:[new File([f.blob],f.name,{type:f.blob.type})]};
        if(!navigator.canShare?.(share)||typeof navigator.share!=='function')throw Error();
        navigator.share(share).then(()=>note('共有を おわったよ。端末に残したいときは「画像を保存」。'),
          e=>note(e?.name==='AbortError'?'共有を やめたよ。画像はここから 保存できるよ。':'共有できなかったよ。「画像を保存」を ためしてね。'));
      }catch(e){ note('ここでは共有できないよ。「画像を保存」を つかってね。'); }
      return;
    }
    const object=URL.createObjectURL(f.blob), a=document.createElement('a');
    a.href=object;
    if(el==='download')a.download=f.name;
    else {a.target='_blank';a.rel='noopener';}
    try {
      document.body.appendChild(a);a.click();
      note(el==='download'?'ダウンロードを 確認してね。なければ「画像だけ開く」から 長押し。':'画像を 長押しして「画像をダウンロード」を えらんでね。');
    } catch(e){note('写真を長押しして 保存してね。');}
    finally{a.remove();setTimeout(()=>URL.revokeObjectURL(object),120000);}
  }
  $('shotBtn').addEventListener('click', takePhoto);
  $('shotBtn2').addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); });
  $('shotBtn2').addEventListener('click', (e) => { e.stopPropagation && e.stopPropagation(); takePhoto(); });
  $('albumBtn').addEventListener('click', () => { Sound.pop(); showAlbum(); });
  $('photoAlbum').addEventListener('click', () => { Sound.pop(); showAlbum(); });
  $('photoSave').addEventListener('click', () => photoAction('download'));
  $('photoShare').addEventListener('click', () => photoAction('share'));
  $('photoOpen').addEventListener('click', () => photoAction('open'));
  $('photoDel').addEventListener('click', () => {
    if (photoIdx < 0) return; const list = photoList(); list.splice(photoIdx, 1); photoKeep(list); photoIdx = -1; Sound.pop(); showAlbum();
  });
  $('photoClose').addEventListener('click', () => { $('photoDlg').hidden = true; Sound.pop(); });
  $('photoDlg').addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); });
  // ページごと ズームされて ボタンが がめんの そとに でるのを ふせぐ(2本ゆびで さわった時など)
  try {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, (e) => { if (e.preventDefault) e.preventDefault(); }, {passive: false}));
    document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); }, {passive: false});
  } catch (e) {}

  function tap(x, y) {
    if (performance.now() - foundAt < 700) return;   // よってきた子を みつけた タッチは それだけで おしまい
    if (furnEdit) { if (furnEdit.sel) furnAt(groundAt(x, y)); return; }
    if (furnUse && !me.root.visible) { say('はいってまーす！', 1.4); Sound.giggle(); return; }
    if (buddyTap(x, y)) return;
    if (hitMe(x, y)) {
      if (s.asleep) { wakeUp(true); return; }
      if (fieldSeat) { Care.pet(s, .01); Care.ev(s, 'pet'); say('えへへ'); Sound.giggle(); return; }
      stopAll(); faceCamera();
      const r = Math.random();
      if (s.full < .2) { me.doAct('no'); say('おなか すいたよ〜'); }
      else if (s.sleepy > .8) { me.doAct('yawn'); Sound.yawn(); say('ねむい…'); }
      else if (r < .4) { me.doAct('poke'); Sound.giggle(); say(['くすぐったい！', 'なあに？', 'えへへ'][Math.floor(Math.random() * 3)], 1.4); }
      else if (r < .75) { me.doAct('happy'); Sound.happy(); }
      else { me.doAct('spin'); Sound.happy(); hearts(1); }
      Care.pet(s, .01); Care.ev(s, 'pet'); return;
    }
    ray.setFromCamera(ndc(x, y), camera);
    if (mode === 'home') {
      if(s.asleep){wakeUp(true);return;}
      ray.setFromCamera(ndc(x,y),camera);
      if(ray.intersectObject(housePortals[zone],true).length){const next=zone==='home'?'upstairs':'home';if(next==='home'||expanded().open[next])changeZone(next);else houseUI?.open(next);return;}
      const tank=furnHitId(x,y);
      if(zone==='home'&&homeWorkbench.visible&&ray.intersectObject(homeWorkbench,true).length&&!tank){openWorkbench();return;}
      if(tank&&tankId(tank)){nature.show(tank);return}
      if (s.asleep) { say('すやすや…'); return; }
      if (zone==='home'&&ray.intersectObjects(home.doorHit, false).length) { goOut(); return; }
      if ((zone==='home'||zone==='upstairs')&&ray.intersectObjects(home.bedHit, false).length) { goSleep(); return; }
      if(home.cushion.visible&&ray.intersectObject(home.cushion,true).length){cushionRest();Sound.pop();return;}
      const fid = furnHitId(x, y); if (fid) { useFurn(fid); return; }
      ray.setFromCamera(ndc(x, y), camera);
      if (ball && ray.intersectObject(ball.mesh, true).length) { ball.vel.add(new T.Vector3((Math.random() - .5) * 4, 0, -2)); Sound.kick(); return; }
      const p = groundAt(x, y); if (!p) return;
      stopAll(); const B = home.bounds;
      p.x = Math.max(B.minX, Math.min(B.maxX, p.x)); p.z = Math.max(B.minZ, Math.min(B.maxZ, p.z));
      walkTo(p); Sound.pop();
      return;
    }
    // 外: ものに当たったか、近くの地面か
    let hit = null;
    for (const h of ray.intersectObjects(field.pick.map(o => o.obj), true)) {
      let o = h.object; while (o && !field.pick.find(k => k.obj === o)) o = o.parent;
      const k = o && field.pick.find(q => q.obj === o);
      if (k && k.obj.visible && !(k.kind === 'critter' && k.gone)) { hit = k; break; }
    }
    const p = groundAt(x, y);
    if (!hit && p) {
      let best = null, bd = 1.4;
      for (const c of field.critters) { if (c.gone) continue; const d = Math.hypot(c.pos.x - p.x, c.pos.z - p.z); if (d < bd) { bd = d; best = c; } }
      // 小さいものは、ちょっとずれたタップでも拾えるように
      if (!best) { bd = 1.1; for (const k of field.pick) { if (k.kind !== 'spot' && k.kind !== 'chest') continue; const d = Math.hypot(k.pos.x - p.x, k.pos.z - p.z) - (k.kind === 'chest' ? .6 : k.r * .5); if (d < bd) { bd = d; best = k; } } }
      hit = best;
    }
    Sound.pop(); tapField(hit, p);
  }

  // ---- ぼうけん ----
  let monBubble = null, monBubbleT = 0;
  function monSay(text, dur = 1.6) {
    if (!monBubble) monBubble=balloon(true);
    monBubble.firstChild.textContent = text; monBubbleT = text ? dur : 0;
    if(!monBubbleT)monBubble.style.visibility='hidden';
  }
  let shakeT = 0;
  let advBannerT = 0, visitTimer = 0;
  const adv = Adventure.create({journal, save, levelUp, showLevel, T, scene, camera, me, Care, Sound, C, store, hemi, sun, s: () => s, fight: C.trial ? store.getItem('kidschara.' + C.id + '.fight') : null, say, monSay, plus, sparks, hearts,
    itemName: (k) => itemName(k),
    flash() { const f = $('flash'); f.style.opacity = .35; setTimeout(() => { f.style.opacity = 0; }, 120); },
    shake() { shakeT = .35; },
    firstVisit() {
      // 地名の直下に表示。敵の顔と吹き出しが出る中央を空ける。
      const tag = $('advVisit');
      clearTimeout(visitTimer);
      tag.textContent = 'はじめて きた！';
      visitTimer = setTimeout(() => { tag.textContent = ''; }, 2600);
    },
    banner(text, sec) { const b = $('advBanner'); b.textContent = text; b.classList.add('on'); clearTimeout(advBannerT); advBannerT = setTimeout(() => b.classList.remove('on'), (sec || 2) * 1000); },
    fade: (fn) => fadeTo(fn),
    buddy: (kind) => buddyFor(kind),
    onExit: (r) => leaveAdv(r)});
  roomTalk = window.RoomTalk?.bind({
    name:C.name,
    canOpen:()=>mode==='home'&&!furnEdit&&!changingScene&&$('trip').hidden,
    onOpen:()=>{Sound.unlock();closePanels();closeTray();},
    onReact:kind=>{
      if(s.asleep){say(kind==='night'?'すやすや… おやすみ':'すやすや…',3);return;}
      const actions={
        morning:['おはよう！','happy','happy',2],
        play:['あそぼ、あそぼ！','spin','giggle',2],
        home:['おかえり！','happy','happy',3],
        love:['ぼくも だいすき！','happy','happy',4],
        night:['おやすみ。また あした','yawn','yawn',0],
        hello:['こんにちは！','poke','pop',1],
        thanks:['えへへ！','happy','giggle',2]
      };
      const [reply,act,sound,fxCount]=actions[kind];
      if(!goal&&!busy){faceCamera();me.doAct(act);}
      Sound[sound]?.();if(fxCount)hearts(fxCount);say(reply,3.2);
    }
  });
  adv.bindInput(); window.__adv = adv; window.__s = () => s;
  window.__furn = () => ({use: furnUse ? {id: furnUse.F.id, t: +furnUse.t.toFixed(2)} : null, objs: Object.keys(furnObjs), furn: JSON.parse(JSON.stringify(roomFurn())), edit: furnEdit ? {sel: furnEdit.sel} : null, nap: +buddyNapT.toFixed(1), log: furnLog.slice(-12)});
  window.__furnUse = (id) => useFurn(id); window.__me = () => me;
  window.__watch = () => ({quietT, auto: autoCam ? autoCam.shot : null, peek: peek ? peek.phase : null, face: me.face, mouth: me.faceMouth, cam: camera.position.clone(), me: me.root.position.clone(), user: Object.assign({}, userCam), busy: busyKind, fk: me.faceKey || null, roll: camRoll});
  // ためし版だけ: ぼうけん中の しらべる道具
  if (C.trial) {
    $('dbgBtn').hidden = false;
    const dp = $('dbgPanel'), dbgUi = () => {
      const d = adv.dbg.get();
      $('dbgGod').setAttribute('aria-pressed', String(d.god)); $('dbgGate').setAttribute('aria-pressed', String(d.gate));
      $('dbgGate').textContent = d.gate ? 'とびら: ひらいてる' : 'とびら: しまってる';
      $('dbgPow').value = d.pow; $('dbgPowO').textContent = '×' + (+d.pow).toFixed(1);
      $('dbgDist').value = d.dist; $('dbgDistO').textContent = (d.dist > 0 ? '+' : '') + d.dist;
      const lb = adv.dbg.label(); $('dbgTime').textContent = 'じかん: ' + lb.time; $('dbgWeather').textContent = 'てんき: ' + lb.weather;
    };
    const openDbg = (v) => { dp.hidden = !v; $('dbgBtn').setAttribute('aria-expanded', String(v)); if (v) dbgUi(); };
    $('dbgBtn').addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); });
    $('dbgBtn').addEventListener('click', () => openDbg(dp.hidden));
    dp.addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); });
    dp.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !b.dataset.d) return;
      const [k, a] = b.dataset.d.split(':');
      if (k === 'close') return openDbg(false);
      adv.dbg[k](a); Sound.pop(); dbgUi();
    });
    $('dbgPow').addEventListener('input', () => { adv.dbg.set('pow', $('dbgPow').value); dbgUi(); });
    $('dbgDist').addEventListener('input', () => { adv.dbg.set('dist', $('dbgDist').value); dbgUi(); });
    adv.openDbg = openDbg;
  }
  if (adv.lite()) renderer.setPixelRatio(1);
  // おもい きかいでは さいしょから かるく: はじめの 数秒の なめらかさを はかって 一度だけ きめる(メニューで いつでも もどせる)
  const liteAuto = {done: store.getItem('kidschara.liteChecked') === '1' || store.getItem('kidschara.lite') !== null, t: 0, n: 0, sum: 0};
  function liteAutoStep(dt) {
    if (liteAuto.done || document.hidden) return;
    liteAuto.t += dt; if (liteAuto.t < 2.5) return;           // よみこみ直後は はからない
    liteAuto.n++; liteAuto.sum += dt;
    if (liteAuto.t < (mode === 'adv' ? 6 : 7)) return;
    const fps = liteAuto.n / Math.max(.01, liteAuto.sum); liteAuto.done = true; store.setItem('kidschara.liteChecked', '1');
    if (fps < 34 && !adv.lite()) {
      adv.setLite(true); renderer.setPixelRatio(1); resize(); menuText();
      banner('うごきが ゆっくりなので がめんを かるくしたよ（…から もどせる）', 4);
    }
  }
  // 森は おうちより おもいので、はじめて 森に 入った時に もう一度だけ はかる(自分で えらんだ時は さわらない)
  const liteAdv = {done: store.getItem('kidschara.liteCheckedAdv') === '1' || store.getItem('kidschara.lite') !== null, t: 0, n: 0, sum: 0};
  function liteAdvStep(dt) {
    if (liteAdv.done) return;
    if (mode !== 'adv' || document.hidden || adv.lite()) { liteAdv.t = liteAdv.n = liteAdv.sum = 0; return; }
    liteAdv.t += dt; if (liteAdv.t < 3) return;
    liteAdv.n++; liteAdv.sum += dt; if (liteAdv.t < 8) return;
    const fps = liteAdv.n / Math.max(.01, liteAdv.sum); liteAdv.done = true; store.setItem('kidschara.liteCheckedAdv', '1');
    if (fps < 30 && store.getItem('kidschara.lite') === null) {
      adv.setLite(true); renderer.setPixelRatio(1); resize(); menuText();
      banner('もりが おもいので がめんを かるくしたよ（…から もどせる）', 4);
    }
  }
  const huntText={
    ready:'あわが 出る場所を 見てね。練習では たおれないよ。',
    'wind-line':'あわが でた！ 水の しるしから よけよう',
    'wind-ring':'からだを ちぢめた！ 円の そとへ',
    water:'水が くるよ！',
    open:'おなかが みえた！ いまが チャンス',
    won:'やったね！',lost:'つぎは 合図を みて よけよう',
  };
  function updateHuntPractice(){
    const status=huntOrigin&&adv.huntStatus?.();
    if(!status)return;
    const el=$('huntPractice'), cue=$('huntCue'),phase=status.phase;
    const msg=huntText[phase]||huntText.ready;
    const text=status.notice||msg;
    if(el.dataset.phase!==phase)el.dataset.phase=phase;
    if(cue.textContent!==text)cue.textContent=text;
    for(const [id,k] of [['huntWood','normal'],['huntThunder','thunder']]){
      const btn=$(id), v=String(status.weapon===k);
      if(btn.getAttribute('aria-pressed')!==v)btn.setAttribute('aria-pressed',v);
    }
    if((phase==='won'||phase==='lost')&&!huntRoundEnding&&$('huntResult').hidden){
      const title=phase==='won'?'うでだめし クリア！':'もういっかい ためそう';
      $('huntResultTitle').textContent=title;
      $('huntResultText').textContent=phase==='won'?'よけてから おなかを ねらえたね。同じ相手に、ちがうつえでも ためせるよ。':'合図が出たら よける。おなかが 見えたら「わざ」が チャンス。';
      $('huntResult').hidden=false;$('huntRetry').focus({preventScroll:true});
    }
  }
  function enterHuntRound(){
    advBail=false;advErr=0;huntRoundEnding=false;
    $('huntResult').hidden=true;$('advPick').hidden=true;
    $('huntPractice').hidden=false;$('advUI').classList.add('hunt-active');
    adv.enter('power');
    if(adv.beginFrogPractice()===false)throw Error('うでだめしを はじめられなかった');
    adv.setHuntWeapon(huntWeapon);
    updateHuntPractice();
  }
  function beginHunt(){
    if(changingScene||mode!=='home'||huntOrigin||typeof adv.beginFrogPractice!=='function')return;
    Sound.unlock();closeTray();closePanels();stopAll();save();
    $('advPick').hidden=true;
    fadeTo(()=>{
      huntOrigin=s; s=JSON.parse(JSON.stringify(s));s.asleep=false;s.woke=false;
      s.bag={...s.bag};s.full=.96;s.sleepy=.05;
      stamps.clear();setRoomMode('adv');cleanupPlay();stopAll();banner('',0);hint('');
      home.group.visible=false;field.group.visible=false;$('homeNav').hidden=true;
      try{enterHuntRound();}catch(e){oops('うでだめし',e);leaveHunt();}
    });
  }
  function leaveHunt(){
    if(!huntOrigin||huntRoundEnding)return;
    if(changingScene){setTimeout(leaveHunt,200);return;}
    huntRoundEnding=true;
    fadeTo(()=>{
      restoreHomeFromAdventure();
      s=huntOrigin;huntOrigin=null;huntRoundEnding=false;
      $('huntResult').hidden=true;$('huntPractice').hidden=true;
      $('advUI').classList.remove('hunt-active');
      if(s.asleep)showHouse(expanded().sleep==='upstairs'&&expanded().open.upstairs?'upstairs':'home');
      placeDecor();placeFurn();refresh();
      say('おかえり！',1.8);
    });
  }
  $('pickHunt').addEventListener('click',beginHunt);
  for(const [id,key] of [['huntWood','normal'],['huntThunder','thunder']]){
    $(id).addEventListener('pointerdown',e=>e.stopPropagation());
    $(id).addEventListener('click',e=>{
      e.stopPropagation();if(!huntOrigin||huntRoundEnding)return;
      if(adv.setHuntWeapon(key)!==false){huntWeapon=key;Sound.pop();}
      updateHuntPractice();
    });
  }
  for(const id of ['huntRetry','huntBack'])$(id).addEventListener('pointerdown',e=>e.stopPropagation());
  $('huntRetry').addEventListener('click',e=>{
    e.stopPropagation();if(!huntOrigin||huntRoundEnding||changingScene)return;
    Sound.unlock();huntRoundEnding=true;
    fadeTo(()=>{try{adv.exit();enterHuntRound();}catch(err){huntRoundEnding=false;oops('うでだめし',err);leaveHunt();}});
  });
  $('huntBack').addEventListener('click',e=>{e.stopPropagation();leaveHunt();});
  let adventureHintRun = 0;
  function goAdv() {
    if (changingScene || mode !== "home") return;
    closeTray(); closePanels();
    if (s.asleep) { say('すやすや…'); return; }
    if (s.full < .15) { faceCamera(); me.doAct('no'); say('おなか すいて たたかえない…'); return; }
    stopAll(); $('homeNav').hidden = true;
    adv.openPick((role) => fadeTo(() => {
      stamps.clear();setRoomMode('adv'); banner('',0); hint(''); cleanupPlay(); stopAll();
      home.group.visible = false; field.group.visible = false;
      $('topBar').hidden = true; $('advUI').hidden = false;
      s.full = Math.max(0, s.full - .06); s.sleepy = Math.min(1, s.sleepy + .06);
      advBail = false; advErr = 0;
      try { adv.enter(role); } catch (e) { oops('ぼうけんに はいる', e); advBail = true; try { leaveAdv({items: {}, wins: [], firstWins: [], ran: true}); } catch (e2) { oops('かえる', e2); } return; }
      save();
      if (!s._advHint2) {   // はじめての ぼうけん: まず あるきかた(ゆびの え つき)、つぎに よけかた
        s._advHint2 = 1; const fd = $('fingerDemo'); if (fd) fd.classList.add('on');
        hint('ひだりを なぞって あるこう', {band: 1, sec: 5});
        const run = ++adventureHintRun;
        setTimeout(() => { if (run !== adventureHintRun) return; if (fd) fd.classList.remove('on'); if (mode === 'adv') hint('あかい しるしが でたら 「よける」！', {band: 1, sec: 4}); }, 5200);
      }
    }), () => { $('homeNav').hidden = false; });
  }
  function restoreHomeFromAdventure() {
    const finger = $('fingerDemo'); if (finger) finger.classList.remove('on');
    adventureHintRun++;
    clearTimeout(visitTimer);
    $('advVisit').textContent = '';
    hint(''); banner('', 0); monSay('', 0); stamps.clear();
    setRoomMode('home'); // hide combat input even if optional adventure cleanup throws
    $('homeNav').hidden = false;
    try { adv.exit(); } catch (e) { oops('ぼうけんを とじる', e); }
    if (adv.openDbg) adv.openDbg(false);
    field.group.visible = false;
    home.group.visible = true; setHomeLook();
    Object.assign(ptr, {down:false,id:null,kind:null,onMe:false,moved:0}); autoCam = null; peek = null; quietT = 0; camRoll = 0;
    me.root.visible = true;
    me.root.position.set(home.doorPos.x, 0, home.doorPos.z + .4); me.root.rotation.y = 0; snapCam = true; me.setState('idle');
    if (buddy) buddy.root.position.set(home.doorPos.x + .9, 0, home.doorPos.z + .7);
  }
  function leaveAdv(r) {
    if(huntOrigin){leaveHunt();return;}
    if (mode !== 'adv') return;
    if (changingScene) { setTimeout(() => leaveAdv(r), 420); return; }
    fadeTo(() => {
      restoreHomeFromAdventure();
      if (Care.huntCheck) { r.hunts = r.hunts || []; let H; while ((H = Care.huntCheck(s))) {r.hunts.push(H.id);const add=AdventureLevel.award(s,'hunt',H.id);if(add){r.xp=(r.xp||0)+add.delta;levelUp(add);}} if (r.hunts.length) r.ran = false; }   // まえに かっていた ぶんも ここで クリア
      let g = false; const nw = r.wins.length, big = r.wins.filter(k => k !== 'chibimoko');
      if (nw) { s.mood = Math.min(1, s.mood + .05 + .05 * big.length); s.bond += 1 + 2 * big.length; g = Care.grow(s, Math.min(6, 1 + nw + 2 * big.length), Date.now()); }
      placeDecor(); save(); refresh();
      recordFurnitureRecipes(r.items||{});
      if (r.ran && !Object.keys(r.items||{}).length && !workbenchState().recipeNews.length) { say('ただいま！'); }
      else {
        $('tripGot').innerHTML = '';
        Object.keys(r.items).forEach(k => { const e = document.createElement('span'); e.textContent = itemName(k) + ' ×' + r.items[k]; $('tripGot').appendChild(e); });
        if(r.xp){const e=document.createElement('span');e.textContent='ぼうけん XP ＋'+r.xp;$('tripGot').appendChild(e);}
        if (nw) { const e = document.createElement('span'); e.textContent = 'やっつけた: ' + nw; $('tripGot').appendChild(e); }
        if (r.opened) { const e = document.createElement('span'); e.textContent = 'だいボスの ひろばへの みちが ひらいた'; $('tripGot').appendChild(e); }
        (r.hunts || []).forEach(id => { const H = Care.HUNTS.find(h => h.id === id); if (!H) return; const e = document.createElement('span'); e.textContent = 'いらい クリア ' + '★'.repeat(H.star) + ' ' + H.text + '（ごほうび: ' + H.gift.map(([k, n]) => itemName(k) + ' ×' + n).join('・') + '）'; $('tripGot').appendChild(e); });
        if (r.broke && r.broke.length) { const e = document.createElement('span'); e.textContent = 'とれた ところ: ' + r.broke.map(k => Adventure.MONS[k].name + 'の ' + Adventure.MONS[k].part.name).join('・'); $('tripGot').appendChild(e); }
        if (r.strong && r.strong.length) { const e = document.createElement('span'); e.textContent = 'つよい すがたに かった: ' + Array.from(new Set(r.strong)).map(k => Adventure.MONS[k].name).join('・'); $('tripGot').appendChild(e); }
        if (r.firstWins.includes('mokodon')) { const e = document.createElement('span'); e.textContent = 'おくのもりへの みちが ひらいた'; $('tripGot').appendChild(e); }
        if (r.newPlaces && r.newPlaces.length) { const e = document.createElement('span'); e.textContent = 'はじめての ばしょ: ' + r.newPlaces.join('・'); $('tripGot').appendChild(e); }
        if (r.chests) { const e = document.createElement('span'); e.textContent = 'たからばこ: ' + r.chests; $('tripGot').appendChild(e); }
        if (r.otomo && window.Otomo) { const e = document.createElement('span'); e.textContent = 'なかまに なった: ' + (r.kiraJoin ? 'キラ' : '') + Otomo.DEFS[r.otomo].name; $('tripGot').appendChild(e); }
        if (r.rare) { const e = document.createElement('span'); e.textContent = r.wins.includes('kiramoko') ? 'めずらしい カラポッケに あえた！' : 'カラポッケを みかけた'; $('tripGot').appendChild(e); }
        if (r.met && r.met.length) { const e = document.createElement('span'); e.textContent = 'ずかんに のった: ' + r.met.map(dexName).join('・'); $('tripGot').appendChild(e); }
        const used = Object.keys(r.used || {}); if (used.length) { const e = document.createElement('span'); e.textContent = 'つかった: ' + used.map(k => itemName(k) + ' ×' + r.used[k]).join('・'); $('tripGot').appendChild(e); }
        finishTrip('adv',r,nw);
      }
      grew(g);
    });
  }

  // ---- ボタン ----
  const tray = $('tray');
  const ICON = {
    basic: '<svg viewBox="0 0 40 40"><path d="M5 19h30c0 9-6 15-15 15S5 28 5 19z" fill="#f2c14e"/><circle cx="14" cy="17" r="3" fill="#c98f4a"/><circle cx="20" cy="15" r="3" fill="#c98f4a"/><circle cx="26" cy="17" r="3" fill="#c98f4a"/></svg>',
    fav: '<svg viewBox="0 0 40 40"><rect x="7" y="18" width="26" height="14" rx="3" fill="#fff3e3" stroke="#e8c9a8" stroke-width="2"/><rect x="7" y="16" width="26" height="5" rx="2.5" fill="var(--acc)"/><circle cx="20" cy="12" r="4" fill="#e2465b"/></svg>',
    berry: '<svg viewBox="0 0 40 40"><circle cx="15" cy="22" r="6" fill="#e2465b"/><circle cx="25" cy="24" r="6" fill="#d23a50"/><circle cx="20" cy="15" r="5.5" fill="#ea5a6d"/><path d="M20 10c2-4 6-5 9-4" stroke="#5fae57" stroke-width="2.5" fill="none"/></svg>',
    apple: '<svg viewBox="0 0 40 40"><path d="M20 13c-9-4-14 4-12 11s7 11 12 9c5 2 10-2 12-9s-3-15-12-11z" fill="#e8503e"/><path d="M20 13c0-4 1-6 3-8" stroke="#7a5233" stroke-width="2.5" fill="none"/><path d="M22 9c3-3 7-2 8 0-3 2-6 2-8 0z" fill="#6dbb6f"/></svg>',
    mushroom: '<svg viewBox="0 0 40 40"><rect x="16" y="20" width="8" height="13" rx="3" fill="#f6ead6"/><path d="M6 22c0-9 6-14 14-14s14 5 14 14z" fill="#e8584a"/><circle cx="14" cy="16" r="2.2" fill="#fff"/><circle cx="23" cy="13" r="2.4" fill="#fff"/><circle cx="27" cy="19" r="2" fill="#fff"/></svg>',
    ball: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="#7cc6fe"/><path d="M6.5 17c8 3 19 3 27 0M8 26c7-2 17-2 24 0" stroke="#fff" stroke-width="3" fill="none"/></svg>',
    bigberry: '<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="12" fill="#7b4fd6"/><circle cx="15" cy="18" r="3" fill="#a98bea"/><path d="M20 10c1-4 5-6 9-5" stroke="#5fae57" stroke-width="3" fill="none"/></svg>',
    bath: '<svg viewBox="0 0 40 40"><circle cx="13" cy="22" r="7" fill="#bfe6ff"/><circle cx="25" cy="15" r="9" fill="#d8f0ff"/><circle cx="27" cy="29" r="5" fill="#bfe6ff"/><circle cx="22" cy="12" r="2.5" fill="#fff"/></svg>',
    furn: '<svg viewBox="0 0 40 40"><path d="M8 30l9-16h6l9 16z" fill="#ffd27a"/><rect x="15" y="8" width="10" height="7" rx="2" fill="var(--acc)"/><path d="M6 32h28" stroke="#c99a6a" stroke-width="3" stroke-linecap="round"/></svg>',
    room: '<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="18" rx="3" fill="#fff4c9"/><circle cx="13" cy="12" r="2.5" fill="var(--acc)"/><circle cx="22" cy="17" r="2.5" fill="var(--acc)"/><circle cx="29" cy="11" r="2" fill="var(--acc)"/><path d="M4 26h32l-3 8H7z" fill="#e8d2b0"/><path d="M12 26l-2 8M20 26v8M28 26l2 8" stroke="#c9a77e" stroke-width="1.5"/></svg>',
    edit: '<svg viewBox="0 0 40 40"><rect x="7" y="17" width="16" height="13" rx="3" fill="#ffd27a"/><path d="M27 10l6 6-6 6M33 16H20" stroke="var(--acc)" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  const foodArt = id=>'<img alt="" src="icons/renew-room-food-'+id+'.svg">';
  function openTray(kind, btn) {
    if (!tray.hidden && tray.dataset.kind === kind) { closeTray(); return; }
    closePanels();
    tray.dataset.kind = kind; tray.innerHTML = '';
    const mk = (icon, label, sub, fn, dis) => {
      const b = document.createElement('button'); b.innerHTML = icon; const l = document.createElement('span'); l.textContent = label; b.appendChild(l);
      if (sub != null) { const sm = document.createElement('small'); sm.textContent = sub; b.appendChild(sm); }
      b.disabled = !!dis; b.addEventListener('click', fn); tray.appendChild(b);
    };
    if (kind === 'food') {
      mk(foodArt('basic'), 'いつもの', 'ごはん', () => feed('basic'));
      const favIcon = C.food && C.food.image ? '<img alt="">' : foodArt('fav');
      mk(favIcon, foodName, 'のこり ' + (s.bag.fav || 0), () => feed('fav'), !(s.bag.fav > 0));
      if (C.food && C.food.image) tray.lastChild.querySelector('img').src = C.food.image;
      ['berry', 'apple', 'mushroom', 'bigberry'].filter(k => k !== 'bigberry' || s.dex.bigberry).forEach(k => mk(foodArt(k), Care.ITEMS[k].name, 'のこり ' + (s.bag[k] || 0), () => feed(k), !(s.bag[k] > 0)));
    } else if (kind !== 'room') {
      mk(ICON.ball, 'ボール', null, startBall);
      if (furnObjs.bath) mk(ICON.bath, 'おふろ', null, () => { closeTray(); useFurn('bath'); });
      else mk(ICON.bath, 'おふろ', null, startBath);
      Object.keys(furnObjs).filter(k => ['slide','swing','trampoline','blocks','seesaw','pinwheel'].includes(k))
        .forEach(k => mk(KechaoHomeIcons(k), itemName(k), null, () => { closeTray(); useFurn(k); }));

    } else {
      // かべがみ・ゆかを えらぶ(さわると すぐ かわる)
      const fav = new T.Color(C.color || '#7fcfb4');
      s.roomOwn = s.roomOwn || {};
      const costTxt = c => Object.keys(c).map(m => itemName(m) + ' ' + (s.bag[m] || 0) + '/' + c[m]).join('・');
      [['wall', 'かべがみ', Home.WALLS], ['floor', 'ゆか', Home.FLOORS], ['bed', 'ベッド', Home.BEDS]].forEach(([k, head, list]) => {
        const h = document.createElement('p'); h.className = 'trayHead'; h.textContent = head; tray.appendChild(h);
        list.forEach(d => {
          const on = (s.room && s.room[k]) === d.id, sw = Home.swatch(k, d.id, fav), key = k + ':' + d.id;
          const locked = d.cost && !s.roomOwn[key], can = locked && Object.keys(d.cost).every(m => (s.bag[m] || 0) >= d.cost[m]);
          mk('<span class="sw"></span>', d.name, on ? 'いま これ' : locked ? (can ? 'そざいで つくれる！ ' : '') + costTxt(d.cost) : null, () => {
            if (locked) {
              if (!can) { say(Object.keys(d.cost).filter(m => (s.bag[m] || 0) < d.cost[m]).map(itemName).join('と ') + 'が たりないよ', 1.6); Sound.pop(); return; }
              Object.keys(d.cost).forEach(m => { s.bag[m] -= d.cost[m]; if (s.bag[m] <= 0) delete s.bag[m]; }); s.roomOwn[key] = true; Sound.grow(); sparks(6); banner(d.name + 'を つくったよ！', 2.5);
            }
            s.room = home.setLook(Object.assign({}, s.room, {[k]: d.id})); save(); Sound.pop();
            me.doAct('happy'); say(k === 'wall' ? 'かべが かわった！' : k === 'floor' ? 'ゆかが かわった！' : 'あたらしい ベッドだ！', 1.2);
            const st = tray.scrollTop; tray.dataset.kind = ''; openTray('room', $('playBtn')); tray.scrollTop = st;
          });
          const b = tray.lastChild, sp = b.querySelector && b.querySelector('.sw');
          if (on) b.className = 'on'; else if (locked) b.className = can ? 'lock can' : 'lock';
          if (sp && sp.style) { if (sw.image) sp.style.backgroundImage = 'url(' + sw.image + ')'; else sp.style.background = sw.color; }
        });
      });
    }
    const c = document.createElement('button'); c.className = 'close'; c.textContent = 'とじる'; c.addEventListener('click', closeTray); tray.appendChild(c);
    tray.hidden = false; btn.setAttribute('aria-pressed', 'true');
  }
  function closeTray() { tray.hidden = true; $('foodBtn').setAttribute('aria-pressed', 'false'); $('playBtn').setAttribute('aria-pressed', 'false'); }
  function closePanels() {
    $('panel').hidden = true; $('menu').hidden = true; $('book').hidden = true;
    $('faceBtn').setAttribute('aria-expanded', 'false'); $('drawerHandle').setAttribute('aria-expanded','false'); $('moreBtn').setAttribute('aria-expanded', 'false');
  }
  $('foodBtn').addEventListener('click', () => { Sound.unlock(); openTray('food', $('foodBtn')); });
  $('playBtn').addEventListener('click', () => { Sound.unlock(); openTray('play', $('playBtn')); });
  $('outBtn').addEventListener('click', () => { Sound.unlock(); goOut(); });
  $('advBtn').addEventListener('click', () => { Sound.unlock(); goAdv(); });
  $('sleepBtn').addEventListener('click', () => { Sound.unlock(); closeTray(); closePanels(); goSleep(); });
  $('homeBtn').addEventListener('click', () => { Sound.unlock(); goHome(); });
  $('tripOk').addEventListener('click', () => { $('trip').hidden = true; faceCamera(); me.doAct('happy'); Sound.happy(); hearts(3); say('ただいま！'); });
  const careTabs = [...$('panel').querySelectorAll('[data-care-tab]')];
  function selectCareTab(tab) {
    for (const button of careTabs) {
      const on = button === tab;
      button.tabIndex = on ? 0 : -1;
      button.setAttribute('aria-selected', String(on));
      $(button.dataset.careTab).hidden = !on;
    }
    $('panel').querySelector('.careScroll').scrollTop = 0;
    $('panel').dataset.drawerTab = tab.dataset.careTab;
  }
  for (const [i, tab] of careTabs.entries()) {
    tab.addEventListener('click', () => { selectCareTab(tab); refresh(); });
    tab.addEventListener('keydown', e => {
      const next = e.key === 'ArrowRight' ? (i + 1) % careTabs.length : e.key === 'ArrowLeft' ? (i + careTabs.length - 1) % careTabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? careTabs.length - 1 : -1;
      if (next < 0) return;
      e.preventDefault(); selectCareTab(careTabs[next]); refresh(); careTabs[next].focus();
    });
  }
  let drawerOrigin = null;
  function activateDrawer(tab, source, keyboard=false) {
    if (mode === 'adv' || furnEdit || changingScene) return;
    Sound.unlock();
    const p=$('panel'), toggle=!p.hidden && p.dataset.drawerTab===tab.dataset.careTab;
    closePanels(); closeTray();
    if (toggle) return;
    drawerOrigin=source; p.hidden=false; selectCareTab(tab); refresh();
    $('faceBtn').setAttribute('aria-expanded','true');
    $('drawerHandle').setAttribute('aria-expanded','true');
    if(keyboard)tab.focus();
  }
  $('pClose').addEventListener('click', () => { closePanels(); (drawerOrigin||$('faceBtn')).focus(); });
  $('panel').addEventListener('keydown', e=>{if(e.key==='Escape'){e.preventDefault();$('pClose').click()}});
  $('faceBtn').addEventListener('click', e=>activateDrawer(careTabs[0],$('faceBtn'),e.detail===0));
  $('drawerHandle').addEventListener('click',e=>activateDrawer(careTabs[1],$('drawerHandle'),e.detail===0));
  $('moreBtn').addEventListener('click', () => {
    Sound.unlock(); const m = $('menu'), open = m.hidden; closePanels(); closeTray();
    m.hidden = !open; $('moreBtn').setAttribute('aria-expanded', String(open)); menuText();
  });
  $('roomEditMenu').addEventListener('click', () => { if (mode === 'home') { closePanels(); closeTray(); furnEditOn(); } });
  $('roomLookMenu').addEventListener('click',()=>{if(mode==='home')openTray('room',$('playBtn'));});
  $('workbenchMenu').addEventListener('click',()=>openWorkbench());
  function menuText() {
    $('roomEditMenu').hidden = $('roomLookMenu').hidden = $('workbenchMenu').hidden = mode !== 'home';
    updateWorkbenchBadge();
    $('tuneBtn').textContent=life().quietMusic?'おんがくを つける':'おんがくを とめる';
    $('soundBtn').textContent = Sound.muted ? 'おと: なし → ありにする' : 'おと: あり → なしにする';
    if ($('kurabeBtn')) $('kurabeBtn').hidden = !C.trial;
    $('paceBtn').hidden = !C.trial; $('fightBtn').hidden = !C.trial; $('watchCamBtn').hidden = !C.trial; $('watchPeekBtn').hidden = !C.trial; $('furnGiftBtn').hidden = !C.trial; $('visitBtn').hidden = !(window.Visit && Visit.online);
    $('hatBtn').hidden = !(C.model && C.model.hat); $('hatBtn').textContent = s.hat === false ? 'ぼうしを かぶる' : 'ぼうしを とる';
    $('liteBtn').textContent = adv.lite() ? 'がめん: かるい → ふつうにする' : 'がめん: ふつう → かるくする';
    $('fightBtn').textContent = 'たたかいかた: ' + Adventure.STYLES[adv.style].label + ' (ためし)';
    $('paceBtn').textContent = Care.pace === 'fast' ? 'そだつはやさ: ためし(はやい)' : 'そだつはやさ: ほんばん(ゆっくり)';
    $('verTxt').textContent = C.trial ? 'ためし版。きろくは この たんまつ だけに のこるよ' : 'きろくは この たんまつ だけに のこるよ';
  }
  if ($('kurabeBtn')) $('kurabeBtn').addEventListener('click', () => { kurabe(); });
  $('liteBtn').addEventListener('click', () => { liteAuto.done = true; store.setItem('kidschara.liteChecked', '1'); const v = !adv.lite(); adv.setLite(v); renderer.setPixelRatio(v ? 1 : Math.min(window.devicePixelRatio || 1, 2)); resize(); menuText(); Sound.pop(); });
  // ぼうしの つけはずし(ぼうしが ある キャラだけ)
  if (C.model && C.model.hat) {
    if (s.hat == null) s.hat = true; me.setHat(s.hat);
    $('hatBtn').addEventListener('click', () => { s.hat = !s.hat; me.setHat(s.hat); save(); menuText(); Sound.pop(); closePanels(); me.doAct('happy'); say(s.hat ? 'ぼうし かぶった！' : 'ぼうし とったよ', 1.4); });
  }
  $('tuneBtn').addEventListener('click',()=>{life().quietMusic=!life().quietMusic;save();menuText();Sound.pop()});
  $('soundBtn').addEventListener('click', () => { Sound.setMuted(!Sound.muted); menuText(); Sound.pop(); });
  $('paceBtn').addEventListener('click', () => { Care.pace = Care.pace === 'fast' ? 'full' : 'fast'; store.setItem('kidschara.' + C.id + '.pace', Care.pace); menuText(); });
  $('fightBtn').addEventListener('click', () => {
    const ids = Object.keys(Adventure.STYLES), next = ids[(ids.indexOf(adv.style) + 1) % ids.length];
    adv.setStyle(next); store.setItem('kidschara.' + C.id + '.fight', next); menuText(); Sound.pop();
  });
  $('resetBtn').addEventListener('click', () => { closePanels(); $('dlgTxt').textContent = C.name + 'を あかちゃんから やりなおす？ いまの きろくは きえるよ'; $('dlg').hidden = false; });
  $('dlgNo').addEventListener('click', () => { $('dlg').hidden = true; });
  $('dlgYes').addEventListener('click', () => {
    $('dlg').hidden = true; s = Care.reset(store, C.id, Date.now()); s.field = {};journal.reset();
    if (mode === 'field') goHome();
    if (mode === 'adv') restoreHomeFromAdventure();
    if (furnEdit) furnEditOff();
    cleanupPlay(); stopAll(); me.setState('idle'); me.root.position.set(0, 0, .6); me.setStage(0, Care.SIZE[0]);
    showHouse('home');setHomeLook();applyRoom(); placeDecor(); placeFurn(); save(); refresh(); banner('はじめまして！\n' + C.name + 'だよ');
  });

  function cleanupPlay() {
    if (ball) { scene.remove(ball.mesh); ball = null; }
    bubbles.forEach(b => scene.remove(b.m)); bubbles = [];
    if (foodObj) { home.bowl.remove(foodObj); foodObj = null; }
  }

  // ---- ようす ----
  function bar(id, v, lowBad) { const e = $(id); e.style.width = Math.round(v * 100) + '%'; e.classList.toggle('low', lowBad ? v < .25 : v > .8); }
  // The drawer uses silhouettes drawn in the game style; labels remain visible on every card.
  const bagShapes = {
    seed:'<path d="M12 24c0-9 7-14 12-14s12 5 12 14c0 10-7 17-12 17S12 34 12 24Z" fill="#ce8c55"/><path d="M10 24c0-10 6-15 14-15s14 5 14 15Z" fill="#824b32"/><path d="M24 9V4m-8 15 4-4m4 4 4-4m3 5 3-3" fill="none"/>',
    flower:'<path d="M24 24v17m0-6c6-10 11-5 10-4-2 4-6 5-10 4Z" fill="#79ad71"/><path d="M24 14c-2-10 8-10 8-2 11-3 12 9 4 11 4 8-7 12-11 5-5 8-15 3-11-5-10-2-7-13 1-12 2-8 9-5 9 3" fill="#eb8da8"/><circle cx="24" cy="21" r="5" fill="#ffd47b"/>',
    stone:'<path d="m6 28 10-16 17-4 9 20-9 10-20-1Z" fill="#82c8df"/><path d="m16 12 5 16 12-20m-12 20-8 9m8-9 21 0" fill="none"/><path d="M7 8v9m-4-5h8" stroke="#c47735"/>',
    leaf:'<path d="M9 28C9 11 25 7 40 8c0 14-5 31-21 31-6 0-10-3-10-11Z" fill="#91bd6c"/><path d="M6 41 33 14m-10 9-2-7m-3 13 10-1" fill="none"/>',
    fluff:'<path d="M10 32c-8-3-7-13 0-15-1-7 7-12 13-8 4-5 12-3 14 4 8 3 9 12 3 16 1 8-9 11-15 7-6 5-13 3-15-4Z" fill="#f6e9cf"/><path d="M16 24c2-4 5-4 7-1m6 2c2-3 4-3 6-1" fill="none"/>',
    horn:'<path d="M12 35c0-6 11-12 15-17 3-4 5-8 6-13 8 11 4 22-1 29-6 9-18 9-20 1Z" fill="#f5d8a4"/><path d="m17 29 8 5m-1-12 7 4m-2-10 6 2" fill="none"/>',
    wood:'<path d="M7 20 26 9l14 12-17 13Z" fill="#d7a05f"/><path d="M7 20v9l16 12v-7m0 7 17-13v-7" fill="#ae6c3e"/><path d="m14 22 14-8m-9 13 14-9" fill="none"/>',
    rainbow:'<path d="M7 34a17 17 0 0 1 34 0h-7a10 10 0 0 0-20 0Z" fill="#f69caa"/><path d="M12 34a12 12 0 0 1 24 0m-19 0a7 7 0 0 1 14 0" fill="none" stroke="#ffdb7c" stroke-width="3"/><path d="M22 32h5m-3-3v6" stroke="#79bcb3"/>',
    scale:'<path d="M24 6c14 7 17 12 17 19 0 10-8 16-17 17-9-1-17-7-17-17 0-7 3-12 17-19Z" fill="#b5a1d7"/><path d="M13 20c4 12 18 12 22 0M18 14c3 8 9 8 12 0" fill="none"/>',
    stick:'<path d="M10 34 31 13l5 5-21 22Z" fill="#c69357"/><path d="m34 5 3 6 7 2-5 5 1 7-6-3-6 3 1-7-5-5 7-2Z" fill="#ffd47b"/>',
    coat:'<path d="m11 13 8-5 5 7 5-7 8 5 4 23H7Z" fill="#98c9b0"/><path d="m24 15-3 21m-2-18 6 2" fill="none"/>',
    shoe:'<path d="M11 8h14v15c6 4 12 4 14 8 5 9-22 10-30 3-3-3-2-8 0-13Z" fill="#d9a45f"/><path d="m13 17 8 2m-8 4 8 2m-12 6c10 6 21 7 30 1" fill="none"/>',
    stool:'<path d="M10 24h28v6H10Zm3 6-3 11m25-11 3 11" fill="#d6a168"/><path d="M9 14c0-4 6-7 15-7s15 3 15 7v8H9Z" fill="#e98660"/><path d="m16 13 2-1m11 2 2-1" stroke="#fff0b3"/>',
    bath:'<path d="M7 22h34c0 13-8 17-17 17S7 35 7 22Z" fill="#a7cce3"/><path d="M9 22c4-5 26-5 30 0M13 38l-2 4m24-4 2 4" fill="none"/><circle cx="16" cy="14" r="5" fill="#e7f1ef"/><circle cx="27" cy="10" r="5" fill="#e7f1ef"/>',
    lamp:'<path d="M24 8v-4m14 9 3-3m-31 3-3-3" stroke="#b57a3c"/><path d="M15 35h18l4 5H11Z" fill="#bc8953"/><path d="M21 19h6v17h-6Z" fill="#ffcf87"/><path d="M5 25c1-11 9-16 19-16s18 5 19 16c-7 4-31 4-38 0Z" fill="#ed8e54"/><path d="m15 20 3-1m11-3 3 1" stroke="#fff5d6" stroke-width="4"/>',
    doll:'<path d="M11 18h26l2 20c-6 5-23 5-30 0Z" fill="#c48d60"/><ellipse cx="24" cy="18" rx="13" ry="8" fill="#f0ce9b"/><path d="M24 13c-4-7-11-7-12-3 3 4 8 5 12 3 4-7 11-7 12-3-3 4-8 5-12 3Z" fill="#91b76b"/><path d="M18 29v2m12-2v2m-9 4q3 3 6 0" fill="none"/>',
    charm:'<path d="M12 17c0-5 6-7 12-7s12 2 12 7l2 18c-4 7-24 7-28 0Z" fill="#83b3ba"/><path d="M20 10v-4h8v4m-9 16 4 4 7-8" fill="none"/>'
  };
  const bagNamed={flower:'flower',stone:'stone',fluff:'fluff',fur:'fluff',horn:'horn',kiba:'horn',goldleaf:'leaf',donguri:'seed',kiwood:'wood',moss:'leaf',lotus:'scale',petal:'flower',cloud:'fluff',rainbow:'rainbow',uroko:'scale',ryuuroko:'rainbow',kora:'scale',omamori:'charm',starlamp:'lamp',cloudpillow:'fluff',bookshelf:'wood',pinwheel:'rainbow',logseat:'stool',gemstand:'stone',bath:'bath',stool:'stool',bench:'stool',meadowmat:'flower',gemclock:'stone',pocketboss:'doll',caplamp:'lamp',dango:'seed',kindango:'seed'};
  function drawInventory() {
    const bag=$('pBag');
    const list=[['fav',s.bag.fav||0],...Object.keys(Care.ITEMS).map(k=>[k,s.bag[k]||0])].filter(([,n])=>n>0);
    const signature=JSON.stringify(list); if(bag.dataset.sig===signature)return;
    bag.dataset.sig=signature;bag.replaceChildren();
    if(!list.length){const e=document.createElement('p');e.className='drawerEmpty';e.textContent='まだ もちものが ないよ';bag.append(e);return;}
    for(const [key,count] of list){
      const card=document.createElement('div'); card.className='drawerItem';card.setAttribute('role','listitem');
      const art=document.createElement('div');art.className='drawerItemArt';art.setAttribute('aria-hidden','true');
      const def=Care.ITEMS[key],kind=def?.kind;
      if(key==='fav' && C.food?.image){const im=document.createElement('img');im.src=C.food.image;im.alt='';im.loading='lazy';art.append(im)}
      else if(ICON[key] && !['furn','room','edit'].includes(key)){art.innerHTML=ICON[key]}
      else{
        const shape=bagNamed[key] || (key==='kasa'?'stool':key.startsWith('buki')?'stick':key.startsWith('fuku')?'coat':key.startsWith('kutsu')?'shoe':kind==='furn'?'stool':kind==='mat'?'wood':'charm');
        art.innerHTML='<svg viewBox="0 0 48 48" fill="none" stroke="#774b37" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+bagShapes[shape]+'</svg>';
      }
      const name=document.createElement('strong');name.textContent=itemName(key);
      const amount=document.createElement('b');amount.className='drawerCount';amount.textContent='×'+count;
      card.append(art,name,amount);bag.append(card);
    }
  }
  function refresh() {
    $('stageTxt').textContent = Care.STAGES[s.stage];
    $('faceBtn').classList.toggle('hungry', s.full < .25);
    $('sleepTxt').textContent = s.asleep ? 'おきる' : 'ねる';
    if ($('panel').hidden) return;
    $('pName').textContent = C.name + '（' + Care.STAGES[s.stage] + '）';
    bar('mFull', s.full, true); bar('mMood', s.mood, true); bar('mSleepy', s.sleepy, false);
    const lv = Care.bondLevel(s); $('mBond').innerHTML = '';
    for (let i = 0; i < 5; i++) { const sp = document.createElement('span'); sp.innerHTML = HEART; sp.style.opacity = i < lv ? 1 : .22; $('mBond').appendChild(sp); }
    if (!$('careBag').hidden) drawInventory();
    otomoUi(); wishUi(); huntUi(); showLevel($('homeLevel'));
  }
  // ---- かりの いらい(いまの 1つ) ----
  function huntUi() {
    const box = $('pHunt'); if (!box || !Care.hunt) return;
    const h = Care.hunt(s); box.innerHTML = '';
    const b = document.createElement('b'); b.textContent = 'かりの いらい'; box.appendChild(b);
    if (!h) { box.appendChild(document.createTextNode('ぜんぶ クリア！ すごい！')); return; }
    box.appendChild(document.createTextNode('★'.repeat(h.def.star) + ' ' + h.def.text + '　' + h.got + '/' + h.def.n + (h.def.opens ? '　→ ' + h.def.opens + 'へ' : '')));
  }
  // ---- きょうの おねがい ----
  function wishUi() {
    const box = $('pWish'); if (!box) return;
    Care.wish(s, Date.now()); const w = s.wish, D = Care.wishDef(s); if (!D) { box.textContent = ''; return; }
    box.innerHTML = '';
    const b = document.createElement('b'); b.textContent = 'きょうの おねがい'; box.appendChild(b);
    box.appendChild(document.createTextNode(D.text + (w.done ? '　かなった！' : '　' + w.got + '/' + D.n) + '　ごほうび: ' + itemName(w.gift[0]) + (w.gift[1] > 1 ? ' ×' + w.gift[1] : '')));
    box.classList.toggle('done', !!w.done);
  }
  function wishCheck() {
    if (!s.wish || s.wish.told || mode === 'adv') return;
    s.wish.told = true;
    setTimeout(() => { banner('おねがい かなった！ ごほうびに ' + itemName(s.wish.gift[0]) + ' を もらったよ', 4); Sound.grow(); hearts(4); sparks(8); refresh(); save(); }, 600);
  }
  // ---- もちもの作り・ずかん ----
  function dexName(key) {
    if (key.indexOf('otomo:') === 0) { const k = key.slice(6); return window.Otomo && Otomo.DEFS[k] ? Otomo.DEFS[k].name : k; }
    return Adventure.MONS[key] ? Adventure.MONS[key].name : key;
  }
  const starterRecipes=new Set(['stool','bath']);
  const furnitureFinds={kasa:['caplamp','pocketboss','toilet'],flower:['meadowmat'],kiwood:['slide','logseat'],fur:['swing','otomobed'],fluff:['trampoline','cloudpillow'],donguri:['blocks'],horn:['seesaw'],uroko:['gemclock','gemstand'],goldleaf:['starlamp'],petal:['pinwheel'],mushroom:['bookshelf']};
  const isFurnitureRecipe=id=>Care.ITEMS[id]?.kind==='furn'&&!!Care.RECIPES[id];
  function workbenchState(){
    const d=life();
    if(!d.recipeUnlocks||typeof d.recipeUnlocks!=='object'||Array.isArray(d.recipeUnlocks))d.recipeUnlocks={};
    if(!Array.isArray(d.recipeNews))d.recipeNews=[];
    return d;
  }
  const recipeKnown=id=>isFurnitureRecipe(id)&&(starterRecipes.has(id)||!!s.bag[id]||!!s.dex?.[id]||Object.hasOwn(workbenchState().recipeUnlocks,id));
  function updateWorkbenchBadge(){
    workbenchPinNew.hidden=$('wbTag').hidden=!workbenchState().recipeNews.length;
  }
  function discoverFurnitureRecipe(id){
    if(!isFurnitureRecipe(id)||recipeKnown(id))return false;
    const D=workbenchState();D.recipeUnlocks[id]=true;D.recipeNews.push(id);
    updateWorkbenchBadge();save();return true;
  }
  function recordFurnitureRecipes(items){
    // Unlock when finding the corresponding clue/material on an outing. Owned furniture stays usable.
    for(const [k,n] of Object.entries(items))if(n>0)for(const id of furnitureFinds[k]||[])discoverFurnitureRecipe(id);
  }
  const workbenchUI={filter:'all',focus:null,newIds:[]};
  function openWorkbench(id){
    if(mode!=='home'||furnEdit)return false;
    const D=workbenchState();workbenchUI.newIds=D.recipeNews.slice();
    workbenchUI.focus=recipeKnown(id)?id:null;workbenchUI.filter='all';
    if(D.recipeNews.length){D.recipeNews=[];updateWorkbenchBadge();save();}
    openBook('workbench');return true;
  }
  window.KechaoWorkbench={discover:discoverFurnitureRecipe,open:openWorkbench};
  function paintWorkbench(){
    const list=$('bookList'),D=workbenchState(),u=workbenchUI;
    const E=(tag,cl,t)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(t)n.textContent=t;return n;};
    const button=(cl,t,fn)=>{const n=E('button',cl,t);n.type='button';n.onclick=fn;return n;};
    const ids=Object.keys(Care.RECIPES).filter(isFurnitureRecipe),known=ids.filter(recipeKnown);
    $('bookTitle').textContent='さぎょうだい';
    $('bookSub').textContent='かぐカタログ ・ おでかけで つくりかたを みつけよう';
    const ready=id=>recipeKnown(id)&&Care.canCraft(s,id);
    const filters=E('div','wbFilters');filters.setAttribute('role','group');filters.setAttribute('aria-label','かぐを えらぶ');
    for(const [key,label] of [['all','みつけた'],['ready','つくれる'],['owned','もってる']]){
      const b=button('',label,()=>{u.filter=key;u.focus=null;drawBook();});b.setAttribute('aria-pressed',String(u.filter===key));filters.append(b);
    }
    list.append(filters);
    const id=u.focus;
    if(id&&recipeKnown(id)){
      const R=Care.RECIPES[id], detail=E('section','wbDetail');detail.dataset.recipe=id;
      detail.append(E('h4','',itemName(id)),E('p','',R.desc));
      const needs=E('ul');detail.append(needs);
      for(const [k,count] of Object.entries(R.need)){
        const have=s.bag[k]||0,ok=have>=count, li=E('li',ok?'wbEnough':'wbMissing',itemName(k)+' '+have+'／'+count);
        if(!ok){
          const foe=window.ForestRoster?.ids?.filter(q=>(Adventure.MONS[q]?.drops||[]).some(([m])=>m===k))||[];
          const areas=[...new Set(foe.flatMap(q=>(ForestRoster.entries[q]?.positions||[]).map(([z])=>Adventure.AREAS.find(a=>a.id===z)?.name).filter(Boolean)))];
          if(k==='flower')areas.unshift('はらっぱ');
          if(areas.length)li.append(E('small','','さがすなら：'+[...new Set(areas)].slice(0,3).join('・')));
        }
        needs.append(li);
      }
      let b;
      if(s.bag[id]>0){
        const on=!!roomFurn()[id],at=whereFurn(id);
        b=button('ok',on?'しまう':at?'ここに うつす':'へやに おく',()=>{
          if(on){delete roomFurn()[id];placeFurn();save();Sound.pop();drawBook();}
          else furnEditOn(id);
        });b.disabled=!floorAllows(id);
      }else{
        const can=ready(id);
        b=button(can?'ok':'',can?'つくる':'そざいが たりない',()=>{
          if(!recipeKnown(id)||!Care.craft(s,id))return;
          if(Journal.special.includes(id))journal.record('souvenir',itemName(id)+'を つくったよ');
          Sound.happy();sparks(8);hearts(2);faceCamera();me.doAct('happy');
          banner(itemName(id)+'が できた！',2.7);placeDecor();save();drawBook();refresh();
        });b.disabled=!can;
      }
      detail.append(b);list.append(detail);
    }
    const cards=E('div','wbCards');
    const visible=known.filter(k=>u.filter==='all'||(u.filter==='ready'?ready(k):s.bag[k]>0));
    visible.sort((a,b)=>Number(u.newIds.includes(b))-Number(u.newIds.includes(a)));
    for(const k of visible){
      const b=button('wbCard'+(ready(k)?' ready':''),'',()=>{u.focus=k;drawBook();$('book').scrollTop=0;$('bookList').querySelector('.wbDetail button:not(:disabled)')?.focus({preventScroll:true});});
      b.dataset.recipe=k;b.setAttribute('aria-pressed',String(id===k));
      const art=E('span','wbArt');art.innerHTML=KechaoHomeIcons(k);
      b.append(art,E('strong','',itemName(k)),E('small','',(u.newIds.includes(k)?'NEW ・ ':'')+(s.bag[k]>0?'もってる':ready(k)?'つくれる':'そざいを あつめよう')));
      cards.append(b);
    }
    if(cards.childElementCount)list.append(cards);else list.append(E('p','wbEmpty',u.filter==='owned'?'まだ もっている かぐは ないよ':'そざいを あつめると ここに ならぶよ'));
    if(ids.length>known.length)list.append(E('p','wbUnknown','まだ みつけていない つくりかた：'+(ids.length-known.length)));
  }
  function openBook(kind) {
    closePanels(); closeTray(); Sound.pop();
    $('book').dataset.kind = kind; drawBook(); $('book').hidden = false; $('book').scrollTop=0;
  }
  function drawBook() {
    const kind = $('book').dataset.kind, list = $('bookList'); list.innerHTML = '';
    const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; (parent || list).appendChild(e); return e; };
    if(kind==='story'){journal.draw(el);return;}
    if(kind==='workbench'){paintWorkbench();return;}
    if (kind === 'craft') {
      $('bookTitle').textContent = 'もちもの作り';
      const G = Care.gear ? Care.gear(s) : {on: {}};
      $('bookSub').textContent = 'もりや はらっぱで みつけた ものや、あいてから もらった そざいで つくろう';
      const isEq = (id) => Care.ITEMS[id] && Care.ITEMS[id].kind === 'equip', isF = (id) => Care.ITEMS[id] && Care.ITEMS[id].kind === 'furn';
      const RK = Object.keys(Care.RECIPES).sort((a,b)=>Number(Journal.special.includes(b))-Number(Journal.special.includes(a))), ids = RK.filter(id => !isEq(id) && !isF(id)).concat(['-'], RK.filter(isEq));
      const jump=el('button','furnJump','さぎょうだいの かぐカタログ  ›');
      const book=$('book');
      jump.addEventListener('click',()=>openWorkbench());
      el('h4', null, 'もちもの');
      ids.forEach(id => {
        if (id === '-') { el('h4', null, 'そうび（つくると じどうで つかうよ）'); el('p', 'gearNow', (Care.SLOTS || []).map(k => k + ': ' + (G.on[k] ? itemName(G.on[k]) : 'なし')).join('　')); return; }
        if (id === '=') {
          const manage=el('button','ok wide','すいそう・しいくケース');
          manage.onclick=()=>{closePanels();nature.manager(true)};
          el('h4', 'furnHeading', 'かぐ・あそびどうぐ（へやに おくと かってに あそぶよ）');
          if (mode === 'home') { const b = el('button', 'ok wide', 'もようがえ（ゆびで うごかす）'); b.addEventListener('click', () => { $('book').hidden = true; furnEditOn(); }); }
          return;
        }
        if (isF(id) && s.bag[id] > 0) {     // もっている かぐ: おく / しまう
          const row = el('div', 'rcp'), on = !!roomFurn()[id], at=whereFurn(id);
          el('b', null, itemName(id) + (on ? '（ここに ある）' : at ? '（'+houseNames[at]+'に ある）' : '（しまってある）'), row);
          el('small', null, Care.RECIPES[id].desc, row);
          const b = el('button', on ? '' : 'ok', on ? 'しまう' : at?'ここに うつす':'へやに おく', row);
          b.disabled = mode !== 'home'||!floorAllows(id);
          b.addEventListener('click', () => {
            if (on) { delete roomFurn()[id]; placeFurn(); save(); Sound.pop(); }
            else { furnEditOn(id);return; }
            drawBook();
          });
          return;
        }
        const R = Care.RECIPES[id], row = el('div', Journal.special.includes(id)?'rcp souvenir':'rcp');
        el('b', null, itemName(id) + (isEq(id) && G.on[Care.ITEMS[id].slot] === id ? '（つかっている）' : s.bag[id] ? '（もっている ' + s.bag[id] + '）' : ''), row);
        el('small', null, R.desc, row);
        const need = el('span', 'need', null, row);
        Object.keys(R.need).forEach((k, i) => {
          const have = s.bag[k] || 0, ok = have >= R.need[k];
          if (i) need.appendChild(document.createTextNode('　'));
          const t = document.createElement(ok ? 'span' : 'i'); t.textContent = itemName(k) + ' ' + have + '/' + R.need[k]; need.appendChild(t);
        });
        const missing = Object.keys(R.need).filter(k=>(s.bag[k]||0)<R.need[k]);
        if(missing.length && !(R.once&&s.bag[id]>0)){
          const dropSources=missing.map(k=>{
            const rows=ForestRoster.ids.filter(q=>(Adventure.MONS[q]?.drops||[]).some(([m])=>m===k));
            if(!rows.length)return null;
            const met=rows.filter(q=>s.adv?.met?.[q]||s.adv?.wins?.[q]);
            const places=[...new Set(rows.flatMap(q=>ForestRoster.entries[q].positions.map(([z])=>Adventure.AREAS.find(a=>a.id===z)?.name).filter(Boolean)))];
            return itemName(k)+'：'+(met.length?met.slice(0,2).map(q=>Adventure.MONS[q].name).join('・'):places.slice(0,2).join('・'));
          }).filter(Boolean);
          if(dropSources.length){const hint=el('small','recipeTrail','さがすなら：'+dropSources.join(' ／ '),row);hint.setAttribute('aria-label','たりない そざいの ばしょ '+hint.textContent);}
        }
        const can = Care.canCraft(s, id), done = R.once && s.bag[id] > 0;
        const b = el('button', can ? 'ok' : '', done ? 'もっている' : 'つくる', row); b.disabled = !can;
        b.addEventListener('click', () => {
          if (!Care.craft(s, id)) return;
          if(Journal.special.includes(id))journal.record('souvenir',itemName(id)+'を つくったよ');
          Sound.happy(); sparks(10); hearts(2); faceCamera(); me.doAct('happy');
          banner(itemName(id) + 'が できた！' + (id === 'kora' ? ' ぼうけんで「まもり」が えらべるよ' : isEq(id) ? ' つぎの ぼうけんから つかうよ' : isF(id) ? ' もようがえで かざろう' : ''), 3.5);
          placeDecor(); save(); drawBook(); refresh();
        });
      });
    } else if (kind === 'hunt') {
      const h = Care.hunt(s), cur = h ? h.i : Care.HUNTS.length;
      $('bookTitle').textContent = 'かりの いらい';
      $('bookSub').textContent = 'じゅんばんに ひとつずつ。クリアすると ごほうびが もらえて、つぎの ばしょへ いけるよ';
      Care.HUNTS.forEach((H, i) => {
        const row = el('div', 'rcp hunt' + (i < cur ? ' done' : i > cur ? ' lock' : ''));
        el('b', null, '★'.repeat(H.star) + ' ' + (i > cur + 1 ? '？？？' : H.text), row);
        el('small', null, i > cur + 1 ? 'まだ ひみつ' : 'ごほうび: ' + H.gift.map(([k, n]) => itemName(k) + ' ×' + n).join('・') + (H.opens ? '　→ ' + H.opens + 'へ いける' : ''), row);
        el('span', 'need', i < cur ? 'クリア！' : i === cur ? 'いま ' + h.got + '/' + H.n : 'まだ', row);
      });
    } else {
      // ずかんは出会いの保存キーで照合する。絵・場所・もらえるものは現在のゲーム定義から引く。
      const book=$('book'), ad=s.adv||{}, met=ad.met||{}, wins=ad.wins||{}, od=s.otomo||{};
      const mons=Adventure.MONS, pals=window.Otomo?.DEFS||{}, roster=window.ForestRoster||{};
      const areas=Object.fromEntries(Adventure.AREAS.map(a=>[a.id,a.name]));
      const keys=[...new Set([...(roster.ids||[]),...Object.keys(mons)])].filter(k=>mons[k]);
      const data={
        foe:{label:'あいて', keys, known:k=>!!(met[k]||wins[k]), name:k=>mons[k].name},
        pal:{label:'おとも',keys:Object.keys(pals),known:k=>!!(met['otomo:'+k]||od.fr?.[k]>0||od.with===k),name:k=>pals[k].name},
        item:{label:'もの',keys:Object.keys(Care.ITEMS),known:k=>s.dex?.[k]>0||s.bag[k]>0,name:itemName}
      };
      const where=(type,k)=>{
        const ids=type==='pal'?(pals[k].areas||roster.companions?.[k]||['field']):(roster.entries?.[k]?.positions||[]).map(([area])=>area);
        return [...new Set(ids.map(id=>areas[id]).filter(Boolean))].join('・');
      };
      const loot=k=>(mons[k].drops||[]).filter(([key])=>Care.ITEMS[key]);
      const page=(node,cls,label,fn)=>{
        const b=el('button',cls,label,node);b.type='button';b.addEventListener('click',()=>{Sound.pop();fn()});return b;
      };
      function art(node,type,k){
        const face=el('div','dexArt',null,node);face.setAttribute('aria-hidden','true');
        if(type==='item'){
          const key=bagNamed[k]||(k==='kasa'?'stool':k.startsWith('buki')?'stick':k.startsWith('fuku')?'coat':k.startsWith('kutsu')?'shoe':Care.ITEMS[k].kind==='furn'?'stool':'charm');
          // Locally authored inventory SVGs only. Item names enter through textContent.
          face.innerHTML=ICON[k]||'<svg viewBox="0 0 48 48" fill="none" stroke="#774b37" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+bagShapes[key]+'</svg>';
          return;
        }
        const img=el('img',null,null,face);img.alt='';img.decoding='async';
        img.onerror=()=>{face.textContent=type==='pal'?'♥':'✦'};
        img.src=type==='foe'?'portraits/'+(mons[k].beastId||roster.entries?.[k]?.asset||k)+'-new.webp':
          (pals[k].portrait||'portraits/'+(pals[k].asset?pals[k].asset+'-new':k)+'.webp');
      }
      const collected=k=>od.fr?.[k]||0;
      const palLevel=k=>collected(k)>=Otomo.NEED?'なかま'+(od.kira?.[k]?'（キラ）':''):'なかよし '+collected(k)+' / '+Otomo.NEED;
      const likes=k=>pals[k].likes?itemName(pals[k].likes):'';
      const badge=k=>wins[k]?(mons[k].big?'なかよし ':'かった ')+wins[k]+'かい':'であったよ';
      let tab='foe', filter='all', position=0;
      function overview() {
        $('bookTitle').textContent='もりの ずかん';
        $('bookSub').textContent='';list.replaceChildren();
        const bar=el('div','dexBar'); const tabs=el('div','dexTabs',null,bar);
        for(const [type,group] of Object.entries(data)){
          const t=page(tabs,'',group.label,()=>{tab=type;filter='all';position=0;overview()});
          t.dataset.dexTab=type;t.setAttribute('aria-pressed',String(type===tab));
          el('small','',group.keys.filter(group.known).length+' / '+group.keys.length,t);
        }
        const group=data[tab], all=group.keys;
        const filters=el('div','dexFilters',null,bar);
        for(const [choice,label] of [['all','ぜんぶ'],['found',tab==='item'?'みつけた':'であった'],['new','まだ']]){
          const b=page(filters,'',label,()=>{filter=choice;position=0;overview()});
          b.dataset.dexFilter=choice;b.setAttribute('aria-pressed',String(filter===choice));
        }
        const found=all.filter(group.known), hidden=all.filter(k=>!group.known(k));
        const shown=filter==='all'?found.concat(hidden):filter==='found'?found:hidden;
        if(!shown.length){
          el('p','dexTip',filter==='new'?'ぜんぶ そろったね！':tab==='item'?'おでかけで きのみを さがしてみよう。':'ぼうけんに いってみよう。');book.scrollTop=0;return;
        }
        el('p','dexTip',shown.every(k=>!group.known(k))?(tab==='item'?'ひろったり つくったりすると ここに のるよ。':'ぼうけんで あうと ここに えが のるよ。'):
          tab==='foe'?'えを おすと、もらえる ものが わかるよ。':tab==='pal'?'えを おすと、すきな ものが わかるよ。':'ものを おすと、みつけかたや つかいみちが わかるよ。');
        const grid=el('div','dex forestDex dexGrid');grid.dataset.page=tab;
        for(const k of shown){
          const known=group.known(k);
          const tile=el('span',known?'leafPage':'no',null,grid);
          const number=String(all.indexOf(k)+1).padStart(2,'0');
          if(!known){el('i',null,number,tile);el('b',null,'？',tile);el('small',null,'まだ ひみつ',tile);continue;}
          const b=page(tile,'dexEntry',null,()=>{position=book.scrollTop;details(tab,k,overview)});
          b.dataset.dexKey=k;
          art(b,tab,k);el('i',null,number,b);el('strong',null,group.name(k),b);
          if(tab==='item'){
            el('small',null,'もっている　'+(s.bag[k]||0),b);
          }else{
            el('small',null,where(tab,k),b);
            el('small','dexRibbon',tab==='pal'?palLevel(k):badge(k),b);
          }
        }
        book.scrollTop=position;
      }
      function details(type,k,back){
        list.replaceChildren();book.scrollTop=0;
        const group=data[type];
        $('bookTitle').textContent=group.label+'の ずかん';
        const head=el('div','dexTurn');
        page(head,'dexBack','‹ もどる',back);
        page(head,'dexAll','いちらん',overview);
        const card=el('div','dexPage');
        const feature=el('div','dexHero',null,card);feature.dataset.page=type;
        art(feature,type,k);const info=el('div',null,null,feature);
        el('h4',null,group.name(k),info);
        const line=(label,text)=>{const row=el('p','dexFact',null,card);el('b',null,label,row);el('span',null,text,row)};
        const groupBox=label=>{el('h4','dexHeading',label,card);return el('div','dexLinks',null,card)};
        const follow=(box,type2,key,label)=>{
          const b=page(box,'dexLink',label+'　›',()=>{
            const scroll=book.scrollTop;details(type2,key,()=>{details(type,k,back);book.scrollTop=scroll});
          });
          b.dataset.linkKey=key;
        };
        if(type==='foe'){
          const D=mons[k], sw=ad.strong?.[k]||0;
          el('p',null,badge(k)+(sw?'（つよい すがた '+sw+'かい）':''),info);
          line('いる ばしょ',where(type,k));
          if(D.weak&&wins[k])line('じゃくてん',D.weak==='back'?'うしろ':'まえ');
          const box=groupBox('もらえる もの');
          for(const [id,n,chance] of loot(k))follow(box,'item',id,itemName(id)+' ×'+n+(chance!=null&&chance<1?'（ときどき）':''));
          if(!box.childElementCount)el('p',null,'なし',box);
        }else if(type==='pal'){
          el('p',null,palLevel(k),info);
          line('いる ばしょ',where(type,k));line('すきな もの',likes(k));
          if(pals[k].helpTxt)line('おてつだい',pals[k].helpTxt);
          if(Care.ITEMS[pals[k].likes])follow(groupBox('すきな ものの みつけかた'),'item',pals[k].likes,likes(k));
        }else{
          const recipe=Care.RECIPES[k], count=s.dex?.[k]||0;
          el('p',null,'もっている　'+(s.bag[k]||0),info);
          if(count)line(recipe?'つくった':'みつけた',count+'こ');
          if(recipe){
            line('つかいみち',recipe.desc);
            line('ひつような もの',Object.entries(recipe.need).map(([id,n])=>itemName(id)+' ×'+n).join('・'));
          }
          const sources=keys.filter(id=>loot(id).some(([item])=>item===k));
          const harvest=['berry','apple','mushroom','flower','stone'].includes(k);
          if(harvest)line('さがす ところ','おでかけ・ぼうけん');
          if(sources.length){
            const box=groupBox('この こから もらえるよ');
            for(const id of sources.filter(data.foe.known))follow(box,'foe',id,mons[id].name+'（'+where('foe',id)+'）');
            if(!box.childElementCount)el('p','dexTip','まだ あっていないよ。ぼうけんで さがそう！',box);
          }
          // 出会う前のあいてを、そざいの使い道に付いた名前から明かさない。
          const recipes=Object.keys(Care.RECIPES).filter(id=>Care.RECIPES[id].need[k]>0&&Care.ITEMS[id]&&(!isFurnitureRecipe(id)||recipeKnown(id)))
            .filter(id=>data.item.known(id)||!keys.some(q=>!data.foe.known(q)&&itemName(id).includes(mons[q].name)));
          if(recipe||recipes.length){
            const box=groupBox(recipe?'つくりかたを みる':'これで つくれるよ');
            for(const id of (recipe?[k,...recipes]:recipes)){
              page(box,'dexLink',itemName(id)+'　›',()=>{
                if(isFurnitureRecipe(id)){openWorkbench(id);return;}
                openBook('craft');
                const row=[...list.querySelectorAll('.rcp')].find(r=>{
                  const title=r.querySelector('b')?.textContent;return title===itemName(id)||title?.startsWith(itemName(id)+'（');
                });
                if(row){row.classList.add('dexRecipe');book.scrollTop+=row.getBoundingClientRect().top-book.getBoundingClientRect().top-book.querySelector('.bookHead').offsetHeight-8;}
              });
            }
          }
        }
      }
      overview();
    }
  }
  $('craftBtn').addEventListener('click', () => openBook('craft'));
  $('dexBtn').addEventListener('click', () => openBook('dex'));
  if ($('huntBtn')) $('huntBtn').addEventListener('click', () => openBook('hunt'));
  $('bookClose').addEventListener('click', () => { $('book').hidden = true; Sound.pop(); });
  // きょうだいで みせあう(visit.js が つながっている時だけ ボタンが でる)
  $('visitBtn').addEventListener('click', () => {
    if (!window.Visit || !Visit.online) return;
    closePanels(); Visit.send(Visit.card(s, C));
    Visit.list().then(cards => {
      $('book').dataset.kind = 'visit'; $('bookTitle').textContent = 'きょうだいの こ'; $('bookList').innerHTML = '';
      $('bookSub').textContent = cards.length ? 'みんなの ようす' : 'まだ だれも いないよ';
      const box = document.createElement('div'); box.className = 'dex'; $('bookList').appendChild(box);
      cards.forEach(c => { const e = document.createElement('span'); e.textContent = c.name + '（' + c.stageName + '）'; const sm = document.createElement('small'); sm.textContent = 'ずかん ' + (c.dex.monsters + c.dex.otomo + c.dex.items); e.appendChild(sm); box.appendChild(e); });
      $('book').hidden = false;
    });
  });
  // おとも: いっしょにいる子と、なかよし の すすみぐあい。なかまが 2ひき いたら かえられる
  function otomoUi() {
    const box = $('pOtomo'); if (!box || !window.Otomo) return; box.innerHTML = '';
    const od = Otomo.data(s), fr = Otomo.friends(s);
    const head = document.createElement('div'); head.className = 'otHead';
    head.textContent = od.with ? 'おとも: ' + (od.kira[od.with] ? 'キラ' : '') + Otomo.DEFS[od.with].name + '（' + Otomo.DEFS[od.with].helpTxt + '）' : 'おとも: まだ いない（もりの 小さな子に すきな たべものを あげてみよう）';
    if(od.with) {
      const label=document.createElement('small');
      label.textContent=Journal.labels[od.with]+'　♥ '+Journal.love(s,od.with)+'/5　'+(Journal.love(s,od.with)>=5?'なでると おどるよ':'なでると なかよしに');
      head.appendChild(label);
    }else head.textContent+='　キャンプの カラポッケに きのみを ３つ あげよう。';
    box.appendChild(head);
    Object.keys(Otomo.DEFS).forEach(k => {
      const n = od.fr[k] || 0; if (!n) return;
      const e = document.createElement('span'); e.textContent = (od.kira[k] ? 'キラ' : '') + Otomo.DEFS[k].name + (n >= Otomo.NEED ? ' なかま' : ' なかよし ' + n + '/' + Otomo.NEED); box.appendChild(e);
    });
    if (fr.length > 1) {
      const b = document.createElement('button'); b.className = 'otSwap'; b.textContent = 'おともを かえる';
      b.addEventListener('click', () => { const i = fr.indexOf(od.with); od.with = fr[(i + 1) % fr.length]; save(); Sound.pop(); otomoUi(); });
      box.appendChild(b);
    }
  }

  // ---- カメラ ----
  let camYaw = 0, snapCam = true, shakeHome = 0;
  const camPos = new T.Vector3(), camLook = new T.Vector3();
  function applyRoom() { s.room = home.setLook(s.room); }
  function setHomeLook() {
    const wall={home:'#f3e7d6',yard:'#c7e8da',upstairs:'#ede0f4',cellar:'#badcd9'}[zone];
    scene.background = window.Look && Look.outCol ? Look.outCol(T, wall) : new T.Color(wall); scene.fog = null;
    hemi.color.set(ROOM.hs); hemi.groundColor.set(ROOM.hg); hemi.intensity = s.asleep ? ROOM.sleep : ROOM.hi;
    sun.color.set(SUN.color); sun.intensity = SUN.int;
  }
  function camStep(dt) {
    const portrait = camera.aspect < 1, tp = new T.Vector3(), tl = new T.Vector3();
    let rate = 3.5;
    if (mode === 'home') {
      const p = me.root.position;
      // 手前まで歩いても画面に残るように近い所ほど追従する。
      const close = Math.min(1,Math.max(0,(p.z-.6)/2.4));
      const follow = furnEdit ? 0 : (portrait ? .79 + close*.15 : .54 + close*.32);
      tl.set(p.x*follow, portrait||furnEdit?.74:.99-close*.19, -.14 + p.z*follow);
      // ふつうの ながめ + 指で うごかした ぶん
      const off = furnEdit ? new T.Vector3(-tl.x*.4,(portrait ? 5.5:3.75)-tl.y,(portrait ? 8.0:5.8)-tl.z)
          : new T.Vector3(-tl.x*.21,(portrait ? 3.65:2.18)-tl.y,(portrait?6.3:4.55)+close*.28), r = off.length();
      if (userCam.zoom < 1) {   // よるほど ねらいを キャラの からだへ(ゆかに よらない)
        const q = Math.min(1, (1 - userCam.zoom) / .45), sz = Care.SIZE[s.stage];
        tl.lerp(new T.Vector3(p.x, .5 * sz + .05, p.z), q * q * (3 - 2 * q));
      }
      const pitch = Math.max(.12, Math.min(1.2, Math.asin(off.y / r) + userCam.pitch)), yaw = Math.atan2(off.x, off.z) + userCam.yaw, dist = r * userCam.zoom;
      tp.set(tl.x + Math.sin(yaw) * Math.cos(pitch) * dist, tl.y + Math.sin(pitch) * dist, tl.z + Math.cos(yaw) * Math.cos(pitch) * dist);
      if (peek && peek.phase === 'look') {          // ドアップ: レンズの まえに かお。つかまれると ぐっと ちかく
        const sz = Care.SIZE[s.stage], fy = me.root.rotation.y, t = peek.t, fcY = .52 * sz + .04;
        const g = t < 2.7 ? 0 : t < 4.8 ? Math.min(1, (t - 2.7) / .35) : Math.max(0, 1 - (t - 4.8) / .6);
        const peer = t > .9 && t < 2.6 ? .22 * sz * Math.sin((t - .9) * 3.7) : 0;
        const d = (.35 + .62 * sz) * (1.25 - .25 * Math.min(1, t / 1.2)) * (1 - (portrait?.25:.444)*g);
        tl.set(p.x, fcY + .025 * sz * g, p.z); tp.set(p.x + Math.sin(fy) * d + Math.cos(fy) * peer, fcY + .06 * sz, p.z + Math.cos(fy) * d - Math.sin(fy) * peer); rate = g > 0 ? 5 : 2.2;
        camRoll = g > 0 && t < 4.8 ? .039 * Math.sin(t * 7.5) * g : camRoll * Math.pow(.02, dt);
      } else if (autoCam) homeShot(dt, tp, tl, r, portrait), rate = autoCam.rate;
      if(s.asleep&&!furnEdit){const b=home.bedPos,withPal=!!buddy;tl.set(b.x+(withPal?.57:0),.68,b.z+(withPal?.34:0));const d=portrait?(withPal?5.86:4.7):4;tp.set(tl.x+.35,tl.y+d*.53,tl.z+d*.85);}
      tp.x = Math.max(-4.9, tp.x); tp.z = Math.max(-3.9, tp.z); tp.y = Math.max(.3, tp.y);
    } else if (mode==='field'&&secretBase.isOpen()) {
      const [x,z]=secretBase.target, tall=portrait?1:0;
      tl.set(x,.89,z);tp.set(x+.36,2.17+tall*.21,z+4.32+tall*.45);rate=5;
    } else if (fieldSeat) {
      const {seat, yaw} = fieldSeat, angle = yaw + .5;
      tl.set(seat.x, seat.y + .3, seat.z);
      tp.set(seat.x + Math.sin(angle) * 3.8, seat.y + 2.15, seat.z + Math.cos(angle) * 3.8);
    } else {
      const d = (portrait ? 9.5 : 8.2) * userCam.zoom, h = (portrait ? 6.9 : 4.8) * userCam.zoom, p = me.root.position;
      tl.set(p.x, .8, p.z); tp.set(p.x + Math.sin(camYaw) * d, h, p.z + Math.cos(camYaw) * d);
    }
    const k = snapCam ? 1 : Math.min(1, dt * rate); snapCam = false;
    camPos.lerp(tp, k); camLook.lerp(tl, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    if(mode==='field')field.sight(me.root.position,camera.position);
    if (!(peek && peek.phase === 'look')) camRoll *= Math.pow(.02, dt);
    if (Math.abs(camRoll) > 1e-4) camera.rotateZ(camRoll);
    if (shakeHome > 0) { shakeHome -= dt; camera.position.x += (Math.random() - .5) * shakeHome * .08; camera.position.y += (Math.random() - .5) * shakeHome * .08; }
    $('camBtn').hidden = mode === 'adv' || (Math.abs(userCam.yaw) < .05 && Math.abs(userCam.pitch) < .05 && Math.abs(userCam.zoom - 1) < .05);
  }
  // ぼんやり カメラの とりかた: 4しゅるいを かわりばんこに(ときどき パッと きりかえる)
  function homeShot(dt, tp, tl, r, portrait) {
    const A = autoCam; A.t += dt;
    if (A.t > A.dur) {
      A.shot = (A.shot + 1 + Math.floor(Math.random() * 2)) % 4; A.t = 0; A.dur = 7 + Math.random() * 4; A.side = Math.random() < .5 ? -1 : 1;
      A.seed = Math.random() * 6; A.cut = Math.random() < .45; if (A.cut) snapCam = true;
    }
    const p = me.root.position, sz = Care.SIZE[s.stage], h = p.clone().setY(.75 * sz), t = A.t, fy = me.root.rotation.y;
    A.rate = .9;
    if (A.shot === 0) {          // へや ぜんたいを ゆっくり まわる
      tl.set(p.x * .5, .7, p.z * .5 - .4); const yaw = .75 * Math.sin(t * .13 + A.seed), d = r * .9;
      tp.set(tl.x + Math.sin(yaw) * d * .9, tl.y + d * .45, tl.z + Math.cos(yaw) * d * .9);
    } else if (A.shot === 1) {   // ななめまえから ちかく
      tl.copy(h).add(new T.Vector3(0, -.35 * sz, 0)); const yaw = fy + A.side * (.5 + .1 * Math.sin(t * .3)), d = 1.6 + 1.2 * sz;
      tp.set(tl.x + Math.sin(yaw) * d, h.y + .15, tl.z + Math.cos(yaw) * d); A.rate = 1.4;
    } else if (A.shot === 2) {   // ゆかの ちかくから みあげる
      tl.copy(h).add(new T.Vector3(0, -.2 * sz, 0)); const yaw = fy + A.side * .3, d = 2.4 + sz;
      tp.set(p.x + Math.sin(yaw) * d, .35, p.z + Math.cos(yaw) * d); A.rate = 1.2;
    } else {                     // たかい所から そっと
      tl.set(p.x, .3, p.z); const yaw = A.side * (.6 + .05 * t), d = 6.5;
      tp.set(p.x + Math.sin(yaw) * d * .55, d * .85, p.z + Math.cos(yaw) * d * .55);
    }
  }

  // ---- ループ ----
  let last = performance.now(), saveT = 0, zzzT = 0, sleepyT = 0, advErr = 0, advBail = false;
  function frame(nowP) {
    try { frameBody(nowP); } catch (e) { oops('ループ', e); try { renderer.render(scene, camera); } catch (e2) { oops('かく', e2); } }
    requestAnimationFrame(frame);
  }
  function frameBody(nowP) {
    if (kurabeOn) { last = nowP; return; }   // 見くらべの しゃしんを とっている あいだは とめる
    const dt = Math.min(.05, Math.max(0, (nowP - last) / 1000)); last = nowP;
    // A paper map is a pause, not a second live view atop full WebGL.
    // Leave the last complete frame in the background until it closes.
    if(mode==='adv'&&adv.paused&&!$('mapBig').hidden || mode==='field'&&!ramble.hidden)return;
    if(nature.tick(dt,mode==='home'))return;
    if(mode==='home')lookNext-=dt;
    Care.tick(s, dt);
    if (s.woke) { s.woke = false; wakeUp(false); }
    liteAutoStep(dt); liteAdvStep(dt);
    if (mode === 'adv' && !advBail) {
      try { adv.update(dt); if(huntOrigin)updateHuntPractice(); advErr = 0; }
      catch (e) { oops('ぼうけん', e); if (++advErr >= 30) { advBail = true; try { leaveAdv({items: {}, wins: [], firstWins: [], ran: true}); } catch (e2) { oops('かえる', e2); } } }
    }
    else if (busy > 0) { busy -= dt; if (busyKind === 'furn') furnStep(dt); if (busyKind === 'eat') { if (Math.random() < dt * 6) Sound.munch(); if (foodObj) foodObj.scale.setScalar(Math.max(.15, busy / 2.4)); } if (busy <= 0) { busy = 0; const f = onBusyEnd; onBusyEnd = null; busyKind = null; me.setState('idle'); if (f) f(); } }
    else if (!s.asleep) { chaseStep(dt); moveStep(dt); }
    if(mode==='home'){
      restWait-=dt;
      const clk=furnObjs.gemclock?.P;
      if(clk){
        const nt=new Date();
        clk.minute.rotation.z=-nt.getMinutes()*Math.PI/30;
        clk.hour.rotation.z=-(nt.getHours()+nt.getMinutes()/60)*Math.PI/6;
      }
      if(s.asleep&&buddy){bedTime+=dt;if(bedTime>6){bedTime=-99999;befriend(buddy.kind);save();}}
      else bedTime=0;
      ballStep(dt);
    }
    buddyStep(dt, nowP / 1000);
    // ひまな時のしぐさ
    watchStep(dt);
    if (mode !== 'adv' && !fieldSeat && !s.asleep && !goal && busy <= 0 && !ball && !chase && !peek) {
      idleT -= dt;
      if (idleT <= 0) {
        idleT = 4 + Math.random() * 5;
        const f = Care.feel(s);
        if (f === 'hungry') { faceCamera(); me.doAct('no'); say('おなか すいた〜'); }
        else if (f === 'sleepy') { me.doAct('yawn'); Sound.yawn(); say('ねむねむ…', 1.6); }
        else if (mode === 'home' && zone==='home' && !peek&&!furnEdit&&$('panel').hidden&&$('menu').hidden) homePlay();
        else if (f === 'happy' && Math.random() < .5) { faceCamera(); me.doAct('spin'); }
        else faceCamera();
      }
    }
    if (s.asleep) { zzzT -= dt; if (zzzT <= 0) { zzzT = 1.4; const p = screenOf(headPos()); const e = document.createElement('div'); e.className = 'zzz'; e.textContent = 'z'; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; fx.appendChild(e); setTimeout(() => e.remove(), 2200); } }
    const darkWindow=mode==='home'&&zone==='home'&&home.animate(nowP/1000,s.asleep,adv.lite());
    home.lamp.intensity += ((darkWindow ? .9 : .15) - home.lamp.intensity) * Math.min(1, dt * 2);
    if (mode !== 'adv') hemi.intensity += ((mode === 'home' ? (s.asleep ? ROOM.sleep : darkWindow ? ROOM.hi*.71 : ROOM.hi) : (DAY.hi || .62)) - hemi.intensity) * Math.min(1, dt * 2);
    // 育つ時にふくらむ
    const size = Care.SIZE[s.stage];
    if (growFrom != null) { growT += dt; const q = Math.min(1, growT / 1.2); me.root.scale.setScalar(growFrom + (size - growFrom) * (q + Math.sin(q * Math.PI * 3) * .12 * (1 - q))); if (q >= 1) growFrom = null; }
    else me.root.scale.setScalar(huntOrigin?size*1.39:size);
    // バブル
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.m.position.y += b.v * dt; b.life -= dt; if (b.life <= 0) { scene.remove(b.m); bubbles.splice(i, 1); } }
    // 外の世界
    if (mode === 'field') Field.update(field, dt, {now: Date.now(), avail, me: me.root.position, chasing: chase, chestReady: Care.chestReady(s, Date.now())});
    // かざりのゆらゆら
    if (mode === 'home') decorObjs.forEach((o, i) => { if (o.userData.spin) o.userData.spin.rotation.y += dt; if (o.userData.bob) o.userData.bob.position.y = .16 + .04 * Math.sin(nowP / 400 + i); });
    me.update(dt);
    sleepScene.show({sleeping:mode==='home'&&s.asleep,zone:mode==='home'?zone:null,me,buddy,t:nowP/1000,style:s.room?.bed,furnObjs});
    shadow.visible = me.root.visible;
    shadow.position.x = me.root.position.x; shadow.position.z = me.root.position.z; shadow.position.y = me.root.position.y + .012;
    shadow.scale.setScalar(me.root.scale.x * (s.asleep ? 1.25 : 1));
    if(mode==='field')outsideLife(dt);
    if(mode==='field')fieldExtras(dt,nowP/1000,me.root.position,journal.record);
    if(mode === 'field' && field.book)field.book.update(dt,me.root.position,adv.lite());
    lifeStep(dt);
    if(catchArt){
      if(mode!=='field'||nowP>showUntil){catchArt.remove();catchArt=null}
      else{
        const at=screenOf(headPos());
        catchArt.style.left=Math.max(50,Math.min(stage.clientWidth-50,at.x+67))+'px';
        catchArt.style.top=Math.max(52,Math.min(stage.clientHeight-45,at.y+21))+'px'
      }
    }
    if (mode !== 'adv') {camStep(dt);stamps.update(dt,adv.lite());}
    else if (shakeT > 0) { shakeT -= dt; camera.position.x += (Math.random() - .5) * shakeT * .6; camera.position.y += (Math.random() - .5) * shakeT * .6; }
    // かげ: かるい時は なし。あとから 来た もの(モデル・てき)にも ときどき かげの 設定を つける
    if (shadowsOn === !!adv.lite()) setShadows(!adv.lite());
    if (shadowsOn && (shadeT -= dt) <= 0) { shadeT = 1.5; Look.shade(scene); }
    sunFollow(me.root.position);
    if (dome) { dome.visible = mode !== 'home'; dome.position.copy(camera.position); }
    shadowMat.opacity = shadowsOn ? .32 : .53;
    camera.updateMatrixWorld();if(mode==='field'&&plantedOutingTree)Field.faceStoryTree?.(plantedOutingTree,camera);paintPlaySpots();placeWorkbenchPin();
    renderer.render(scene, camera);
    if(houseUI && (nowP-(houseUI._tick||0)>130)){houseUI._tick=nowP;houseUI.refresh(houseState());}
    if (furnEdit) furnPaint();
    journal.capture(dt);
    speechStep(dt);
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0; }
    if (s.wish && !s.wish.told) wishCheck();
    saveT += dt; if (saveT > 5) { saveT = 0; save(); if (!$('panel').hidden) refresh(); else { $('faceBtn').classList.toggle('hungry', s.full < .25); } }
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  window.addEventListener('pagehide', save);

  houseUI=window.HouseExpansionUI.mount({onMove:changeZone,onUnlock:doBuild,items:itemName});
  const startZone=s.asleep&&expanded().sleep==='upstairs'&&expanded().open.upstairs?'upstairs':'home';
  showHouse(startZone);setHomeLook();applyRoom(); placeDecor(); placeFurn(); nature.cases(); refresh();
  window.__house=()=>({zone,open:{...expanded().open},rooms:layoutSnapshot().houseExpansion.rooms,state:houseState(),portals:housePortals,rooms3D:roomAdds,extraSleep:sleepScene.group,fits:furnFits,
    point(pos){const q=screenOf(pos);const b=stage.getBoundingClientRect();return {x:q.x+b.left,y:q.y+b.top};}});
  houseUI.refresh(houseState());
  if (s.asleep) { me.root.position.set(home.bedPos.x, home.bedPos.y, home.bedPos.z); me.setState('sleep'); }
  me.ready.then(() => {
    $('load').hidden = true;
    if (isNew) { banner('はじめまして！\n' + C.name + 'だよ', 4); setTimeout(() => { if(mode==='home')hint('なでたり、ごはんを あげたりしてね'); }, 1500); me.doAct('happy'); }
    else if (s.asleep) say('すやすや…');
    else if (away > 3600) { say('おかえり！'); me.doAct('happy'); }
    if (gotFav) setTimeout(() => mode==='home' && banner('きょうの ' + foodName + ' が とどいたよ', 3.5), isNew ? 4200 : 1200);
    if (gotFav || isNew) { const D = Care.wishDef(s); if (D) setTimeout(() => mode==='home' && banner('きょうの おねがい: ' + D.text, 4), isNew ? 8400 : 5000); }
    save();
    requestAnimationFrame((t) => { last = t; frame(t); });
  });
}
