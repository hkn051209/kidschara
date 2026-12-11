/* 画面と操作のまとめ役: おうち/おでかけの切りかえ、タップ・なでる、ごはん・あそぶ・ねる、保存。 */
{
  const T = THREE, C = window.CHARA, $ = (id) => document.getElementById(id);
  try { document.title = C.name + 'といっしょ' + (C.trial ? '（ためし版）' : ''); } catch (e) {}
  const store = window.Store;   // 保存は store.js だけを通す
  Care.pace = (store.getItem('kidschara.' + C.id + '.pace') || C.pace || 'fast');
  Sound.v = C.voice || 1;
  const now0 = Date.now();
  let {s, isNew, away, newDay} = Care.load(store, C.id, now0);
  s.field = s.field || {};
  const gotFav = !!newDay;
  const save = () => Care.save(store, C.id, s, Date.now());

  // ---- 色と文字 ----
  const acc = new T.Color(C.color || '#7fcfb4');
  document.documentElement.style.setProperty('--acc', '#' + acc.getHexString());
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
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, .1, 120);
  const hemi = new T.HemisphereLight(0xfff6ea, 0xb9a27f, .62); scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, .62); sun.position.set(3, 8, 5); scene.add(sun);
  const home = Home.build(T, C), field = Field.build(T, C);
  scene.add(home.group, field.group); field.group.visible = false;
  const me = Critter.make(T, C); scene.add(me.root);
  const shadowMat = new T.MeshBasicMaterial({color: 0x3a2a1c, transparent: true, opacity: .18, depthWrite: false});
  const shadow = new T.Mesh(new T.CircleGeometry(.48, 24), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012; scene.add(shadow);
  const tmp = new T.Vector3(), ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  // おとも(なかまに なった子が 1ぴき そばにいる)
  let buddy = null;
  // つくりなおしが いるか(ちがう子・キラに なった・モデルが とどいた)
  function buddyStale(kind) {
    if ((buddy ? buddy.kind : null) !== kind) return true;
    if (!buddy) return false;
    const D = Otomo.DEFS[kind], kira = !!Otomo.data(s).kira[kind];
    return !!buddy.kira !== kira || !!(buddy.placeholder && D && D.mon && Otomo.protos[D.mon]);
  }
  function buddyFor(kind) {
    if (!window.Otomo) return null;
    if (!buddyStale(kind)) return buddy;
    const old = buddy && buddy.root.position.clone();
    if (buddy) { scene.remove(buddy.root); buddy = null; }
    if (!kind) return null;
    buddy = Otomo.make(T, kind, !!Otomo.data(s).kira[kind]); buddy.root.scale.setScalar(Otomo.DEFS[kind].h ? 1 : .8);
    if (window.Look) { Look.toonify(T, buddy.root); if (!(typeof adv !== 'undefined' && adv.lite())) Look.outline(T, buddy.root, {thick: .02}); }
    if (old) buddy.root.position.copy(old); else buddy.root.position.copy(me.root.position).add(new T.Vector3(.9, 0, .3));
    scene.add(buddy.root);
    return buddy;
  }
  function buddyStep(dt, t) {
    if (!window.Otomo) return;
    const want = Otomo.data(s).with || null;
    if (buddyStale(want)) buddyFor(want);
    if (!buddy || mode === 'adv') return;
    if (furnUse && furnUse.holdsBuddy) { buddy.update(dt, t, false); return; }
    const r = buddy.root, p = me.root.position;
    if (buddyNapT > 0) buddyNapT -= dt;
    const bed = mode === 'home' && furnObjs.otomobed && !furnEdit ? furnObjs.otomobed : null, nap = bed && (s.asleep || buddyNapT > 0);
    if (nap) {
      const n = Furn.nest(T, bed), dn = Math.hypot(n.x - r.position.x, n.z - r.position.z);
      if (dn < .35) { r.position.copy(n); buddy.update(dt, t, false); buddy._nap = true; (buddy.eyes || []).forEach(e => { if (e.userData.sy == null) e.userData.sy = e.scale.y; e.scale.y = e.userData.sy * .12; }); if (Math.random() < dt * .4) { const q = screenOf(r.position.clone().setY(.9)), z = document.createElement('div'); z.className = 'zzz'; z.textContent = 'z'; z.style.left = q.x + 'px'; z.style.top = q.y + 'px'; fx.appendChild(z); setTimeout(() => z.remove(), 2200); } return; }
    }
    if (buddy._nap && !nap) { buddy._nap = false; (buddy.eyes || []).forEach(e => { if (e.userData.sy != null) e.scale.y = e.userData.sy; }); }
    const goalP = nap ? Furn.nest(T, bed).setY(0) : s.asleep && mode === 'home' ? tmp.set(home.bedPos.x + 1.1, 0, home.bedPos.z + .6) : tmp.set(p.x + .95, 0, p.z + .35);
    const dv = goalP.clone().sub(r.position).setY(0), dd = dv.length(), moving = dd > .3;
    if (dd > 6) r.position.copy(goalP);
    else if (moving) { r.position.addScaledVector(dv.normalize(), Math.min(dd, (1.8 + dd * 1.6) * dt)); const fy = Math.atan2(dv.x, dv.z); let d = fy - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, dt * 8); }
    else { const fy = Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z); let d = fy - r.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.rotation.y += d * Math.min(1, dt * 3); }
    r.position.y = 0;
    buddy.update(dt, t, moving);
  }
  function buddyTap(x, y) {
    if (!buddy || mode === 'adv') return false;
    ray.setFromCamera(ndc(x, y), camera);
    if (!ray.intersectObjects(buddy.hit, false).length) return false;
    if (buddyNapT > 0) buddyNapT = 0;
    buddy.hop(); Sound.happy();
    const at = buddy.root.position.clone().setY(1);
    burst(HEART, 'heart', screenOf(at), 3, 1200);
    plus(Otomo.DEFS[buddy.kind].name + ' うれしそう', at);
    return true;
  }

  let mode = 'home';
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
  let bubbleEl = null, bubbleT = 0;
  function say(text, dur = 2.2) {
    if (!bubbleEl) { bubbleEl = document.createElement('div'); bubbleEl.className = 'bubble'; fx.appendChild(bubbleEl); }
    bubbleEl.textContent = text; bubbleEl.style.opacity = 1; bubbleT = dur;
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
  function banner(text, dur = 3) { const b = $('banner'); b.textContent = text; b.style.opacity = 1; bannerT = dur; }
  let hintShown = false;
  let hintT = 0;
  function hint(text, o) { const h = $('hint'); h.textContent = text; h.classList.toggle('band', !!(o && o.band)); h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, (o && o.sec || 5) * 1000); }

  // ---- うごき ----
  let goal = null, fieldSeat = null;      // {pos, run, near, then}
  let busy = 0, busyKind = null, onBusyEnd = null;
  let idleT = 3, chase = null, chaseT = 0, ball = null, bubbles = [], foodObj = null;
  function walkTo(pos, opt = {}) { goal = {pos: pos.clone(), run: !!opt.run, near: opt.near || .05, then: opt.then || null, follow: opt.follow || null, best: 1e9, stuck: 0}; }
  function stopAll() {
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
  function nudge() {        // なにか さわった
    quietT = 0; autoCam = null;
    if (peek) endPeek(true);
    if (busyKind === 'doze') { stopAll(); me.doAct('surprise'); say('はっ！', 1.2); }
  }
  function startPeek() {
    const B = home.bounds, x = Math.max(B.minX + .6, Math.min(B.maxX - .6, camera.position.x * .5));
    peek = {phase: 'walk', t: 0}; autoCam = null; me.setFace('open');
    say('…？', 1.2);
    walkTo(new T.Vector3(x, 0, B.maxZ - .15), {then: () => { if (peek) { peek.phase = 'look'; peek.t = 0; } }});
  }
  function knock() {
    me.doAct('poke'); Sound.pop(); setTimeout(() => Sound.pop(), 170);
    const k = document.createElement('div'); k.className = 'knock'; fx.appendChild(k); setTimeout(() => k.remove(), 900);
    shakeHome = .25;
  }
  // 画面の こちら側を カメラに 見たてる: ちかよって のぞきこむ → レンズを りょう手で つかんで ゆらす → はなして にこっ
  let paws = null;
  function pawsEl() {
    if (paws) return paws;
    const hand = C.hand || C.color || '#f6e2cf', dark = '#' + new T.Color(hand).multiplyScalar(.72).getHexString();
    const mit = '<svg viewBox="0 0 100 110" aria-hidden="true"><ellipse cx="54" cy="62" rx="36" ry="40" fill="' + hand + '" stroke="' + dark + '" stroke-width="3"/><ellipse cx="18" cy="52" rx="12" ry="19" transform="rotate(-28 18 52)" fill="' + hand + '" stroke="' + dark + '" stroke-width="3"/><ellipse cx="56" cy="70" rx="19" ry="17" fill="#fff" opacity=".28"/><ellipse cx="40" cy="34" rx="7" ry="6" fill="#fff" opacity=".35"/><ellipse cx="56" cy="30" rx="7" ry="6" fill="#fff" opacity=".35"/><ellipse cx="72" cy="36" rx="7" ry="6" fill="#fff" opacity=".35"/></svg>';
    paws = document.createElement('div'); paws.className = 'paws'; paws.innerHTML = '<div class="paw l">' + mit + '</div><div class="paw r">' + mit + '</div>';
    fx.appendChild(paws); return paws;
  }
  function pawsOn(v) { const e = pawsEl(); e.classList.toggle('on', !!v); }
  let camRoll = 0;
  function peekStep(dt) {
    peek.t += dt; const t = peek.t;
    if (peek.phase === 'walk') { if (t > 9 || (!goal && !busy)) { peek.phase = 'look'; peek.t = 0; } return; }
    if (peek.phase !== 'look') return;
    faceCamera();
    const at = (a) => t >= a && t - dt < a;
    if (at(.05)) { me.doAct('surprise'); me.setFace('open', 'o1'); }
    if (at(.9)) { me.setFace('open'); say(['ねえねえ', 'だれか いるの？', 'のぞいちゃお', 'みえてる？'][Math.floor(Math.random() * 4)], 1.6); }
    if (at(2.7)) { me.doAct('poke'); pawsOn(true); Sound.pop(); setTimeout(() => Sound.pop(), 140); shakeHome = .35; me.setFace('happy'); say('つかまえた！', 1.5); }
    if (at(3.4)) { me.setFace('closed'); }
    if (at(3.7)) { me.setFace('happy', 'o1'); shakeHome = .25; }
    if (at(4.8)) { pawsOn(false); me.setFace('happy'); say('えへへ', 1.4); }
    if (at(6)) me.setFace('closed');
    if (at(6.25)) me.setFace('open');
    // からだを かしげて のぞく(ひだり→みぎ)
    const lean = t < .9 ? 0 : t < 2.6 ? .16 * Math.sin((t - .9) * 3.7) : t < 4.8 ? .05 * Math.sin(t * 9) : .1 * Math.sin((t - 4.8) * 2) * Math.max(0, 1 - (t - 4.8) / 1.5);
    me.root.rotation.z = lean;
    if (t > 7.2) { me.root.rotation.z = 0; peek = null; peekCool = WAIT.peek * 1.5; quietT = WAIT.cam; me.setFace(baseFace()); walkTo(new T.Vector3((Math.random() - .5) * 2, 0, .3)); }
  }
  function endPeek(found) {
    const was = peek && peek.phase === 'look'; peek = null; me.setFace(baseFace()); peekCool = WAIT.peek; me.root.rotation.z = 0; if (paws) pawsOn(false);
    if (found && was) { foundAt = performance.now(); goal = null; me.setState('idle'); faceCamera(); me.doAct('happy'); Sound.happy(); say('みつけた！', 1.4); hearts(2); }
  }
  // ひまな時の あそび(おうち)
  function homePlay() {
    const fk = Object.keys(furnObjs);
    if (fk.length && Math.random() < .4) {     // かぐ・あそびどうぐで あそぶ
      if (furnObjs.otomobed && buddy && buddyNapT <= 0 && Math.random() < .2) { buddyNapT = 10 + Math.random() * 6; return; }
      const w = fk.filter(k => k !== 'otomobed').map(k => [k, k === 'toilet' ? .25 : k === 'bath' ? (s.mood < .6 ? 1 : .5) : (k === 'stool' || k === 'bench') && s.sleepy > .45 ? 1.6 : 1]);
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
    if (mode === 'home' && furnSteer(p, d, dist)) goal.stuck = Math.max(0, goal.stuck - dt);
    turnSmooth(Math.atan2(d.x, d.z), dt);
    p.x += d.x * step; p.z += d.z * step;
    if (mode === 'field') { Field.push(p, field.colliders, .35 * size); Care.walkCost(s, step); }
    else { furnPush(p); const b = home.bounds; p.x = Math.max(b.minX, Math.min(b.maxX, p.x)); p.z = Math.max(b.minZ, Math.min(b.maxZ, p.z)); }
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
    stopAll(); Sound.pop();
    walkTo(new T.Vector3(home.bedPos.x, 0, home.bedPos.z + .9), {then: () => {
      me.root.position.set(home.bedPos.x, home.bedPos.y, home.bedPos.z);
      me.root.rotation.y = 0;
      Care.sleep(s); me.setState('sleep'); Sound.yawn(); save(); refresh();
    }});
  }
  function wakeUp(byTap) {
    Care.wake(s); me.root.position.set(home.bedPos.x, 0, home.bedPos.z + 1);
    me.setState('idle'); faceCamera(); me.doAct(byTap ? 'surprise' : 'yawn');
    say(byTap ? 'ふぁ… おはよう' : 'よくねた！'); Sound.happy(); save(); refresh();
  }

  // ---- おでかけ ----
  let trip = {};
  function fadeTo(fn) {
    const f = $('fade'); f.style.opacity = 1; Sound.whoosh();
    setTimeout(() => { fn(); f.style.opacity = 0; }, 380);
  }
  function goOut() {
    closeTray();
    if (s.asleep) { say('すやすや…'); return; }
    if (s.full < .15) { faceCamera(); me.doAct('no'); say('おなか すいて うごけない…'); return; }
    stopAll();
    walkTo(home.doorPos, {then: () => fadeTo(() => {
      mode = 'field'; trip = {}; cleanupPlay(); field.showScenery(); field.chest.open = false;
      home.group.visible = false; field.group.visible = true;
      scene.background = new T.Color('#bfe6ff'); scene.fog = new T.Fog(0xbfe6ff, 22, 46);
      me.root.position.copy(field.start); me.root.rotation.y = Math.PI;
      camYaw = Math.PI; snapCam = true;   // まえから うつす(いえの やねに かくれない)
      $('homeNav').hidden = true; $('outNav').hidden = false; updateFound();
      say('いってきまーす！'); me.doAct('happy');
      if (!s._fieldHint) { hint('さわったところへ あるくよ。ひかるもの・木・しげみ・ふわっこを さがしてね'); s._fieldHint = 1; }
    })});
  }
  let pendGain = [];   // ゆさゆさ の あと まだ 手に 入っていない もの(すぐ かえっても なくさない)
  function goHome() {
    pendGain.splice(0).forEach(pg => { clearTimeout(pg.h); pg.fn(); });
    stopAll();
    fadeTo(() => {
      mode = 'home'; chase = null;
      field.group.visible = false; home.group.visible = true;
      setHomeLook();
      me.root.position.set(home.doorPos.x, 0, home.doorPos.z + .4); me.root.rotation.y = 0; snapCam = true;
      $('homeNav').hidden = false; $('outNav').hidden = true; $('tripTitle').textContent = 'おかえり！ きょう みつけたもの';
      const g = Care.backHome(s, Date.now());
      placeDecor(); save(); refresh();
      const keys = Object.keys(trip);
      if (keys.length) {
        $('tripGot').innerHTML = '';
        keys.forEach(k => { const e = document.createElement('span'); e.textContent = itemName(k) + ' ×' + trip[k]; $('tripGot').appendChild(e); });
        $('trip').hidden = false;
      } else say('ただいま！');
      grew(g);
    });
  }
  const itemName = (k) => k === 'fav' ? foodName : (Care.ITEMS[k] ? Care.ITEMS[k].name : k);
  function respawnMs(k) { return (Care.pace === 'fast' ? 60 : 30 * 60) * 1000 * (k === 'fluff' ? 1.5 : 1); }
  const avail = (id) => (s.field[id] || 0) <= Date.now();
  function gain(item, n = 1, at) {
    for (let i = 0; i < n; i++) Care.take(s, item);
    trip[item] = (trip[item] || 0) + n;
    plus(itemName(item) + ' +' + n, at); Sound.pick(); updateFound(); save();
  }
  function updateFound() {
    const k = Object.keys(trip);
    $('foundTxt').textContent = k.length ? k.map(x => itemName(x) + ' ×' + trip[x]).join('　') : 'まだ ないよ';
  }
  function tapField(hit, point) {
    if (fieldSeat && hit === fieldSeat) return;
    stopAll();
    if (hit && hit.kind === 'bench') {
      walkTo(hit.pos, {near: .14, run: me.root.position.distanceTo(hit.pos) > 6, then: () => {
        if (me.root.position.distanceTo(hit.pos) > .35) { say('もうすこし ちかづこう'); return; }
        fieldSeat = hit;
        me.root.position.copy(hit.seat);
        me.root.rotation.y = hit.yaw;
        me.setState('sit');
        say('ベンチで ひとやすみ');
        Sound.happy();
      }});
      return;
    }
    if (hit && hit.kind === 'house') { walkTo(hit.pos, {near: .4, then: goHome}); return; }
    if (hit && hit.kind === 'critter') { chase = hit; chaseT = 0; me.doAct('surprise'); say('まてまて〜', 1.5); return; }
    if (hit && hit.kind === 'chest') {
      walkTo(hit.pos, {near: .2, then: () => {
        face(hit.obj.position);
        if (!Care.chestReady(s, Date.now())) { say('あしたまた あくよ'); hit.open = false; return; }
        hit.open = true; Care.openChest(s, Date.now()); Sound.catch_(); sparks(10, hit.obj.position.clone().setY(1));
        trip.fav = (trip.fav || 0) + 1; plus(foodName + ' +1');
        const bonus = ['flower', 'stone'][Math.floor(Math.random() * 2)];
        setTimeout(() => gain(bonus, 1), 700);
        me.doAct('happy'); say('たからものだ！'); save();
      }});
      return;
    }
    if (hit && hit.kind === 'spot') {
      const sp = hit, stand = sp.pos.clone().add(tmp.copy(me.root.position).sub(sp.pos).setY(0).normalize().multiplyScalar(sp.r + .45));
      walkTo(stand, {then: () => {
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
    if (point) walkTo(point, {run: point.distanceTo(me.root.position) > 6});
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
    s.decor.forEach((k, i) => {
      const o = Home.decorMesh(T, k, i + 1), p = home.slots[i]; if (!p) return;
      o.position.copy(p); home.decorGrp.add(o); decorObjs.push(o);
    });
  }

  // ---- かぐ・あそびどうぐ(furniture.js)。s.furn = {id: [x, z, ry]} が へやに おいてある もの ----
  const furnGrp = new T.Group(); home.group.add(furnGrp);
  const furnObjs = {};                 // id -> {id, root, P, r}
  let furnUse = null, furnEdit = null, buddyNapT = 0;
  const furnLog = [];
  const FURN_BLOCK = [[home.bedPos.x, home.bedPos.z, 1.35], [home.bowlPos.x, home.bowlPos.z, .65], [home.doorPos.x, home.doorPos.z + .3, 1.15], [-4.6, -.3, 1.0], [-4.6, 1.2, .8], [4.1, -2.0, .8], [4.0, -.2, .8]];
  const furnOwned = (id) => s.bag[id] > 0;
  function furnFits(id, x, z, ry) {
    const r = Furn.DEFS[id].r, B = home.bounds;
    if (ry == null) ry = s.furn[id] ? s.furn[id][2] || 0 : 0;
    // つかう ときに たつ ところも へやの なかで、ほかの ものに かさならない
    const [ax, az] = Furn.approachXZ(id, x, z, ry);
    if (ax < B.minX + .1 || ax > B.maxX - .1 || az < B.minZ + .1 || az > B.maxZ - .1) return false;
    for (const b of FURN_BLOCK) if (Math.hypot(ax - b[0], az - b[1]) < b[2] * .8) return false;
    for (const k in s.furn) { if (k === id || !furnObjs[k]) continue; const q = s.furn[k]; if (Math.hypot(ax - q[0], az - q[1]) < Furn.DEFS[k].r + .35) return false; }
    if (x - r < B.minX - .35 || x + r > B.maxX + .35 || z - r < B.minZ - .35 || z + r > B.maxZ + .2) return false;
    for (const b of FURN_BLOCK) if (Math.hypot(x - b[0], z - b[1]) < r + b[2]) return false;
    for (const k in s.furn) { if (k === id || !furnObjs[k]) continue; const q = s.furn[k]; if (Math.hypot(x - q[0], z - q[1]) < r + Furn.DEFS[k].r + .85) return false; }   // あいだを あるいて とおれる ぐらい
    return true;
  }
  function furnSpot(id) {
    const c = [];
    for (let x = -3.8; x <= 3.6; x += .4) for (let z = -2.9; z <= 2.6; z += .4) c.push([x, z, Math.abs(z + 1.2) + .35 * Math.abs(Math.abs(x) - 2.3)]);
    c.sort((a, b) => a[2] - b[2]);
    const f = c.find(([x, z]) => furnFits(id, x, z, 0));
    return f ? [+f[0].toFixed(2), +f[1].toFixed(2), 0] : null;
  }
  function placeFurn() {
    s.furn = s.furn || {};
    Object.keys(furnObjs).forEach(k => { furnGrp.remove(furnObjs[k].root); delete furnObjs[k]; });
    Object.keys(s.furn).forEach(id => {
      if (!Furn.DEFS[id] || !furnOwned(id)) { delete s.furn[id]; return; }
      const q = s.furn[id], F = Furn.build(T, id, C.color);
      F.root.position.set(q[0], 0, q[1]); F.root.rotation.y = q[2] || 0;
      F.root.updateMatrixWorld(true); furnGrp.add(F.root); furnObjs[id] = F;
    });
    if (furnEdit) furnRing();
  }
  function furnPut(id) {        // つくった/だした: あいている ところへ
    const sp = furnSpot(id);
    if (!sp) { banner('へやが いっぱい。もようがえで どれかを しまってね', 3.5); return false; }
    s.furn[id] = sp; placeFurn(); save();
    if (mode === 'home') sparks(8, new T.Vector3(sp[0], .6, sp[1]));
    return true;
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
  // つかう: ちかくまで あるいてから
  function useFurn(id, self) {
    const F = furnObjs[id]; if (!F || mode !== 'home' || furnEdit) return;
    if (s.asleep) { say('すやすや…'); return; }
    if (id === 'otomobed') { if (buddy) { buddyNapT = 9; say(Otomo.DEFS[buddy.kind].name + '、おひるね？', 1.6); } else say('おともが いたら ねてくれるよ', 1.8); return; }
    if (peek) endPeek(false);
    stopAll(); if (!self) Sound.pop();
    walkTo(Furn.approach(T, F), {near: .12, then: () => {
      if (!furnObjs[id] || s.asleep || mode !== 'home') return;
      const bud = (id === 'seesaw' || id === 'bench') && buddy ? buddy : null;
      const u = Furn.start(T, F, {me, buddy: bud, h: 1.25 * Care.SIZE[s.stage], fx: furnFx});
      u.p0 = me.root.position.clone(); furnUse = u; goal = null; furnLog.push(id);
      doFor(u.dur, 'furn', null, () => furnEnd(true));
    }});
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
  function furnSteer(p, d, goalDist) {
    const rr = .22 + .18 * Care.SIZE[s.stage];
    for (const k in furnObjs) {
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
  function furnPush(p) {
    const rr = .22 + .18 * Care.SIZE[s.stage];
    for (const k in furnObjs) {
      const F = furnObjs[k], fp = F.root.position, dx = p.x - fp.x, dz = p.z - fp.z, d = Math.hypot(dx, dz), m = F.r + rr;
      if (d < m) { if (d < 1e-4) { p.x += m; continue; } p.x = fp.x + dx / d * m; p.z = fp.z + dz / d * m; }
    }
  }
  // もようがえ: ゆびで うごかす
  let furnRingM = null;
  function furnRing() {
    if (furnRingM) { furnGrp.remove(furnRingM); furnRingM.geometry.dispose(); furnRingM = null; }
    const id = furnEdit && furnEdit.sel; if (!id || !furnObjs[id]) return;
    const r = Furn.DEFS[id].r;
    furnRingM = new T.Mesh(new T.RingGeometry(r, r + .09, 48), new T.MeshBasicMaterial({color: '#5fd18a', transparent: true, opacity: .85, depthWrite: false}));
    furnRingM.rotation.x = -Math.PI / 2; furnRingM.position.copy(furnObjs[id].root.position).setY(.02); furnGrp.add(furnRingM);
  }
  function furnEditOn(sel) {
    if (mode !== 'home') return;
    closePanels(); closeTray(); stopAll(); if (s.asleep) wakeUp(true);
    furnEdit = {sel: sel && furnObjs[sel] ? sel : null, drag: null};
    $('furnBar').hidden = false; $('homeNav').hidden = true; furnBarText(); furnRing(); Sound.pop();
  }
  function furnEditOff() {
    if (!furnEdit) return; furnEdit = null; furnRing();
    $('furnBar').hidden = true; $('homeNav').hidden = false; save(); Sound.happy(); faceCamera(); me.doAct('happy'); say('いい へやに なった！', 1.6);
  }
  function furnBarText() {
    const id = furnEdit && furnEdit.sel;
    $('furnTxt').textContent = id ? itemName(id) + ': ゆびで うごかしてね' : Object.keys(furnObjs).length ? 'うごかしたい ものを さわってね' : 'おいてある かぐが ないよ';
    $('furnRot').disabled = !id; $('furnAway').disabled = !id;
  }
  function furnGrab(x, y) {     // pointerdown
    const id = furnHitId(x, y); if (!id) return false;
    const p = groundAt(x, y), fp = furnObjs[id].root.position;
    furnEdit.sel = id; furnEdit.drag = {id, off: p ? fp.clone().sub(p).setY(0) : new T.Vector3(), from: s.furn[id].slice(), ok: true};
    furnRing(); furnBarText(); Sound.pop(); return true;
  }
  function furnDrag(x, y) {
    const d = furnEdit && furnEdit.drag; if (!d) return;
    const p = groundAt(x, y); if (!p) return;
    const F = furnObjs[d.id]; p.add(d.off);
    F.root.position.set(p.x, 0, p.z); s.furn[d.id][0] = +p.x.toFixed(2); s.furn[d.id][1] = +p.z.toFixed(2);
    d.ok = furnFits(d.id, p.x, p.z, s.furn[d.id][2] || 0);
    if (furnRingM) { furnRingM.position.set(p.x, .02, p.z); furnRingM.material.color.set(d.ok ? '#5fd18a' : '#ff6b6b'); }
  }
  function furnDrop() {
    const d = furnEdit && furnEdit.drag; if (!d) return; furnEdit.drag = null;
    if (!d.ok) { s.furn[d.id] = d.from; const F = furnObjs[d.id]; F.root.position.set(d.from[0], 0, d.from[1]); say('そこは おけないよ', 1.4); Sound.no(); }
    furnObjs[d.id].root.updateMatrixWorld(true); furnRing();
  }
  $('furnRot').addEventListener('click', () => {
    const id = furnEdit && furnEdit.sel; if (!id || !furnObjs[id]) return;
    const q = s.furn[id]; let ry = q[2] || 0, ok = false;
    for (let i = 0; i < 8 && !ok; i++) { ry = +((ry + Math.PI / 4) % (Math.PI * 2)).toFixed(3); ok = furnFits(id, q[0], q[1], ry); }
    if (!ok) { say('ここだと まわせないよ', 1.4); Sound.no(); return; }
    q[2] = ry; furnObjs[id].root.rotation.y = ry; furnObjs[id].root.updateMatrixWorld(true); Sound.pop();
  });
  $('furnAway').addEventListener('click', () => {
    const id = furnEdit && furnEdit.sel; if (!id) return;
    delete s.furn[id]; furnEdit.sel = null; placeFurn(); furnBarText(); Sound.pop(); save();
  });
  $('furnDone').addEventListener('click', furnEditOff);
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
    if (touches.size === 2) { pinch = {d: tDist(), zoom: userCam.zoom}; ptr.down = false; return; }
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
  canvas.addEventListener('pointercancel', (e) => { lift(e); if (ptr.kind === 'furn') furnDrop(); ptr.down = false; });
  canvas.addEventListener('wheel', (e) => { if (mode === 'adv') return; e.preventDefault && e.preventDefault(); userCam.zoom *= Math.exp((e.deltaY || 0) * .0012); clampCam(); }, {passive: false});
  // ためし版: またずに ためせる
  $('watchCamBtn').addEventListener('click', () => { closePanels(); quietT = WAIT.cam + .1; });
  $('watchPeekBtn').addEventListener('click', () => { closePanels(); quietT = WAIT.peek + .1; peekCool = 0; });
  $('camBtn').addEventListener('click', () => { userCam.yaw = 0; userCam.pitch = 0; userCam.zoom = 1; Sound.pop(); });
  // ---- しゃしん: いまの 3Dの がめんを とる(ボタンや 文字は うつらない)。アルバムに 8まい まで のこる ----
  const PHOTO_KEY = 'kidschara.' + C.id + '.photos', PHOTO_MAX = 8;
  let photoNow = null, photoIdx = -1, shotBusy = false;
  function photoList() { try { const a = JSON.parse(store.getItem(PHOTO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function photoKeep(list) {   // はいらない時は ふるい ほうから へらす
    list = list.slice(0, PHOTO_MAX);
    while (list.length) { const v = JSON.stringify(list); store.setItem(PHOTO_KEY, v); if (store.getItem(PHOTO_KEY) === v) return list; list.pop(); }
    store.removeItem(PHOTO_KEY); return list;
  }
  function snapNow() {
    renderer.render(scene, camera);
    const src = renderer.domElement, w = src.width || 1, h = src.height || 1;
    const mk = (k, q, stamp) => {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      const ctx = cv.getContext && cv.getContext('2d'); if (!ctx || !cv.toDataURL) return null;
      ctx.drawImage(src, 0, 0, cv.width, cv.height);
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
  function takePhoto() {
    if (shotBusy) return; Sound.unlock(); closeTray(); closePanels();
    shotBusy = true;
    const go = () => {
      let r = null; try { r = snapNow(); } catch (e) { oops('しゃしん', e); }
      shotBusy = false;
      const fl = $('shotFlash'); if (fl) { fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 60); }
      Sound.shutter();
      if (!r || !r.big) { say('しゃしんが とれなかった…', 1.6); return; }
      const list = photoKeep([{at: Date.now(), url: r.small}].concat(photoList()));
      photoNow = r.big; photoIdx = list.length ? 0 : -1; showPhoto(r.big, 'しゃしんを ながおし しても ほぞん できるよ');
    };
    if (fieldSeat) { say('はい、ちーず！', 1); setTimeout(go, 350); }
    else if (mode !== 'adv' && !s.asleep) { faceCamera(); me.doAct('happy'); say('はい、ちーず！', 1); setTimeout(go, 650); }   // ポーズを とってから
    else go();
  }
  function showPhoto(url, tip) {
    const d = $('photoDlg'); $('photoGrid').hidden = true; $('photoImg').hidden = false; $('photoImg').src = url;
    $('photoTip').textContent = tip || ''; $('photoSave').hidden = false; $('photoDel').hidden = photoIdx < 0; d.hidden = false;
  }
  function showAlbum() {
    closePanels(); const list = photoList(), g2 = $('photoGrid'); g2.innerHTML = '';
    list.forEach((p, i) => {
      const b = document.createElement('button'); b.setAttribute('aria-label', (i + 1) + 'まいめ');
      const im = document.createElement('img'); im.src = p.url; im.alt = ''; b.appendChild(im);
      b.addEventListener('click', () => { photoNow = p.url; photoIdx = i; showPhoto(p.url, 'ながおし しても ほぞん できるよ'); });
      g2.appendChild(b);
    });
    $('photoImg').hidden = true; g2.hidden = false; $('photoSave').hidden = true; $('photoDel').hidden = true;
    $('photoTip').textContent = list.length ? 'アルバム(あたらしい じゅん、' + PHOTO_MAX + 'まい まで)' : 'まだ しゃしんが ないよ。カメラの ボタンで とってね';
    $('photoDlg').hidden = false;
  }
  function savePhoto() {
    if (!photoNow) return;
    const name = 'kidschara-' + C.id + '-' + Date.now() + '.jpg';
    let blob = null;
    try { const b64 = photoNow.split(',')[1], bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); blob = new Blob([u], {type: 'image/jpeg'}); } catch (e) {}
    const fallback = () => {
      try { const a = document.createElement('a'); a.href = blob ? URL.createObjectURL(blob) : photoNow; a.download = name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
      $('photoTip').textContent = 'ほぞん されなかったら、しゃしんを ながおし してね';
    };
    try {
      const f = blob && typeof File !== 'undefined' ? new File([blob], name, {type: 'image/jpeg'}) : null;
      if (f && navigator.canShare && navigator.canShare({files: [f]})) {
        navigator.share({files: [f]}).then(() => { $('photoTip').textContent = 'ほぞん したよ！'; Sound.happy(); }, (e) => { if (!e || e.name !== 'AbortError') fallback(); });
        return;
      }
    } catch (e) {}
    fallback();
  }
  $('shotBtn').addEventListener('click', takePhoto);
  $('shotBtn2').addEventListener('pointerdown', (e) => { e.stopPropagation && e.stopPropagation(); });
  $('shotBtn2').addEventListener('click', (e) => { e.stopPropagation && e.stopPropagation(); takePhoto(); });
  $('albumBtn').addEventListener('click', () => { Sound.pop(); showAlbum(); });
  $('photoAlbum').addEventListener('click', () => { Sound.pop(); showAlbum(); });
  $('photoSave').addEventListener('click', savePhoto);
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
    if (furnEdit) { if (!furnHitId(x, y)) { furnEdit.sel = null; furnRing(); furnBarText(); } return; }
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
      if (s.asleep) { say('すやすや…'); return; }
      if (ray.intersectObjects(home.doorHit, false).length) { goOut(); return; }
      if (ray.intersectObjects(home.bedHit, false).length) { goSleep(); return; }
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
    if (!monBubble) { monBubble = document.createElement('div'); monBubble.className = 'bubble mon'; fx.appendChild(monBubble); }
    monBubble.textContent = text; monBubble.style.opacity = text ? 1 : 0; monBubbleT = text ? dur : 0;
  }
  let shakeT = 0;
  let advBannerT = 0;
  const adv = Adventure.create({T, scene, camera, me, Care, Sound, C, store, hemi, sun, s: () => s, fight: C.trial ? store.getItem('kidschara.' + C.id + '.fight') : null, say, monSay, plus, sparks, hearts,
    itemName: (k) => itemName(k),
    flash() { const f = $('flash'); f.style.opacity = .35; setTimeout(() => { f.style.opacity = 0; }, 120); },
    shake() { shakeT = .35; },
    banner(text, sec) { const b = $('advBanner'); b.textContent = text; b.classList.add('on'); clearTimeout(advBannerT); advBannerT = setTimeout(() => b.classList.remove('on'), (sec || 2) * 1000); },
    fade: (fn) => fadeTo(fn),
    buddy: (kind) => buddyFor(kind),
    onExit: (r) => leaveAdv(r)});
  adv.bindInput(); window.__adv = adv; window.__s = () => s;
  window.__furn = () => ({use: furnUse ? {id: furnUse.F.id, t: +furnUse.t.toFixed(2)} : null, objs: Object.keys(furnObjs), furn: JSON.parse(JSON.stringify(s.furn || {})), edit: furnEdit ? {sel: furnEdit.sel} : null, nap: +buddyNapT.toFixed(1), log: furnLog.slice(-12)});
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
  function goAdv() {
    closeTray(); closePanels();
    if (s.asleep) { say('すやすや…'); return; }
    if (s.full < .15) { faceCamera(); me.doAct('no'); say('おなか すいて たたかえない…'); return; }
    stopAll(); $('homeNav').hidden = true;
    adv.openPick((role) => fadeTo(() => {
      mode = 'adv'; cleanupPlay(); stopAll();
      home.group.visible = false; field.group.visible = false;
      $('topBar').hidden = true; $('advUI').hidden = false;
      s.full = Math.max(0, s.full - .06); s.sleepy = Math.min(1, s.sleepy + .06);
      advBail = false; advErr = 0;
      try { adv.enter(role); } catch (e) { oops('ぼうけんに はいる', e); advBail = true; try { leaveAdv({items: {}, wins: [], firstWins: [], ran: true}); } catch (e2) { oops('かえる', e2); } return; }
      save();
      if (!s._advHint2) {   // はじめての ぼうけん: まず あるきかた(ゆびの え つき)、つぎに よけかた
        s._advHint2 = 1; const fd = $('fingerDemo'); if (fd) fd.classList.add('on');
        hint('ひだりを なぞって あるこう', {band: 1, sec: 5});
        setTimeout(() => { if (fd) fd.classList.remove('on'); if (mode === 'adv') hint('あかい しるしが でたら 「よける」！', {band: 1, sec: 4}); }, 5200);
      }
    }), () => { $('homeNav').hidden = false; });
  }
  function leaveAdv(r) {
    fadeTo(() => {
      adv.exit(); mode = 'home'; monSay('', 0); if (adv.openDbg) adv.openDbg(false);
      home.group.visible = true; setHomeLook();
      $('advUI').hidden = true; $('topBar').hidden = false; $('homeNav').hidden = false;
      me.root.position.set(home.doorPos.x, 0, home.doorPos.z + .4); me.root.rotation.y = 0; snapCam = true; me.setState('idle');
      if (buddy) buddy.root.position.set(home.doorPos.x + .9, 0, home.doorPos.z + .7);
      if (Care.huntCheck) { r.hunts = r.hunts || []; let H; while ((H = Care.huntCheck(s))) r.hunts.push(H.id); if (r.hunts.length) r.ran = false; }   // まえに かっていた ぶんも ここで クリア
      let g = false; const nw = r.wins.length, big = r.wins.filter(k => k !== 'chibimoko');
      if (nw) { s.mood = Math.min(1, s.mood + .05 + .05 * big.length); s.bond += 1 + 2 * big.length; g = Care.grow(s, Math.min(6, 1 + nw + 2 * big.length), Date.now()); }
      placeDecor(); save(); refresh();
      if (r.ran) { say('ただいま！'); }
      else {
        const names = (ks) => Array.from(new Set(ks)).map(k => Adventure.MONS[k].name).join('と ');
        const pals = big.filter(k => Adventure.MONS[k].big), foes = big.filter(k => !Adventure.MONS[k].big);
        $('tripTitle').textContent = pals.length ? names(pals) + 'と なかよく なったよ！ もってかえったもの' : foes.length ? names(foes) + 'に かったよ！ もってかえったもの' : 'おかえり！ もりで みつけたもの';
        $('tripGot').innerHTML = '';
        Object.keys(r.items).forEach(k => { const e = document.createElement('span'); e.textContent = itemName(k) + ' ×' + r.items[k]; $('tripGot').appendChild(e); });
        if (nw) { const e = document.createElement('span'); e.textContent = 'やっつけた: ' + nw; $('tripGot').appendChild(e); }
        if (r.opened) { const e = document.createElement('span'); e.textContent = 'だいボスの ひろばへの みちが ひらいた'; $('tripGot').appendChild(e); }
        (r.hunts || []).forEach(id => { const H = Care.HUNTS.find(h => h.id === id); if (!H) return; const e = document.createElement('span'); e.textContent = 'いらい クリア ' + '★'.repeat(H.star) + ' ' + H.text + '（ごほうび: ' + H.gift.map(([k, n]) => itemName(k) + ' ×' + n).join('・') + '）'; $('tripGot').appendChild(e); });
        if (r.broke && r.broke.length) { const e = document.createElement('span'); e.textContent = 'とれた ところ: ' + r.broke.map(k => Adventure.MONS[k].name + 'の ' + Adventure.MONS[k].part.name).join('・'); $('tripGot').appendChild(e); }
        if (r.strong && r.strong.length) { const e = document.createElement('span'); e.textContent = 'つよい すがたに かった: ' + Array.from(new Set(r.strong)).map(k => Adventure.MONS[k].name).join('・'); $('tripGot').appendChild(e); }
        if (r.firstWins.includes('mokodon')) { const e = document.createElement('span'); e.textContent = 'おくのもりへの みちが ひらいた'; $('tripGot').appendChild(e); }
        if (r.newPlaces && r.newPlaces.length) { const e = document.createElement('span'); e.textContent = 'はじめての ばしょ: ' + r.newPlaces.join('・'); $('tripGot').appendChild(e); }
        if (r.chests) { const e = document.createElement('span'); e.textContent = 'たからばこ: ' + r.chests; $('tripGot').appendChild(e); }
        if (r.otomo && window.Otomo) { const e = document.createElement('span'); e.textContent = 'なかまに なった: ' + (r.kiraJoin ? 'キラ' : '') + Otomo.DEFS[r.otomo].name; $('tripGot').appendChild(e); }
        if (r.rare) { const e = document.createElement('span'); e.textContent = r.wins.includes('kiramoko') ? 'めずらしい キラもこに あえた！' : 'キラもこを みかけた'; $('tripGot').appendChild(e); }
        if (r.met && r.met.length) { const e = document.createElement('span'); e.textContent = 'ずかんに のった: ' + r.met.map(dexName).join('・'); $('tripGot').appendChild(e); }
        const used = Object.keys(r.used || {}); if (used.length) { const e = document.createElement('span'); e.textContent = 'つかった: ' + used.map(k => itemName(k) + ' ×' + r.used[k]).join('・'); $('tripGot').appendChild(e); }
        $('trip').hidden = false;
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
      mk(ICON.basic, 'いつもの', 'ごはん', () => feed('basic'));
      const favIcon = C.food && C.food.image ? '<img alt="">' : ICON.fav;
      mk(favIcon, foodName, 'のこり ' + (s.bag.fav || 0), () => feed('fav'), !(s.bag.fav > 0));
      if (C.food && C.food.image) tray.lastChild.querySelector('img').src = C.food.image;
      ['berry', 'apple', 'mushroom', 'bigberry'].filter(k => k !== 'bigberry' || s.dex.bigberry).forEach(k => mk(ICON[k], Care.ITEMS[k].name, 'のこり ' + (s.bag[k] || 0), () => feed(k), !(s.bag[k] > 0)));
    } else if (kind !== 'room') {
      mk(ICON.ball, 'ボール', null, startBall);
      if (furnObjs.bath) mk(ICON.bath, 'おふろ', null, () => { closeTray(); useFurn('bath'); });
      else mk(ICON.bath, 'おふろ', null, startBath);
      Object.keys(furnObjs).filter(k => k !== 'bath').forEach(k => mk(ICON.furn, itemName(k), null, () => { closeTray(); useFurn(k); }));
      if (Object.keys(furnObjs).length) mk(ICON.edit, 'もようがえ', null, () => furnEditOn());
      if (mode === 'home') mk(ICON.room, 'かべと ゆか', null, () => { closeTray(); openTray('room', $('playBtn')); });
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
    $('faceBtn').setAttribute('aria-expanded', 'false'); $('moreBtn').setAttribute('aria-expanded', 'false');
  }
  $('foodBtn').addEventListener('click', () => { Sound.unlock(); openTray('food', $('foodBtn')); });
  $('playBtn').addEventListener('click', () => { Sound.unlock(); openTray('play', $('playBtn')); });
  $('outBtn').addEventListener('click', () => { Sound.unlock(); goOut(); });
  $('advBtn').addEventListener('click', () => { Sound.unlock(); goAdv(); });
  $('sleepBtn').addEventListener('click', () => { Sound.unlock(); closeTray(); goSleep(); });
  $('homeBtn').addEventListener('click', () => { Sound.unlock(); goHome(); });
  $('tripOk').addEventListener('click', () => { $('trip').hidden = true; faceCamera(); me.doAct('happy'); Sound.happy(); hearts(3); say('ただいま！'); });
  $('faceBtn').addEventListener('click', () => {
    Sound.unlock(); const p = $('panel'), open = p.hidden; closePanels(); closeTray();
    p.hidden = !open; $('faceBtn').setAttribute('aria-expanded', String(open)); if (open) refresh();
  });
  $('moreBtn').addEventListener('click', () => {
    Sound.unlock(); const m = $('menu'), open = m.hidden; closePanels(); closeTray();
    m.hidden = !open; $('moreBtn').setAttribute('aria-expanded', String(open)); menuText();
  });
  function menuText() {
    $('soundBtn').textContent = Sound.muted ? 'おと: なし → ありにする' : 'おと: あり → なしにする';
    $('paceBtn').hidden = !C.trial; $('fightBtn').hidden = !C.trial; $('watchCamBtn').hidden = !C.trial; $('watchPeekBtn').hidden = !C.trial; $('furnGiftBtn').hidden = !C.trial; $('visitBtn').hidden = !(window.Visit && Visit.online);
    $('hatBtn').hidden = !(C.model && C.model.hat); $('hatBtn').textContent = s.hat === false ? 'ぼうしを かぶる' : 'ぼうしを とる';
    $('liteBtn').textContent = adv.lite() ? 'がめん: かるい → ふつうにする' : 'がめん: ふつう → かるくする';
    $('fightBtn').textContent = 'たたかいかた: ' + Adventure.STYLES[adv.style].label + ' (ためし)';
    $('paceBtn').textContent = Care.pace === 'fast' ? 'そだつはやさ: ためし(はやい)' : 'そだつはやさ: ほんばん(ゆっくり)';
    $('verTxt').textContent = C.trial ? 'ためし版。きろくは この たんまつ だけに のこるよ' : 'きろくは この たんまつ だけに のこるよ';
  }
  $('liteBtn').addEventListener('click', () => { liteAuto.done = true; store.setItem('kidschara.liteChecked', '1'); const v = !adv.lite(); adv.setLite(v); renderer.setPixelRatio(v ? 1 : Math.min(window.devicePixelRatio || 1, 2)); resize(); menuText(); Sound.pop(); });
  // ぼうしの つけはずし(ぼうしが ある キャラだけ)
  if (C.model && C.model.hat) {
    if (s.hat == null) s.hat = true; me.setHat(s.hat);
    $('hatBtn').addEventListener('click', () => { s.hat = !s.hat; me.setHat(s.hat); save(); menuText(); Sound.pop(); closePanels(); me.doAct('happy'); say(s.hat ? 'ぼうし かぶった！' : 'ぼうし とったよ', 1.4); });
  }
  $('soundBtn').addEventListener('click', () => { Sound.setMuted(!Sound.muted); menuText(); Sound.pop(); });
  $('paceBtn').addEventListener('click', () => { Care.pace = Care.pace === 'fast' ? 'full' : 'fast'; store.setItem('kidschara.' + C.id + '.pace', Care.pace); menuText(); });
  $('fightBtn').addEventListener('click', () => {
    const ids = Object.keys(Adventure.STYLES), next = ids[(ids.indexOf(adv.style) + 1) % ids.length];
    adv.setStyle(next); store.setItem('kidschara.' + C.id + '.fight', next); menuText(); Sound.pop();
  });
  $('resetBtn').addEventListener('click', () => { closePanels(); $('dlgTxt').textContent = C.name + 'を あかちゃんから やりなおす？ いまの きろくは きえるよ'; $('dlg').hidden = false; });
  $('dlgNo').addEventListener('click', () => { $('dlg').hidden = true; });
  $('dlgYes').addEventListener('click', () => {
    $('dlg').hidden = true; s = Care.reset(store, C.id, Date.now()); s.field = {};
    if (mode === 'field') goHome();
    if (mode === 'adv') { adv.exit(); mode = 'home'; home.group.visible = true; setHomeLook(); $('advUI').hidden = true; $('topBar').hidden = false; $('homeNav').hidden = false; }
    if (furnEdit) furnEditOff();
    cleanupPlay(); stopAll(); me.setState('idle'); me.root.position.set(0, 0, .6); me.setStage(0, Care.SIZE[0]);
    applyRoom(); placeDecor(); placeFurn(); save(); refresh(); banner('はじめまして！ ' + C.name + 'だよ');
  });

  function cleanupPlay() {
    if (ball) { scene.remove(ball.mesh); ball = null; }
    bubbles.forEach(b => scene.remove(b.m)); bubbles = [];
    if (foodObj) { home.bowl.remove(foodObj); foodObj = null; }
  }

  // ---- ようす ----
  function bar(id, v, lowBad) { const e = $(id); e.style.width = Math.round(v * 100) + '%'; e.classList.toggle('low', lowBad ? v < .25 : v > .8); }
  function refresh() {
    $('stageTxt').textContent = Care.STAGES[s.stage];
    $('faceBtn').classList.toggle('hungry', s.full < .25);
    $('sleepTxt').textContent = s.asleep ? 'おきる' : 'ねる';
    if ($('panel').hidden) return;
    $('pName').textContent = C.name + '（' + Care.STAGES[s.stage] + '）';
    bar('mFull', s.full, true); bar('mMood', s.mood, true); bar('mSleepy', s.sleepy, false);
    const lv = Care.bondLevel(s); $('mBond').innerHTML = '';
    for (let i = 0; i < 5; i++) { const sp = document.createElement('span'); sp.innerHTML = HEART; sp.style.opacity = i < lv ? 1 : .22; $('mBond').appendChild(sp); }
    const bag = $('pBag'); bag.innerHTML = '';
    const list = [['fav', s.bag.fav || 0]].concat(Object.keys(Care.ITEMS).map(k => [k, s.bag[k] || 0])).filter(([, n]) => n > 0);
    if (!list.length) { const e = document.createElement('span'); e.textContent = 'もちもの なし'; bag.appendChild(e); }
    list.forEach(([k, n]) => { const e = document.createElement('span'); e.textContent = itemName(k) + ' ' + n; bag.appendChild(e); });
    otomoUi(); wishUi(); huntUi();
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
  function openBook(kind) {
    closePanels(); closeTray(); Sound.pop();
    $('book').dataset.kind = kind; drawBook(); $('book').hidden = false;
  }
  function drawBook() {
    const kind = $('book').dataset.kind, list = $('bookList'); list.innerHTML = '';
    const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; (parent || list).appendChild(e); return e; };
    if (kind === 'craft') {
      $('bookTitle').textContent = 'もちもの作り';
      const G = Care.gear ? Care.gear(s) : {on: {}};
      $('bookSub').textContent = 'もりや はらっぱで みつけた ものや、あいてから もらった そざいで つくろう';
      const isEq = (id) => Care.ITEMS[id] && Care.ITEMS[id].kind === 'equip', isF = (id) => Care.ITEMS[id] && Care.ITEMS[id].kind === 'furn';
      const RK = Object.keys(Care.RECIPES), ids = RK.filter(id => !isEq(id) && !isF(id)).concat(['-'], RK.filter(isEq), window.Furn ? ['='].concat(RK.filter(isF)) : []);
      el('h4', null, 'もちもの');
      ids.forEach(id => {
        if (id === '-') { el('h4', null, 'そうび（つくると じどうで つかうよ）'); el('p', 'gearNow', (Care.SLOTS || []).map(k => k + ': ' + (G.on[k] ? itemName(G.on[k]) : 'なし')).join('　')); return; }
        if (id === '=') {
          el('h4', null, 'かぐ・あそびどうぐ（へやに おくと かってに あそぶよ）');
          if (Object.keys(furnObjs).length && mode === 'home') { const b = el('button', 'ok wide', 'もようがえ（ゆびで うごかす）'); b.addEventListener('click', () => { $('book').hidden = true; furnEditOn(); }); }
          return;
        }
        if (isF(id) && s.bag[id] > 0) {     // もっている かぐ: おく / しまう
          const row = el('div', 'rcp'), on = !!s.furn[id];
          el('b', null, itemName(id) + (on ? '（へやに ある）' : '（しまってある）'), row);
          el('small', null, Care.RECIPES[id].desc, row);
          const b = el('button', on ? '' : 'ok', on ? 'しまう' : 'へやに おく', row);
          b.disabled = mode !== 'home';
          b.addEventListener('click', () => {
            if (on) { delete s.furn[id]; placeFurn(); save(); Sound.pop(); }
            else if (furnPut(id)) { Sound.happy(); }
            drawBook();
          });
          return;
        }
        const R = Care.RECIPES[id], row = el('div', 'rcp');
        el('b', null, itemName(id) + (isEq(id) && G.on[Care.ITEMS[id].slot] === id ? '（つかっている）' : s.bag[id] ? '（もっている ' + s.bag[id] + '）' : ''), row);
        el('small', null, R.desc, row);
        const need = el('span', 'need', null, row);
        Object.keys(R.need).forEach((k, i) => {
          const have = s.bag[k] || 0, ok = have >= R.need[k];
          if (i) need.appendChild(document.createTextNode('　'));
          const t = document.createElement(ok ? 'span' : 'i'); t.textContent = itemName(k) + ' ' + have + '/' + R.need[k]; need.appendChild(t);
        });
        const can = Care.canCraft(s, id), done = R.once && s.bag[id] > 0;
        const b = el('button', can ? 'ok' : '', done ? 'もっている' : 'つくる', row); b.disabled = !can;
        b.addEventListener('click', () => {
          if (!Care.craft(s, id)) return;
          Sound.happy(); sparks(10); hearts(2); faceCamera(); me.doAct('happy');
          const put = isF(id) && mode === 'home' && furnPut(id);
          banner(itemName(id) + 'が できた！' + (id === 'kora' ? ' ぼうけんで「まもり」が えらべるよ' : isEq(id) ? ' つぎの ぼうけんから つかうよ' : put ? ' へやに おいたよ' : isF(id) ? ' ここから へやに おけるよ' : ''), 3.5);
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
      const ad = s.adv || {}, met = ad.met || {}, wins = ad.wins || {}, od = window.Otomo ? Otomo.data(s) : {fr: {}};
      const MK = Object.keys(Adventure.MONS), OK = window.Otomo ? Object.keys(Otomo.DEFS) : [], IK = Object.keys(Care.ITEMS);
      const mN = MK.filter(k => met[k] || wins[k]).length, oN = OK.filter(k => met['otomo:' + k] || od.fr[k] > 0).length, iN = IK.filter(k => s.dex[k] > 0).length;
      $('bookTitle').textContent = 'ずかん';
      $('bookSub').textContent = 'あいて ' + mN + '/' + MK.length + '　おとも ' + oN + '/' + OK.length + '　もの ' + iN + '/' + IK.length;
      const card = (box, known, name, sub) => { const e = el('span', known ? '' : 'no', known ? name : '？？？', box); el('small', null, sub, e); };
      el('h4', null, 'もりの あいて');
      let box = el('div', 'dex');
      MK.forEach(k => {
        const D = Adventure.MONS[k], known = !!(met[k] || wins[k]);
        const sw = (ad.strong || {})[k] || 0, wk = D.weak && wins[k] ? '　じゃくてん: ' + (D.weak === 'back' ? 'うしろ' : 'まえ') : '';
        card(box, known, D.name, known ? (D.big ? (wins[k] ? 'なかよし ' + wins[k] + 'かい' : 'あった') : wins[k] ? 'かった ' + wins[k] : 'あった') + (sw ? '（つよい ' + sw + '）' : '') + wk : D.rare ? 'めずらしい こ…？' : D.big ? 'おおきな なにか…？' : 'まだ あっていない');
      });
      el('h4', null, 'おとも');
      box = el('div', 'dex');
      OK.forEach(k => {
        const D = Otomo.DEFS[k], n = od.fr[k] || 0, known = !!(met['otomo:' + k] || n > 0);
        card(box, known, D.name, n >= Otomo.NEED ? 'なかま' + (od.kira && od.kira[k] ? '（キラ）' : '') : D.mon ? (known ? 'へとへとの 時に ' + itemName(D.likes) + 'を あげよう' : 'まだ あっていない') : n ? 'なかよし ' + n + '/' + Otomo.NEED : known ? 'みかけた' : 'まだ あっていない');
      });
      el('h4', null, 'みつけた もの');
      box = el('div', 'dex');
      IK.forEach(k => { const n = s.dex[k] || 0; card(box, n > 0, itemName(k), n > 0 ? (Care.RECIPES[k] ? 'つくった ' : 'みつけた ') + n : Care.RECIPES[k] ? 'つくって みよう' : 'まだ'); });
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
    head.textContent = od.with ? 'おとも: ' + (od.kira[od.with] ? 'キラ' : '') + Otomo.DEFS[od.with].name + '（' + Otomo.DEFS[od.with].helpTxt + '）' : 'おとも: まだ いない（へとへとに なった あいてや もりの 小さな子に すきな たべものを あげてみよう）';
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
  function setHomeLook() { scene.background = new T.Color('#f3e7d6'); scene.fog = null; }
  function camStep(dt) {
    const portrait = camera.aspect < 1, tp = new T.Vector3(), tl = new T.Vector3();
    let rate = 3.5;
    if (mode === 'home') {
      const p = me.root.position;
      tl.set(p.x * .35, .6, -.6 + p.z * .15);
      // ふつうの ながめ + 指で うごかした ぶん
      const off = new T.Vector3(-tl.x * .4, (portrait ? 4.6 : 3.4) - .6, (portrait ? 7.6 : 5.6) - tl.z), r = off.length();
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
        const d = (.35 + .62 * sz) * (1.25 - .25 * Math.min(1, t / 1.2)) * (1 - .3 * g);
        tl.set(p.x, fcY - .05 * sz * g, p.z); tp.set(p.x + Math.sin(fy) * d + Math.cos(fy) * peer, fcY + .06 * sz, p.z + Math.cos(fy) * d - Math.sin(fy) * peer); rate = g > 0 ? 5 : 2.2;
        camRoll = g > 0 && t < 4.8 ? .09 * Math.sin(t * 7.5) * g : camRoll * Math.pow(.02, dt);
      } else if (autoCam) homeShot(dt, tp, tl, r, portrait), rate = autoCam.rate;
      tp.x = Math.max(-4.9, tp.x); tp.z = Math.max(-3.9, tp.z); tp.y = Math.max(.3, tp.y);
    } else if (fieldSeat) {
      const {seat, yaw} = fieldSeat, angle = yaw + .5;
      tl.set(seat.x, seat.y + .3, seat.z);
      tp.set(seat.x + Math.sin(angle) * 3.8, seat.y + 2.15, seat.z + Math.cos(angle) * 3.8);
    } else {
      const d = (portrait ? 10.5 : 9) * userCam.zoom, h = (portrait ? 8 : 6.6) * userCam.zoom, p = me.root.position;
      tl.set(p.x, .8, p.z); tp.set(p.x + Math.sin(camYaw) * d, h, p.z + Math.cos(camYaw) * d);
    }
    const k = snapCam ? 1 : Math.min(1, dt * rate); snapCam = false;
    camPos.lerp(tp, k); camLook.lerp(tl, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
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
    const dt = Math.min(.05, Math.max(0, (nowP - last) / 1000)); last = nowP;
    Care.tick(s, dt);
    if (s.woke) { s.woke = false; wakeUp(false); }
    liteAutoStep(dt); liteAdvStep(dt);
    if (mode === 'adv' && !advBail) {
      try { adv.update(dt); advErr = 0; }
      catch (e) { oops('ぼうけん', e); if (++advErr >= 30) { advBail = true; try { leaveAdv({items: {}, wins: [], firstWins: [], ran: true}); } catch (e2) { oops('かえる', e2); } } }
    }
    else if (busy > 0) { busy -= dt; if (busyKind === 'furn') furnStep(dt); if (busyKind === 'eat') { if (Math.random() < dt * 6) Sound.munch(); if (foodObj) foodObj.scale.setScalar(Math.max(.15, busy / 2.4)); } if (busy <= 0) { busy = 0; const f = onBusyEnd; onBusyEnd = null; busyKind = null; me.setState('idle'); if (f) f(); } }
    else if (!s.asleep) { chaseStep(dt); moveStep(dt); }
    if (mode === 'home') ballStep(dt);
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
        else if (mode === 'home' && !peek) homePlay();
        else if (f === 'happy' && Math.random() < .5) { faceCamera(); me.doAct('spin'); }
        else faceCamera();
      }
    }
    if (s.asleep) { zzzT -= dt; if (zzzT <= 0) { zzzT = 1.4; const p = screenOf(headPos()); const e = document.createElement('div'); e.className = 'zzz'; e.textContent = 'z'; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; fx.appendChild(e); setTimeout(() => e.remove(), 2200); } }
    home.lamp.intensity += ((s.asleep && mode === 'home' ? .9 : 0) - home.lamp.intensity) * Math.min(1, dt * 2);
    if (mode !== 'adv') hemi.intensity += ((s.asleep && mode === 'home' ? .34 : .62) - hemi.intensity) * Math.min(1, dt * 2);
    // 育つ時にふくらむ
    const size = Care.SIZE[s.stage];
    if (growFrom != null) { growT += dt; const q = Math.min(1, growT / 1.2); me.root.scale.setScalar(growFrom + (size - growFrom) * (q + Math.sin(q * Math.PI * 3) * .12 * (1 - q))); if (q >= 1) growFrom = null; }
    else me.root.scale.setScalar(size);
    // バブル
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.m.position.y += b.v * dt; b.life -= dt; if (b.life <= 0) { scene.remove(b.m); bubbles.splice(i, 1); } }
    // 外の世界
    if (mode === 'field') Field.update(field, dt, {now: Date.now(), avail, me: me.root.position, chasing: chase, chestReady: Care.chestReady(s, Date.now())});
    // かざりのゆらゆら
    if (mode === 'home') decorObjs.forEach((o, i) => { if (o.userData.spin) o.userData.spin.rotation.y += dt; if (o.userData.bob) o.userData.bob.position.y = .16 + .04 * Math.sin(nowP / 400 + i); });
    me.update(dt);
    shadow.visible = me.root.visible;
    shadow.position.x = me.root.position.x; shadow.position.z = me.root.position.z; shadow.position.y = me.root.position.y + .012;
    shadow.scale.setScalar(me.root.scale.x * (s.asleep ? 1.25 : 1));
    if (mode !== 'adv') camStep(dt);
    else if (shakeT > 0) { shakeT -= dt; camera.position.x += (Math.random() - .5) * shakeT * .6; camera.position.y += (Math.random() - .5) * shakeT * .6; }
    renderer.render(scene, camera);
    if (monBubble && mode === 'adv') { const p = screenOf(adv.monHead()); monBubble.style.left = p.x + 'px'; monBubble.style.top = p.y + 'px'; if (monBubbleT > 0) { monBubbleT -= dt; if (monBubbleT <= 0) monBubble.style.opacity = 0; } }
    // ふきだしの位置
    if (bubbleEl) {
      bubbleT -= dt; const p = screenOf(headPos());
      bubbleEl.style.left = p.x + 'px'; bubbleEl.style.top = p.y + 'px';
      if (bubbleT <= 0) bubbleEl.style.opacity = 0;
    }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').style.opacity = 0; }
    if (s.wish && !s.wish.told) wishCheck();
    saveT += dt; if (saveT > 5) { saveT = 0; save(); if (!$('panel').hidden) refresh(); else { $('faceBtn').classList.toggle('hungry', s.full < .25); } }
  }

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  window.addEventListener('pagehide', save);

  setHomeLook(); applyRoom(); placeDecor(); placeFurn(); refresh();
  if (s.asleep) { me.root.position.set(home.bedPos.x, home.bedPos.y, home.bedPos.z); me.setState('sleep'); }
  me.ready.then(() => {
    $('load').hidden = true;
    if (isNew) { banner('はじめまして！ ' + C.name + 'だよ', 4); setTimeout(() => { hint('なでたり、ごはんを あげたりしてね'); }, 1500); me.doAct('happy'); }
    else if (s.asleep) say('すやすや…');
    else if (away > 3600) { say('おかえり！'); me.doAct('happy'); }
    if (gotFav) setTimeout(() => banner('きょうの ' + foodName + ' が とどいたよ', 3.5), isNew ? 4200 : 1200);
    if (gotFav || isNew) { const D = Care.wishDef(s); if (D) setTimeout(() => banner('きょうの おねがい: ' + D.text, 4), isNew ? 8400 : 5000); }
    save();
    requestAnimationFrame((t) => { last = t; frame(t); });
  });
}
