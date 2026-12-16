/* 小さな効果音(WebAudio、ファイルなし)。最初にさわった時から鳴る。 */
(function (g) {
  let ctx = null, muted = false;
  try { muted = (g.Store || localStorage).getItem('kidschara.mute') === '1'; } catch (e) {}
  const S = {
    get context(){return ctx;},
    get ready(){return !!ctx&&ctx.state==='running';},
    get muted() { return muted; },
    setMuted(m) { muted = m; try { (g.Store || localStorage).setItem('kidschara.mute', m ? '1' : '0'); } catch (e) {} },
    unlock() {
      if(ctx&&ctx.state==='suspended')ctx.resume().catch(()=>{});
      if (ctx || typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') return;
      try { ctx = new (g.AudioContext || g.webkitAudioContext)(); ctx.resume && ctx.resume().catch(() => {}); } catch (e) { ctx = null; }
    },
    tone(f, dur, type = 'sine', vol = .15, f2, at = 0) {
      if (!ctx || muted) return;
      const t = ctx.currentTime + at, o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + .015); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(gn).connect(ctx.destination); o.start(t); o.stop(t + dur + .02);
    },
    noise(dur, vol = .08, freq = 1200, at = 0) {
      if (!ctx || muted) return;
      const t = ctx.currentTime + at, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gn = ctx.createGain();
      s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; gn.gain.value = vol;
      s.connect(f).connect(gn).connect(ctx.destination); s.start(t);
    },
    v: 1,
    pop() { S.tone(520 * S.v, .09, 'triangle', .12, 760 * S.v); },
    happy() { S.tone(660 * S.v, .12, 'sine', .14, 880 * S.v); S.tone(990 * S.v, .16, 'sine', .12, 1180 * S.v, .1); },
    giggle() { [0, .08, .16].forEach((a, i) => S.tone((720 + i * 60) * S.v, .07, 'sine', .1, 900 * S.v, a)); },
    no() { S.tone(380 * S.v, .14, 'triangle', .12, 300 * S.v); S.tone(380 * S.v, .14, 'triangle', .1, 300 * S.v, .16); },
    munch() { S.noise(.07, .1, 900); },
    pick() { [0, .07, .14].forEach((a, i) => S.tone(880 * [1, 1.25, 1.5][i], .14, 'sine', .1, null, a)); },
    catch_() { [0, .1, .2, .32].forEach((a, i) => S.tone(660 * [1, 1.25, 1.5, 2][i], .2, 'triangle', .11, null, a)); },
    grow() { [0, .12, .24, .36, .5].forEach((a, i) => S.tone(523 * [1, 1.26, 1.5, 2, 2.52][i], .3, 'sine', .1, null, a)); },
    whoosh() { S.noise(.35, .06, 600); },
    kick() { S.tone(200, .1, 'sine', .18, 120); },
    splash() { S.noise(.25, .08, 2500); },
    shutter() { S.noise(.05, .14, 3200); S.noise(.04, .1, 1800, .07); },
    // Short, quiet material sounds: the action, not a generic success jingle.
    bridgeStep() { S.noise(.055,.034,420); S.tone(123,.065,'triangle',.040,78); },
    trailClue() { S.noise(.12,.039,1580); S.tone(790,.14,'sine',.052,1040,.045); },
    digTreasure() { S.noise(.23,.060,590); S.tone(785,.16,'sine',.064,1050,.16); S.tone(1175,.23,'sine',.068,null,.27); },
    woodFit() { S.noise(.061,.044,560); S.tone(169,.097,'triangle',.066,93,.017); },
    boatGlide() { S.noise(.19,.041,1850); S.noise(.09,.023,2500,.07); },
    boatBump() { S.noise(.07,.048,690); S.tone(181,.085,'sine',.077,128); },
    paper() { S.noise(.12,.030,2150); S.noise(.08,.042,1640,.09); },
    plant() { S.noise(.14,.039,470); S.tone(690,.11,'sine',.043,880,.077); },
    // Hunting tutorial cues have different contours, even on small speakers.
    huntHit() { S.noise(.071,.066,950); S.tone(240,.084,'triangle',.070,145); },
    huntThunder() { S.noise(.138,.064,3180); S.tone(440,.112,'triangle',.060,790); S.tone(660,.095,'sine',.038,340,.044); },
    huntWeak() { S.noise(.112,.051,2870); S.tone(622,.115,'triangle',.075,850); S.tone(988,.17,'sine',.065,1230,.081); },
    huntTelegraph() { S.tone(232,.15,'sine',.058,306); S.tone(280,.16,'triangle',.043,409,.19); },
    huntWater() { S.noise(.32,.054,660); S.noise(.39,.050,1570,.15); S.noise(.30,.032,3120,.37); S.tone(155,.25,'sine',.044,88); },
    huntSplash() { S.noise(.18,.065,2900); S.noise(.21,.037,930,.079);S.tone(205,.13,'sine',.051,91); },
    huntOpen() { S.tone(523,.10,'sine',.054,615); S.tone(784,.16,'sine',.063,925,.067); },
    huntDodge() { S.noise(.11,.040,2000); S.tone(363,.081,'sine',.031,240,.023); },
    yawn() { S.tone(500 * S.v, .6, 'sine', .08, 300 * S.v); }
  };
  // れんだしても 同じ音が かさならないように(120〜180ms に 1回)。せいちょう・なかまの 音の あいだは 小さな音を ひかえる
  const GAP = {bridgeStep:.28,trailClue:.3,digTreasure:.65,woodFit:.13,boatGlide:.28,boatBump:.32,paper:.28,plant:.24,pop: .14, kick: .14, munch: .12, giggle: .16, no: .18, happy: .14, pick: .14, splash: .14}, last = {};
  let hush = 0;
  const now = () => ((g.performance && g.performance.now) ? g.performance.now() : Date.now()) / 1000;
  Object.keys(GAP).forEach(k => { const f = S[k]; S[k] = function () { const t = now(); if (t < hush || t - (last[k] || -9) < GAP[k]) return; last[k] = t; return f.apply(S, arguments); }; });
  ['grow', 'catch_'].forEach(k => { const f = S[k]; S[k] = function () { hush = now() + .6; return f.apply(S, arguments); }; });
  const huntGap = {huntHit:.09,huntThunder:.11,huntWeak:.14,huntTelegraph:.26,huntWater:.23,huntSplash:.20,huntOpen:.21,huntDodge:.19};
  Object.entries(huntGap).forEach(([k,gap])=>{
    const invoke=S[k];
    S[k]=function(){
      if(muted||!S.ready)return;
      const t=now();
      if(t-(last[k]??-9)<gap)return;
      last[k]=t;
      return invoke();
    };
  });
  g.Sound = S;
})(typeof window !== 'undefined' ? window : globalThis);
