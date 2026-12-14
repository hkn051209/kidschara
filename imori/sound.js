/* 小さな効果音(WebAudio、ファイルなし)。最初にさわった時から鳴る。 */
(function (g) {
  let ctx = null, muted = false;
  try { muted = (g.Store || localStorage).getItem('kidschara.mute') === '1'; } catch (e) {}
  const S = {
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
    yawn() { S.tone(500 * S.v, .6, 'sine', .08, 300 * S.v); }
  };
  // れんだしても 同じ音が かさならないように(120〜180ms に 1回)。せいちょう・なかまの 音の あいだは 小さな音を ひかえる
  const GAP = {pop: .14, kick: .14, munch: .12, giggle: .16, no: .18, happy: .14, pick: .14, splash: .14}, last = {};
  let hush = 0;
  const now = () => ((g.performance && g.performance.now) ? g.performance.now() : Date.now()) / 1000;
  Object.keys(GAP).forEach(k => { const f = S[k]; S[k] = function () { const t = now(); if (t < hush || t - (last[k] || -9) < GAP[k]) return; last[k] = t; return f.apply(S, arguments); }; });
  ['grow', 'catch_'].forEach(k => { const f = S[k]; S[k] = function () { hush = now() + .6; return f.apply(S, arguments); }; });
  g.Sound = S;
})(typeof window !== 'undefined' ? window : globalThis);
