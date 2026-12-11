/* 見た目の道具: アニメっぽい影(トゥーン)、ふちの線、ふんわり光、朝・昼・夕方・夜の光。
   ぜんぶ three.js の中だけで作る(外の素材なし)。かるくする時は ふちの線を出さない。 */
(function (g) {
  const cache = {};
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
      emissiveMap: m.emissiveMap || null, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite, alphaTest: m.alphaTest});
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
    {name: 'あさ', bg: '#f7dcc0', fog: '#f1dcc6', near: 18, far: 50, hs: '#ffe9cc', hg: '#a3b487', hi: .95, sc: '#ffd2a0', si: .8, sp: [14, 6, 10], night: 0},
    {name: 'ひる', bg: '#bfe3ee', fog: '#cfe5e6', near: 20, far: 56, hs: '#fff6e0', hg: '#b9c98b', hi: .95, sc: '#fff0cf', si: .9, sp: [6, 12, 8], night: 0},
    {name: 'ゆうがた', bg: '#f3b48b', fog: '#e8b597', near: 16, far: 46, hs: '#ffcfa3', hg: '#8f7a6a', hi: .8, sc: '#ff9a5c', si: .8, sp: [-14, 5, 6], night: .25},
    {name: 'よる', bg: '#1f2a48', fog: '#2a3858', near: 10, far: 36, hs: '#8195cf', hg: '#2c3442', hi: .55, sc: '#a9c2ff', si: .32, sp: [-6, 10, -8], night: 1}
  ];
  const phase = (h) => h >= 5 && h < 9 ? 0 : h >= 9 && h < 16 ? 1 : h >= 16 && h < 19 ? 2 : 3;
  g.Look = {grad, toonify, outline, glow, glowTex, SKY, phase};
})(typeof window !== 'undefined' ? window : globalThis);
