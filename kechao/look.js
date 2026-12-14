/* 見た目の道具: アニメっぽい影(トゥーン)、ふちの線、ふんわり光、朝・昼・夕方・夜の光。
   ぜんぶ three.js の中だけで作る(外の素材なし)。かるくする時は ふちの線を出さない。 */
(function (g) {
  const cache = {};
  // 色の あつかいを そろえる: 色コード(#…)も 絵(テクスチャ)も おなじ きまりで 明るさに する(12-12)。
  // 前は 色コードだけ 白っぽく うすく 出ていて、モデルの 絵と 色味が ちぐはぐ だった
  if (g.THREE && g.THREE.ColorManagement) g.THREE.ColorManagement.legacyMode = false;
  // 影は 2だん(お手本の絵に あわせて やさしく)
  function grad(T) {
    if (cache.grad) return cache.grad;
    const d = new Uint8Array([165, 165, 165, 255, 255, 255, 255, 255]);   // やさしい 2だん
    const t = new T.DataTexture(d, 2, 1, T.RGBAFormat);
    t.minFilter = T.NearestFilter; t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return (cache.grad = t);
  }
  function toonOf(T, m) {
    if (!m || !m.isMeshStandardMaterial) return m;
    const n = new T.MeshToonMaterial({color: m.color, gradientMap: grad(T), map: m.map || null, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity,
      emissiveMap: m.emissiveMap || null, alphaMap: m.alphaMap || null, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite, alphaTest: m.alphaTest});
    n.name = m.name; n.userData = m.userData; return n;
  }
  // 中のメッシュの材質を トゥーンにかえる。もとに もどす関数と、古い→新しい の対応表を かえす
  function toonify(T, root) {
    const map = new Map(), back = [];
    root.traverse(o => {
      if (!o.isMesh || o.userData.outline) return;
      const one = (m) => { if (!m || !m.isMeshStandardMaterial) return m; if (!map.has(m)) map.set(m, toonOf(T, m)); return map.get(m); };
      back.push([o, o.material]);
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    return {map, undo() { back.forEach(([o, m]) => { o.material = m; }); }};
  }
  // ふちの線: うら向きに 少しふくらませた かげを かさねる(反転シェル)
  function lineMat(T, thick, color) {
    const k = thick + '|' + color; cache.line = cache.line || {};
    if (cache.line[k]) return cache.line[k];
    const m = new T.MeshBasicMaterial({color, side: T.BackSide});
    m.onBeforeCompile = (sh) => {
      sh.uniforms.thick = {value: thick};
      sh.vertexShader = 'uniform float thick;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normalize(normal) * thick;');
    };
    m.customProgramCacheKey = () => 'kidsline';
    return (cache.line[k] = m);
  }
  function outline(T, root, opt = {}) {
    const thick = opt.thick || .025, color = opt.color || '#6b4a33', minR = opt.minR || 0, added = [];
    const list = []; root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh && !o.userData.outline && !o.userData.noLine && o.visible !== false) list.push(o); });
    const ws = new T.Vector3();
    list.forEach(o => {
      const mt = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!mt || mt.transparent || mt.isMeshBasicMaterial || mt.isPointsMaterial || !o.geometry.attributes.normal) return;
      if (minR) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const s = new T.Vector3(); o.getWorldScale(s); if (o.geometry.boundingSphere.radius * Math.max(s.x, s.y, s.z) < minR) return; }
      let h;
      // 大きさが ちがう物(Tripoのモデルなど)でも 線の太さが そろうように、見た目の大きさで わる
      o.getWorldScale(ws); const k = Math.max(Math.abs(ws.x), Math.abs(ws.y), Math.abs(ws.z)) || 1;
      const th = +((opt.inst && o.isInstancedMesh ? thick * 1.6 : thick) / k).toPrecision(2);
      const lm = lineMat(T, th, color);
      if (o.isSkinnedMesh) { h = new T.SkinnedMesh(o.geometry, lm); h.bind(o.skeleton, o.bindMatrix); }
      else if (o.isInstancedMesh) { h = new T.InstancedMesh(o.geometry, lm, o.count); h.instanceMatrix = o.instanceMatrix; }
      else h = new T.Mesh(o.geometry, lm);
      h.userData.outline = true; h.frustumCulled = o.frustumCulled; h.raycast = () => {};
      o.add(h); added.push(h);
    });
    return {undo() { added.forEach(h => h.parent && h.parent.remove(h)); }};
  }
  // ふんわり光る まるい絵(画像ファイルなし)
  function glowTex(T) {
    if (cache.glow) return cache.glow;
    const N = 64, d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const r = Math.hypot(x - N / 2 + .5, y - N / 2 + .5) / (N / 2), a = Math.max(0, 1 - r); const v = Math.round(255 * a * a);
      const i = (y * N + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = v;
    }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return (cache.glow = t);
  }
  function glow(T, color, size, opacity = .7) {
    const s = new T.Sprite(new T.SpriteMaterial({map: glowTex(T), color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, fog: false}));
    s.scale.setScalar(size); s.userData.noLine = true; return s;
  }
  // 時間の光: 0=朝 1=昼 2=夕方 3=夜
  const SKY = [
    {name: 'あさ', top: '#9fc3e6', bg: '#f7dcc0', fog: '#f1dcc6', near: 18, far: 50, hs: '#ffe9cc', hg: '#a3b487', hi: .95, sc: '#ffd2a0', si: .8, sp: [14, 6, 10], night: 0},
    {name: 'ひる', top: '#78b4e6', bg: '#cfe8f3', fog: '#dcedf1', near: 22, far: 60, hs: '#d6ebff', hg: '#b2c38e', hi: .9, sc: '#fff2dd', si: 1.2, sp: [6, 12, 8], night: 0},
    {name: 'ゆうがた', top: '#8a8fc4', bg: '#f3b48b', fog: '#e8b597', near: 16, far: 46, hs: '#ffcfa3', hg: '#8f7a6a', hi: .8, sc: '#ff9a5c', si: .8, sp: [-14, 5, 6], night: .25},
    {name: 'よる', top: '#0f1630', bg: '#1f2a48', fog: '#2a3858', near: 10, far: 36, hs: '#8195cf', hg: '#2c3442', hi: .55, sc: '#a9c2ff', si: .32, sp: [-6, 10, -8], night: 1}
  ];
  // ---- ひとつの 太陽: 色・強さ・向きを ぜんぶの 場面で そろえる(12-12 見た目の見なおし) ----
  // dir は 太陽の ある方向(上・みぎ・てまえ)。かげは みぎおく へ のびる
  const SUN = {color: '#fff2dd', int: .95, dir: [.42, .8, .43], exposure: 1.1};
  // 空: 上は 青、下は 白〜うすい 水色。霧(とおくだけ)と 環境光も この色に あわせる
  const DAY = {top: '#6fb0e6', mid: '#b4daf3', bot: '#e8f4f8', fog: '#e8f4f8', near: 26, far: 66, hs: '#d6ebff', hg: '#a9b98c', hi: .6};
  // へやの 中は 空が ないので あたたかい 環境光
  const ROOM = {hs: '#fff1e0', hg: '#b9a27f', hi: .6, sleep: .32};
  // ぼうけんの 森の 光(トゥーン)。ACES で 明るく なるぶん 弱める
  const ADV_K = .65;
  // 霧の 色と 背景の 色は この three では 色の へんかんを しないので、見せたい 色の まま わたす
  function outCol(T, c) { return new T.Color(c).convertLinearToSRGB(); }
  // 空の ドーム: 上は 青 → 下は 白っぽい 水色。トーンを かけず 色どおりに 出す(カメラに ついていく)
  function skyDome(T) {
    if (cache.dome) return cache.dome;
    const geo = new T.SphereGeometry(100, 24, 16), n = geo.attributes.position.count;
    geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false}));
    m.renderOrder = -10; m.frustumCulled = false; m.userData.noLine = true; m.raycast = () => {};
    return (cache.dome = m);
  }
  function setSky(T, top, mid, bot) {
    const m = cache.dome; if (!m) return;
    const P = m.geometry.attributes.position, A = m.geometry.attributes.color, a = new T.Color(top), b = new T.Color(mid), c = new T.Color(bot), t = new T.Color();
    const ss = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) / 100;
      if (y > .22) t.copy(b).lerp(a, ss((y - .22) / .7)); else t.copy(c).lerp(b, ss((y + .02) / .24));
      A.setXYZ(i, t.r, t.g, t.b);
    }
    A.needsUpdate = true; m.visible = true;
  }
  // 地面の まだら: つなぎ目の ない ゆらぎ(整数の なみを かさねる)。cols = [こい, ふつう, うすい]
  function mottle(T, cols, N = 256, seed = 1) {
    const k = 'mot|' + cols.join() + N + seed; if (cache[k]) return cache[k];
    const C = cols.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)), d = new Uint8Array(N * N * 4), P = [];   // sRGB の まま まぜる
    let sd = seed * 9301 + 49297; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 9; i++) P.push([1 + Math.floor(r() * 5), 1 + Math.floor(r() * 5), r() * 6.28, r() * 6.28, .5 + r()]);
    const tmp = {r: 0, g: 0, b: 0}, mix = (A, B, f) => { tmp.r = A[0] + (B[0] - A[0]) * f; tmp.g = A[1] + (B[1] - A[1]) * f; tmp.b = A[2] + (B[2] - A[2]) * f; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0; const u = x / N * 6.283, w = y / N * 6.283;
      for (const [a, b, p, q, m] of P) v += m * Math.sin(a * u + p) * Math.cos(b * w + q);
      v += .35 * Math.sin(u * 11 + w * 7) * Math.sin(w * 13 - u * 3);   // こまかい ゆらぎ
      const f = Math.max(0, Math.min(1, .5 + v * .16));
      if (f < .5) mix(C[0], C[1], f * 2); else mix(C[1], C[2], (f - .5) * 2);
      const i = (y * N + x) * 4, n = (r() - .5) * .03;
      d[i] = 255 * Math.max(0, Math.min(1, tmp.r + n)); d[i + 1] = 255 * Math.max(0, Math.min(1, tmp.g + n)); d[i + 2] = 255 * Math.max(0, Math.min(1, tmp.b + n)); d[i + 3] = 255;
    }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return (cache[k] = t);
  }
  // みち の ふち: よこに ぼかす(まんなか 1、はし 0)。こまかい つぶも まぜる
  function edgeTex(T) {
    if (cache.edge) return cache.edge;
    const W = 64, H = 64, d = new Uint8Array(W * H * 4); let sd = 7; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = Math.abs(x / (W - 1) - .5) * 2 + (r() - .5) * .18, a = Math.max(0, Math.min(1, (1 - u) / .45)), i = (y * W + x) * 4, n = 225 + r() * 30;
      d[i] = n; d[i + 1] = n; d[i + 2] = n; d[i + 3] = Math.round(255 * a * a * (3 - 2 * a));
    }
    const t = new T.DataTexture(d, W, H, T.RGBAFormat); t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return (cache.edge = t);
  }
  // かげを おとす・うける。ゆか・すけるもの・光るものは うけるだけ / なにも しない
  function shade(root) {
    root.traverse(o => {
      if (!o.isMesh || o.userData.sh) return; o.userData.sh = 1;
      if (o.userData.outline) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.isMeshBasicMaterial || m.isSpriteMaterial || m.isPointsMaterial) return;
      const gt = o.geometry && o.geometry.type || '', flatG = /Circle|Plane|Ring/.test(gt) || o.userData.flat;
      o.receiveShadow = true;
      o.castShadow = !flatG && !(m.transparent && m.opacity < .9) && !o.userData.noCast;
    });
  }
  const phase = (h) => h >= 5 && h < 9 ? 0 : h >= 9 && h < 16 ? 1 : h >= 16 && h < 19 ? 2 : 3;
  g.Look = {grad, toonify, outline, glow, glowTex, SKY, phase, SUN, DAY, ROOM, ADV_K, skyDome, setSky, outCol, mottle, edgeTex, shade};
})(typeof window !== 'undefined' ? window : globalThis);
