// もりの そざい(forest/*.js、00GameDevs, MIT)を ゲームの three r147 で つかう つなぎ。
// - 1つの かたちを たくさん ならべる(InstancedMesh)ので かるい
// - きり(fog)と 朝・夜の くらさ(uDim)に あわせる
// - 風の ゆれ(uTime)は tick(dt) で すすめる
(function (g) {
  const cache = {}, timed = new Set(), stats = {};
  let dimVal = null;
  const PAT = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);';

  // え(ShaderMaterial)を たくさん ならべても きりの中でも うごくように 書きかえる
  function patch(T, m) {
    if (!m || m.userData.fkPatched !== undefined) return m.userData.fkPatched;
    if (m.isShaderMaterial) {
      const vs = m.vertexShader, fs = m.fragmentShader;
      if (vs.indexOf(PAT) < 0 || vs.indexOf('void main(){') < 0 || fs.indexOf('#include <tonemapping_fragment>') < 0) { m.userData.fkPatched = false; return false; }
      m.vertexShader = '#include <fog_pars_vertex>\n' + vs
        .replace('void main(){', 'void main(){mat4 iM=mat4(1.0);\n#ifdef USE_INSTANCING\niM=instanceMatrix;\n#endif\n')
        .split('mat3(modelMatrix)').join('mat3(modelMatrix*iM)')
        .split('windAt(plantRoot,').join('windAt(plantRoot+iM[3].xz,')
        .replace(PAT, 'vec4 fkMv=modelViewMatrix*(iM*vec4(p,1.0));gl_Position=projectionMatrix*fkMv;\n#ifdef USE_FOG\nvFogDepth=-fkMv.z;\n#endif\n');
      m.fragmentShader = 'uniform vec3 uDim;\n#include <fog_pars_fragment>\n' + fs
        .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb*=uDim;\n#include <tonemapping_fragment>')
        .replace('#include <encodings_fragment>', '#include <encodings_fragment>\n#include <fog_fragment>');
      if (!dimVal) dimVal = new T.Color(1, 1, 1);
      Object.assign(m.uniforms, T.UniformsUtils.clone(T.UniformsLib.fog));
      m.uniforms.uDim = {value: dimVal};
      m.fog = true; m.needsUpdate = true;
      if (m.uniforms.uTime) timed.add(m);
      m.userData.fkPatched = true; return true;
    }
    m.userData.fkPatched = !!m.isMeshStandardMaterial;   // ふつうの ざいしつは そのまま ならべられる
    return m.userData.fkPatched;
  }

  // そざいを 1こ つくって、ならべる ための 部品に わける(いちどだけ)
  function proto(T, id) {
    if (id in cache) return cache[id];
    const K = g.ForestKit && g.ForestKit[id];
    if (!K) return (cache[id] = null);
    const CM = T.ColorManagement, old = CM ? CM.legacyMode : undefined;
    let a = null;
    try { if (CM) CM.legacyMode = false; a = K.createGameObject(); }   // 作った人と おなじ 色で
    catch (e) { console.error('forest', id, e); a = null; }
    finally { if (CM) CM.legacyMode = old; }
    if (!a) return (cache[id] = null);
    const grp = a.group || a, parts = [];
    grp.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(grp);
    grp.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible !== false && patch(T, o.material)) parts.push({geo: o.geometry, mat: o.material, m: o.matrixWorld.clone()}); });
    return (cache[id] = parts.length ? {parts, yMin: box.min.y, size: box.getSize(new T.Vector3())} : null);
  }

  // list: [[x, z, かたむき(ry), 大きさ, たての大きさ(なくても よい), y(なくても よい)], ...]
  function place(T, id, list) {
    const P = proto(T, id);
    if (!P || !list.length) return null;
    const out = new T.Group(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), V = new T.Vector3(), W = new T.Matrix4();
    P.parts.forEach(pt => {
      const im = new T.InstancedMesh(pt.geo, pt.mat, list.length);
      list.forEach(([x, z, ry, s, sy, y], i) => {
        const k = sy || 1;
        Q.setFromEuler(E.set(0, ry || 0, 0)); S.set(s, s * k, s); V.set(x, (y || 0) - P.yMin * s * k, z);
        M.compose(V, Q, S); W.multiplyMatrices(M, pt.m); im.setMatrixAt(i, W);
      });
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false; im.userData.noLine = true; im.userData.forest = true;
      out.add(im);
    });
    stats[id] = {n: list.length, tris: Math.round(P.parts.reduce((t, pt) => t + (pt.geo.index ? pt.geo.index.count : pt.geo.attributes.position.count) / 3, 0) * list.length)};
    return out;
  }

  function tick(dt) { timed.forEach(m => { const u = m.uniforms.uTime; u.value = (u.value + dt) % 3600; }); }
  function dim(c) { if (!dimVal && g.THREE) dimVal = new g.THREE.Color(1, 1, 1); if (dimVal) dimVal.copy(c); }
  const has = (ids) => !!g.ForestKit && ids.every(id => g.ForestKit[id]);
  g.ForestGlue = {place, tick, dim, has, proto, stats};
})(typeof window !== 'undefined' ? window : globalThis);
