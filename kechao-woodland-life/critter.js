/* キャラの体。chara.model が無い時は仮キャラ(丸い子)を組み立てる。
   ある時は Tripo などで作った GLB(または model.json)を読んで、大きさ・足元・向きをそろえる。
   骨と動き(clip)が入っていれば名前で使い分け、無ければ全体をはずませる動きでうごかす。 */
(function (g) {
  const CLIP_NAMES = {
    idle: /idle|stand|wait|breath/i, walk: /walk/i, run: /run|dash/i, eat: /eat|bite|chew/i,
    sleep: /sleep|lie|rest/i, happy: /happy|jump|cheer|joy|dance/i, poke: /poke|react|surprise/i,
    attack: /attack|punch|slash|kick|strike|cast|magic/i, hurt: /hurt|damage|hit/i, dodge: /dodge|roll|evade/i
  };

  function make(T, chara) {
    const root = new T.Group();      // 位置と向き(歩くのはこれ)
    const motion = new T.Group();    // はずむ・つぶれる・かたむく
    root.add(motion);
    const api = {
      root, motion, hit: [], state: 'idle', act: null, actT: 0, actDur: 0, stage: 2, model: null,
      mixer: null, clips: {}, playing: null, blinkT: 2, blink: 0, face: 'open', mouth: 0, t: 0
    };
    const color = new T.Color(chara.color || '#7fcfb4');

    // ---- 仮キャラ ----
    function placeholder() {
      const g2 = new T.Group();
      const std = (c, r = .72) => new T.MeshStandardMaterial({color: c, roughness: r, metalness: 0});
      const light = color.clone().lerp(new T.Color('#ffffff'), .6);
      const dark = color.clone().multiplyScalar(.82);
      const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
        const m = new T.Mesh(new T.SphereGeometry(r, 28, 20), mat);
        m.position.set(x, y, z); m.scale.set(sx, sy, sz); g2.add(m); return m;
      };
      const body = ball(.5, std(color), 0, .5, 0, 1, .95, .9);
      const belly = ball(.36, std(light), 0, .4, .16, 1, 1, .9);
      const ears = [-1, 1].map(s => { const e = ball(.13, std(color), s * .28, .9, 0, 1, 1.25, .8); e.rotation.z = -s * .45; return e; });
      const arms = [-1, 1].map(s => ball(.1, std(dark), s * .47, .42, .1, .8, .7, .7));
      const feet = [-1, 1].map(s => ball(.13, std(dark), s * .18, .06, .1, 1, .55, 1.3));
      ball(.1, std(color), 0, .3, -.45);
      const eyeMat = std('#2a1d18', .25);
      const eyes = [-1, 1].map(s => {
        const e = new T.Group(); e.position.set(s * .17, .6, .405); g2.add(e);
        const ball2 = new T.Mesh(new T.SphereGeometry(.075, 20, 14), eyeMat); ball2.scale.set(1, 1.15, .6); e.add(ball2);
        const hl = new T.Mesh(new T.SphereGeometry(.024, 10, 8), new T.MeshBasicMaterial({color: '#ffffff'}));
        hl.position.set(.022, .032, .04); e.add(hl);
        // にっこり目(^ ^)
        const arc = new T.Mesh(new T.TorusGeometry(.055, .014, 8, 16, Math.PI), eyeMat);
        arc.position.set(0, -.02, .03); arc.visible = false; e.add(arc);
        return {g: e, ball: ball2, hl, arc};
      });
      const cheekMat = new T.MeshBasicMaterial({color: '#ff9eb5', transparent: true, opacity: .55, depthWrite: false});
      [-1, 1].forEach(s => {
        const c = new T.Mesh(new T.CircleGeometry(.065, 20), cheekMat);
        c.position.set(s * .3, .5, .375); c.lookAt(s * .9, .5, 1.2); g2.add(c);
      });
      const mouth = new T.Mesh(new T.SphereGeometry(.05, 16, 10), std('#6b2a2a', .5));
      mouth.position.set(0, .5, .476); mouth.scale.set(1, .3, .45); g2.add(mouth);
      api.hit.push(body, belly, ...ears, ...arms, ...feet);
      api.parts = {body, ears, arms, feet, eyes, mouth};
      motion.add(g2);
      return Promise.resolve();
    }

    // タブレットの絵のメモリを守る: 大きすぎる絵は 読みこむ時に ちぢめる(Safari は ぜんぶで 150MB くらいが 上限)
    function shrinkMaps(m, max) {
      if (typeof document === 'undefined' || !document.createElement) return;
      ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].forEach(k => {
        const tx = m[k], im = tx && tx.image; if (!im || !(im.width > max || im.height > max)) return;
        const sc = max / Math.max(im.width, im.height), cv = document.createElement('canvas');
        if (!cv.getContext) return;
        cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
        const cx = cv.getContext('2d'); if (!cx) return; cx.drawImage(im, 0, 0, cv.width, cv.height);
        tx.image = cv; tx.needsUpdate = true;
      });
    }
    // ---- 骨なしモデルに 骨を入れる(auto-rig) ----
    // spec.rig = {body:[x,y,z], parts:[{name, pivot:[x,y,z], parent?, box:{min,max}, out?:{c,r,pad}, soft, rest?:[rx,ry,rz]}]}
    // 座標は モデルの もとの数字(GLBの中の 頂点の位置)。box の中、かつ out の だ円の 外の 頂点が その骨に つく。
    // soft のはばで なめらかに まざる。どこにも 入らない頂点は body の骨。
    function autoRig(mesh, rig) {
      const geo = mesh.geometry, pos = geo.attributes.position, n = pos.count;
      const parts = rig.parts || [], bones = [], byName = {};
      const rootB = new T.Bone(); rootB.name = 'root'; bones.push(rootB);
      const bodyB = new T.Bone(); bodyB.name = 'body'; bodyB.position.fromArray(rig.body || [0, 0, 0]); rootB.add(bodyB); bones.push(bodyB); byName.body = bodyB;
      const abs = {body: new T.Vector3().fromArray(rig.body || [0, 0, 0])};
      parts.forEach(p => {
        const b = new T.Bone(); b.name = p.name; const par = p.parent && byName[p.parent] ? p.parent : 'body';
        const at = new T.Vector3().fromArray(p.pivot); b.position.copy(at).sub(abs[par]); byName[par].add(b);
        abs[p.name] = at; byName[p.name] = b; bones.push(b); if (p.swing) b.userData.swing = p.swing;   // ゆれの 大きさ(k)と かたむき(add)
      });
      const idx = new Uint16Array(n * 4), wts = new Float32Array(n * 4), v = new T.Vector3();
      const clamp = (x) => Math.max(0, Math.min(1, x));
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i);
        const ws = [];
        parts.forEach((p, k) => {
          const sf = p.soft || .02; let w = 1;
          if (p.box) for (let a = 0; a < 3; a++) {
            const c = 'xyz'[a], lo = p.box.min[a], hi = p.box.max[a];
            if (lo != null) w = Math.min(w, clamp((v[c] - lo) / sf)); if (hi != null) w = Math.min(w, clamp((hi - v[c]) / sf));
          }
          if (p.out) { const c = p.out.c, r = p.out.r, dx = (v.x - c[0]) / r[0], dy = (v.y - c[1]) / r[1], dz = (v.z - c[2]) / r[2];
            const d = (Math.sqrt(dx * dx + dy * dy + dz * dz) - 1) * Math.min(r[0], r[1], r[2]); w = Math.min(w, clamp((d - (p.out.pad || 0)) / sf)); }
          if (w > 0) ws.push([k + 2, w]);
        });
        ws.sort((a, b) => b[1] - a[1]); const top = ws.slice(0, 3); let sum = top.reduce((a, b) => a + b[1], 0);
        if (sum > 1) { top.forEach(q => { q[1] /= sum; }); sum = 1; }
        top.push([1, 1 - sum]);
        top.forEach((q, j) => { idx[i * 4 + j] = q[0]; wts[i * 4 + j] = q[1]; });
      }
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4));
      geo.setAttribute('skinWeight', new T.Float32BufferAttribute(wts, 4));
      const sk = new T.SkinnedMesh(geo, mesh.material); sk.name = mesh.name;
      sk.position.copy(mesh.position); sk.quaternion.copy(mesh.quaternion); sk.scale.copy(mesh.scale);
      const par = mesh.parent; par.add(sk); par.remove(mesh);
      sk.add(rootB); sk.updateMatrixWorld(true);
      sk.bind(new T.Skeleton(bones));
      parts.forEach(p => { if (p.rest) byName[p.name].quaternion.setFromEuler(new T.Euler(p.rest[0], p.rest[1], p.rest[2])); });   // ふだんの ポーズ(手を下ろす など)
      bones.forEach(b => { b.userData.rest = b.quaternion.clone(); });
      api.bones = byName; api.rigged = true;
      return sk;
    }
    // 骨の うごき(手・足・はね・しっぽ など、名前で きまる)
    const eul = new T.Euler(), qq = new T.Quaternion();
    function poseBone(name, rx, ry, rz) { const b = api.bones && api.bones[name]; if (!b) return; const sw = b.userData.swing; if (sw) { const k = sw.k == null ? 1 : sw.k, d = sw.add || [0, 0, 0]; rx = rx * k + d[0]; ry = ry * k + d[1]; rz = rz * k + d[2]; } qq.setFromEuler(eul.set(rx, ry, rz)); b.quaternion.copy(b.userData.rest).multiply(qq); }
    function rigPose(st, act, p, t) {
      const B = api.bones; if (!B) return;
      let aL = [0, 0, 0], aR = [0, 0, 0], lL = 0, lR = 0, flap = .15 * Math.sin(t * 3), wob = .08 * Math.sin(t * 2.1), tail = .25 * Math.sin(t * 2.6), body = [0, 0, 0];
      if (st === 'idle') { aL = [0, 0, -.08 * Math.sin(t * 2.2)]; aR = [0, 0, .08 * Math.sin(t * 2.2)]; }
      else if (st === 'sit') { lL = lR = -.85; flap *= .35; tail *= .25; }
      else if (st === 'walk' || st === 'run') {
        const f = st === 'run' ? 14 : 9, k = Math.sin(t * f), A = st === 'run' ? .75 : .5;
        lL = k * A; lR = -k * A; aL = [-k * A * .8, 0, 0]; aR = [k * A * .8, 0, 0];
        flap = .5 * Math.sin(t * f * 1.5); wob = .2 * Math.sin(t * f); tail = .5 * Math.sin(t * f);
      } else if (st === 'eat') { const k = Math.sin(t * 12); aL = [-1.1 + .15 * k, 0, .35]; aR = [-1.1 + .15 * k, 0, -.35]; body = [.12 + .05 * k, 0, 0]; }
      else if (st === 'sleep') { aL = [-.45, 0, .2]; aR = [-.45, 0, -.2]; lL = lR = -.75; flap = 0; wob = .03 * Math.sin(t); tail = 0; }   // まるくなって ねる
      if (act) {
        const q = Math.sin(p * Math.PI);
        if (act === 'happy' || act === 'spin') { const w = Math.sin(t * 22) * .35; aL = [0, 0, -1.9 * q + w]; aR = [0, 0, 1.9 * q - w]; flap = Math.sin(t * 30) * .8; wob = .4 * Math.sin(t * 15); }
        else if (act === 'pet') { aL = [0, 0, -.6 * q]; aR = [0, 0, .6 * q]; flap = .4 * Math.sin(t * 8); }
        else if (act === 'attack') { const s2 = Math.sin(Math.min(1, p * 1.6) * Math.PI); aR = [-2.2 * s2, 0, .3 * s2]; aL = [.4 * s2, 0, -.2 * s2]; body = [.1 * s2, -.25 * s2, 0]; }
        else if (act === 'hurt') { aL = [0, 0, -1.1 * q]; aR = [0, 0, 1.1 * q]; }
        else if (act === 'dodge') { aL = [-1.3 * q, 0, .5 * q]; aR = [-1.3 * q, 0, -.5 * q]; lL = lR = -.8 * q; }
        else if (act === 'surprise' || act === 'poke') { aL = [0, 0, -1.2 * q]; aR = [0, 0, 1.2 * q]; }
        else if (act === 'no') { aL = [-.6, 0, .5]; aR = [-.6, 0, -.5]; }
        else if (act === 'yawn') { aL = [0, 0, -1.4 * q]; aR = [0, 0, 1.4 * q]; }
      }
      poseBone('armL', ...aL); poseBone('armR', ...aR); poseBone('legL', lL, 0, 0); poseBone('legR', lR, 0, 0);
      poseBone('wingL', 0, -flap, 0); poseBone('wingR', 0, flap, 0); poseBone('top', wob, 0, wob * .6); poseBone('tail', 0, tail, 0);
      poseBone('body', ...body);
    }

    // ---- 絵に描いてある顔の 表情(Tripoモデル用) ----
    // tools/face/bake.py が作った <id>.face.json を読み、顔の上に うすい「顔シール」を かさねる。
    // シールの絵は 元の顔そのもの。目や口を かえる時だけ、その所を まわりの色で 消してから 線を かく。
    function buildFace(F, sc, rig) {
      if (typeof document === 'undefined' || !document.createElement || typeof Image === 'undefined' || !F.inv) return;
      const cv = document.createElement('canvas'); if (!cv.getContext) return;
      const cx = cv.getContext('2d'); if (!cx) return;
      cv.width = F.w; cv.height = F.h;
      // 顔の ある メッシュ(いちばん 大きい 絵を もつもの)
      let mesh = null; sc.traverse(o => { if (o.isMesh && !o.userData.outline && o.material && o.material.map && !mesh) mesh = o; });
      if (!mesh) return;
      // モデルの 絵の 1こ1こが「表情の絵の どこか」を もつ 表(bake.py が つくる)
      let bytes;
      try {
        const bin = atob(F.inv); bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } catch (e) { console.warn('face inv', e); return; }
      if (!bytes) return;
      const TS = F.ts, invData = new Uint8Array(TS * TS * 4);
      for (let i = 0; i + 6 <= bytes.length;) {   // 行・はじめ・長さ のあとに x,y が ならぶ
        const r = bytes[i] | (bytes[i + 1] << 8), a = bytes[i + 2] | (bytes[i + 3] << 8), L = bytes[i + 4] | (bytes[i + 5] << 8); i += 6;
        for (let j = 0; j < L; j++, i += 2) { const k = (r * TS + a + j) * 4; invData[k] = bytes[i]; invData[k + 1] = bytes[i + 1]; invData[k + 3] = 255; }
      }
      const inv = new T.DataTexture(invData, TS, TS, T.RGBAFormat); inv.magFilter = inv.minFilter = T.LinearFilter; inv.generateMipmaps = false; inv.flipY = false; inv.needsUpdate = true;
      // 目や口の もりあがり(形の でこぼこ)を 線の顔の時だけ 消す: 顔の所の 向きを 大きく ならした smoothN を もたせる
      let hasSm = false;
      try {
        const geo = mesh.geometry, pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
        if (geo.attributes.smoothN) hasSm = true;
        else if (pa && na && ua) {
          const n = pa.count; geo.computeBoundingBox(); const bb = geo.boundingBox;
          const H = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z), R = H * .16, cs = R / 2;
          const G = Math.ceil(H / cs) + 3, cl = (v, mn) => Math.min(G - 1, Math.max(0, Math.floor((v - mn) / cs) + 1));
          const sum = new Float32Array(G * G * G * 3), sm = new Float32Array(n * 3), id = new Int32Array(n * 3);
          for (let i = 0; i < n; i++) {
            const a = cl(pa.getX(i), bb.min.x), b = cl(pa.getY(i), bb.min.y), c = cl(pa.getZ(i), bb.min.z), q = ((a * G + b) * G + c) * 3;
            id[i * 3] = a; id[i * 3 + 1] = b; id[i * 3 + 2] = c;
            sum[q] += na.getX(i); sum[q + 1] += na.getY(i); sum[q + 2] += na.getZ(i);
          }
          for (let i = 0; i < n; i++) {
            let x = na.getX(i), y = na.getY(i), z = na.getZ(i);
            const tu = Math.min(TS - 1, Math.max(0, Math.floor((ua.getX(i) % 1 + 1) % 1 * TS))), tv = Math.min(TS - 1, Math.max(0, Math.floor((ua.getY(i) % 1 + 1) % 1 * TS)));
            if (invData[(tv * TS + tu) * 4 + 3]) {   // 顔の所だけ まわりと ならす
              let sx = 0, sy = 0, sz = 0; const px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
              for (let a = Math.max(0, id[i * 3] - 2); a <= Math.min(G - 1, id[i * 3] + 2); a++)
                for (let b = Math.max(0, id[i * 3 + 1] - 2); b <= Math.min(G - 1, id[i * 3 + 1] + 2); b++)
                  for (let c = Math.max(0, id[i * 3 + 2] - 2); c <= Math.min(G - 1, id[i * 3 + 2] + 2); c++) {
                    const q = ((a * G + b) * G + c) * 3; if (!sum[q] && !sum[q + 1] && !sum[q + 2]) continue;
                    const dx = bb.min.x + (a - .5) * cs - px, dy = bb.min.y + (b - .5) * cs - py, dz = bb.min.z + (c - .5) * cs - pz;
                    const w = Math.exp(-(dx * dx + dy * dy + dz * dz) / (R * R));
                    sx += sum[q] * w; sy += sum[q + 1] * w; sz += sum[q + 2] * w;
                  }
              const L = Math.hypot(sx, sy, sz); if (L > 1e-6 && (sx * x + sy * y + sz * z) / L > .2) { x = sx / L; y = sy / L; z = sz / L; }
            }
            sm[i * 3] = x; sm[i * 3 + 1] = y; sm[i * 3 + 2] = z;
          }
          geo.setAttribute('smoothN', new T.BufferAttribute(sm, 3)); hasSm = true;
        }
      } catch (e) { console.warn('face smooth', e); hasSm = false; }
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.generateMipmaps = false; tex.minFilter = T.LinearFilter;
      const U = {faceInv: {value: inv}, faceTex: {value: tex}, faceOn: {value: 0}, faceRough: {value: F.rough}};
      // モデル自身の 材質に まぜる(光・影・つなぎ目が ずれない)。トゥーンに かわっても かけなおす
      const done = new WeakSet();
      const patch = (m) => {
        if (!m || done.has(m)) return; done.add(m);
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => {
          if (prev) prev(sh, r);
          Object.assign(sh.uniforms, U);
          sh.fragmentShader = 'uniform sampler2D faceInv;\nuniform sampler2D faceTex;\nuniform float faceOn;\nuniform float faceRough;\n' + sh.fragmentShader
            .replace('#include <map_fragment>', '#include <map_fragment>\nfloat faceA = 0.0;\n#ifdef USE_MAP\nif (faceOn > 0.5) { vec4 fiv = texture2D(faceInv, vUv); if (fiv.a > 0.5) { vec4 fc = texture2D(faceTex, vec2(fiv.r, 1.0 - fiv.g)); faceA = fc.a; diffuseColor.rgb = mix(diffuseColor.rgb, fc.rgb, fc.a); } }\n#endif')
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, faceRough, faceA);')
            .replace('#include <normal_fragment_maps>', (hasSm ? 'vec3 faceN0 = normalize(vSmN) * faceDirection;' : 'vec3 faceN0 = normal;') + '\n#include <normal_fragment_maps>\nnormal = normalize(mix(normal, faceN0, faceA));');
          if (hasSm) {
            sh.fragmentShader = 'varying vec3 vSmN;\n' + sh.fragmentShader;
            sh.vertexShader = 'attribute vec3 smoothN;\nvarying vec3 vSmN;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>',
              '#include <defaultnormal_vertex>\n{ vec3 smN0 = smoothN;\n#ifdef USE_SKINNING\nsmN0 = vec4( skinMatrix * vec4( smN0, 0.0 ) ).xyz;\n#endif\nvSmN = normalize( normalMatrix * smN0 ); }');
          }
        };
        const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
        m.customProgramCacheKey = () => (key ? key() : '') + '|kidsface' + (hasSm ? 's' : '');
        m.needsUpdate = true;
      };
      const mats = () => [].concat(mesh.material);
      mats().forEach(patch);
      const imgs = {}; let ok = false;
      { const im = new Image(); im.onload = () => { ok = true; F.key = ''; }; im.src = F.clean; imgs.clean = im; }
      const st = F.style, k2 = 2;   // 線の太さなどは 700画素の絵の ときの数字(シールの絵は その2ばい)
      const ell = (x, y, rx, ry) => { cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
      const erase = (x, y, rx, ry, top) => {
        // 消した絵は 目と口の所しか ちがわないので、四角で 大きめに かさねて よい
        const a = F.dil + 8; cx.save(); cx.beginPath(); cx.rect(x - rx - a, y - ry - a, (rx + a) * 2, top != null ? Math.max(0, top - (y - ry - a)) : (ry + a) * 2); cx.clip(); cx.drawImage(imgs.clean, 0, 0); cx.restore();
      };
      const line = (col, w) => { cx.strokeStyle = col; cx.lineWidth = w * k2; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.stroke(); };
      function draw(eyes, mouth) {
        cx.clearRect(0, 0, F.w, F.h);
        const cw = (st.cw || 24) * k2, dep = (st.dep || 10) * k2;
        F.eyes.forEach(e => {
          if (eyes === 'open') return;
          if (eyes === 'half' && st.halfFlat) {   // ドルの目は 半分だと 字に見えるので、ねむい時は ほぼ まっすぐの線
            erase(e.x, e.y, e.rx, e.ry); const y = e.y + e.ry * .1;
            cx.beginPath(); cx.moveTo(e.x - cw, y); cx.quadraticCurveTo(e.x, y + dep * .5, e.x + cw, y); line(st.eye, st.lw);
            return;
          }
          if (eyes === 'half') {
            const top = e.y - e.ry * .05; erase(e.x, e.y, e.rx, e.ry, top);
            cx.beginPath(); cx.moveTo(e.x - cw * .95, top + 2); cx.quadraticCurveTo(e.x, top - dep * .5, e.x + cw * .95, top + 2); line(st.eye, st.lw);
            return;
          }
          erase(e.x, e.y, e.rx, e.ry);
          const y = e.y + e.ry * .12;
          cx.beginPath();
          if (eyes === 'happy') { cx.moveTo(e.x - cw, y + dep * .6); cx.quadraticCurveTo(e.x, y - dep * 2.2, e.x + cw, y + dep * .6); }
          else { cx.moveTo(e.x - cw * 1.05, y - dep * .4); cx.quadraticCurveTo(e.x, y + dep * 1.9, e.x + cw * 1.05, y - dep * .4); }
          line(st.eye, st.lw * 1.3);   // 小さく 見えても つぶれない 太さ
        });
        const M = F.mouth;
        if (mouth === 'none' || st.noMouth) return;   // くちばしの子(ペンペン)は 口を かかない
        if (st.kind === 'd') {
          erase(M.x, M.y, M.rx, M.ry);
          if (mouth === 'shut') {
            const w = M.rx * .55, y = M.y - M.ry * .35;
            cx.beginPath(); cx.moveTo(M.x - w, y); cx.quadraticCurveTo(M.x, y + M.ry * .9, M.x + w, y); line(st.line, st.lw * .85);
            return;
          }
          const rx = M.rx * .62, ry = M.ry * 1.1, y = M.y + M.ry * .1;
          cx.fillStyle = st.mouth; ell(M.x, y, rx, ry); cx.fill();
          cx.save(); ell(M.x, y, rx, ry); cx.clip(); cx.fillStyle = st.inner; ell(M.x, y - ry * .15, rx * .8, ry * .72); cx.fill();
          cx.fillStyle = st.tongue; ell(M.x, y + ry * .75, rx * .75, ry * .5); cx.fill(); cx.restore();
          if (st.fangs) {
            cx.fillStyle = '#ffffff';
            [-1, 1].forEach(s => { const fx = M.x + s * rx * .5, fy = y - ry * .86; cx.beginPath(); cx.moveTo(fx - rx * .16, fy - 2); cx.lineTo(fx + rx * .16, fy - 2); cx.lineTo(fx + s * rx * .02, fy + ry * .38); cx.closePath(); cx.fill(); });
          }
          return;
        }
        // 線の口(けちゃお): 線の まんなかの下に あいた口を 足す
        const big = mouth === 'o2', rx = M.rx * (big ? 1 : .7), ry = M.ry * (big ? 1.1 : .65);
        cx.beginPath(); cx.moveTo(M.x - rx, M.y); cx.ellipse(M.x, M.y, rx, ry, 0, 0, Math.PI); cx.closePath();
        cx.fillStyle = st.inner; cx.fill(); line(st.line, st.lw * .7);
        cx.save(); cx.beginPath(); cx.moveTo(M.x - rx, M.y); cx.ellipse(M.x, M.y, rx, ry, 0, 0, Math.PI); cx.closePath(); cx.clip();
        cx.fillStyle = st.tongue; ell(M.x, M.y + ry * .95, rx * .7, ry * .5); cx.fill(); cx.restore();
      }
      F.key = '';
      api.faceSet = (eyes, mouth) => {
        if (!ok) return;
        if (st.kind === 'd' && mouth === 'o1') mouth = 'none';
        if (st.kind !== 'd' && mouth === 'shut') mouth = 'none';
        const key = eyes + '|' + mouth; if (key === F.key) return; F.key = key;
        api.faceKey = key; mats().forEach(patch);
        const on = !(eyes === 'open' && mouth === 'none');
        if (on) {
          try { draw(eyes, mouth); tex.needsUpdate = true; }
          catch (e) { console.warn('face draw', e); U.faceOn.value = 0; api.faceSet = null; return; }   // うまく かけない たんまつでは 絵の顔のまま
        }
        U.faceOn.value = on ? 1 : 0;
      };
      api.faceMesh = mesh;
    }
    function roomAsset(url, read, timeout=10000) {
      const signal=new AbortController(), timer=setTimeout(()=>signal.abort(),timeout);
      return fetch(url,{signal:signal.signal}).then(resp=>{
        if(!resp.ok)throw new Error('asset '+resp.status);
        return resp[read]();
      }).finally(()=>clearTimeout(timer));
    }
    function loadFace(spec, sc) {
      if (!spec.face) return null;
      const base = (typeof spec === 'string' ? spec : spec.src).replace(/[^/]*$/, '');
      return roomAsset(base + spec.face,'json',2200).then(F => buildFace(F, sc, spec.rig || {})).catch(e => console.warn('face', e));
    }
    // ---- 本物のモデル ----
    function loadModel(spec) {
      const src = typeof spec === 'string' ? spec : spec.src;
      const base = src.replace(/[^/]*$/, '');
      const loader = new T.GLTFLoader();
      const getBuf = /\.json$/i.test(src)
        ? roomAsset(src,'json').then(m => g.DinoModel.toGLB(m))
        : roomAsset(src,'arrayBuffer');
      return getBuf.then(buf => new Promise((ok, ng) => {
        // The glTF loader may wait on linked textures even after the model
        // bytes came through. A late callback cannot replace the fallback.
        const timer=setTimeout(()=>ng(new Error('model decode timeout')),8500);
        const result=x=>{clearTimeout(timer);ok(x);};
        const failure=e=>{clearTimeout(timer);ng(e);};
        try{loader.parse(buf,base,result,failure)}catch(e){failure(e)}
      })).then(gltf => {
        const sc = gltf.scene || gltf.scenes[0];
        if (spec.rig && !(gltf.animations && gltf.animations.length)) {
          let mesh = null; sc.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !mesh) mesh = o; });
          if (mesh) autoRig(mesh, spec.rig);
        }
        sc.traverse(o => {
          if (o.isMesh) {
            api.hit.push(o); o.frustumCulled = false;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            ms.forEach(m => { if (m && m.metalness > .3) m.metalness = .1; if (m) shrinkMaps(m, spec.maxTex || 1024); });
          }
        });
        const holder = new T.Group(); holder.add(sc);
        holder.rotation.y = (spec.yaw || 0) * Math.PI / 180;
        holder.updateMatrixWorld(true);
        const box = new T.Box3().setFromObject(holder), size = new T.Vector3(), c = new T.Vector3();
        box.getSize(size); box.getCenter(c);
        const s = (spec.height || 1) / Math.max(size.y, 1e-6);
        const fit = new T.Group(); fit.add(holder);
        holder.position.set(-c.x, -box.min.y, -c.z);
        fit.scale.setScalar(s);
        motion.add(fit);
        if (gltf.animations && gltf.animations.length) {
          api.mixer = new T.AnimationMixer(sc);
          for (const [k, re] of Object.entries(CLIP_NAMES)) {
            const clip = gltf.animations.find(a => re.test(a.name));
            if (clip) api.clips[k] = api.mixer.clipAction(clip);
          }
          if (!api.clips.idle) api.clips.idle = api.mixer.clipAction(gltf.animations[0]);
          play('idle');
        }
        api.model = gltf;
        if (spec.hat) loadHat(spec.hat, base, sc);
        return loadFace(spec, sc);
      });
    }

    // ---- はずせる ぼうし(ペンペン): 体とは べつの モデル。体の 骨に つけて いっしょに うごく ----
    // hat = {src, center, quaternion:[x,y,z,w], scale, position}(体の もとの 座標。tools 不要、数字は キャラの パックの hat_fit.json)
    api.hatOn = true;
    api.setHat = (on) => { api.hatOn = !!on; if (api.hatObj) api.hatObj.visible = api.hatOn; };
    function loadHat(h, base, sc) {
      const src = base + h.src;
      api.hatReady = fetch(src).then(r => r.json()).then(m => g.DinoModel.toGLB(m)).then(buf => new Promise((ok, ng) => new T.GLTFLoader().parse(buf, base, ok, ng))).then(gl => {
        const hs = gl.scene || gl.scenes[0], obj = new T.Group(), c = h.center || [0, 0, 0];
        hs.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.geometry.translate(-c[0], -c[1], -c[2]); [].concat(o.material).forEach(m => { if (m && m.metalness > .3) m.metalness = .1; if (m) shrinkMaps(m, 1024); }); api.hit.push(o); } });
        obj.add(hs); obj.scale.setScalar(h.scale || 1); if (h.quaternion) obj.quaternion.fromArray(h.quaternion);
        const at = new T.Vector3().fromArray(h.position || [0, 0, 0]), bone = api.bones && api.bones.body;
        if (bone) { let b = bone, off = new T.Vector3(); while (b && b.isBone) { off.add(b.position); b = b.parent; } obj.position.copy(at).sub(off); bone.add(obj); }
        else { obj.position.copy(at); sc.add(obj); }
        obj.visible = api.hatOn; api.hatObj = obj;
      }).catch(e => console.warn('hat', e));
    }

    function play(name) {
      if (!api.mixer) return false;
      const a = api.clips[name] || (name === 'run' && api.clips.walk) || null;
      if (!a) return false;
      if (api.playing === a) return true;
      a.reset().setEffectiveWeight(1).fadeIn(.2).play();
      if (name === 'happy' || name === 'poke' || name === 'attack' || name === 'hurt' || name === 'dodge') { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = false; }
      if (api.playing) api.playing.fadeOut(.2);
      api.playing = a; return true;
    }

    api.ready = chara.model ? loadModel(chara.model).catch(e => { console.warn('model', e); return placeholder(); }) : placeholder();
    api.usesClip = (name) => !!(api.mixer && (api.clips[name] || (name === 'run' && api.clips.walk)));

    api.setState = (st) => { if (api.state === st) return; api.state = st; if (!api.act) play(st === 'run' && !api.clips.run ? 'walk' : st); };
    api.doAct = (name, dur) => {
      api.act = name; api.actT = 0; api.actDur = dur || ({happy: .75, poke: .5, pet: 1.2, surprise: .6, shake: .9, no: 1.1, yawn: 1.4, spin: 1}[name] || .8);
      if (!play(name)) play(api.state);
    };
    api.setStage = (i, size) => { api.stage = i; api.root.scale.setScalar(size); };
    api.setFace = (f, m) => { api.face = f || 'open'; api.faceMouth = m || null; };   // f: open/closed/happy/half  m: o1/o2/shut
    // 横になった時に ベッドに ちょうど のる 高さと よこの ずれ(モデルの 点から いちど だけ はかる)
    api.lie = 0; let lieC = null;
    function lieFit() {
      const key = api.model || 'ph';
      if (lieC && lieC.key === key) return lieC;
      const th = 1.38, c = Math.cos(th), sn = Math.sin(th);
      const sp = motion.position.clone(), sr = motion.rotation.clone(), ss = motion.scale.clone();
      motion.position.set(0, 0, 0); motion.rotation.set(0, 0, 0); motion.scale.set(1, 1, 1); motion.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(motion.matrixWorld).invert(), M = new T.Matrix4(), v = new T.Vector3();
      let minY = Infinity, minX = Infinity, maxX = -Infinity;
      motion.traverseVisible(o => {
        const pa = o.isMesh && o.geometry && o.geometry.attributes.position; if (!pa || o.userData.noLine) return;
        M.multiplyMatrices(inv, o.matrixWorld); const step = Math.max(1, Math.floor(pa.count / 4000));
        for (let i = 0; i < pa.count; i += step) {
          v.fromBufferAttribute(pa, i).applyMatrix4(M);
          const x = v.x * c - v.y * sn, yy = v.x * sn + v.y * c;
          if (yy < minY) minY = yy; if (x < minX) minX = x; if (x > maxX) maxX = x;
        }
      });
      motion.position.copy(sp); motion.rotation.copy(sr); motion.scale.copy(ss); motion.updateMatrixWorld(true);
      lieC = {key, th, lift: isFinite(minY) ? -minY - .02 : 0, shift: isFinite(minX) ? -(minX + maxX) / 2 : 0};
      return lieC;
    }
    // ぷるっ: 減衰バネ(ζ≈0.43, ω≈23.5)で 体積をたもったまま のびちぢみ。+で のびる、-で つぶれる
    const spring = {x: 0, v: 0};
    api.boing = (v) => { spring.v += v; };

    api.update = (dt) => {
      api.t += dt; const t = api.t;
      if (api.mixer) api.mixer.update(dt);
      let y = 0, rollZ = 0, sx = 1, sy = 1, rz = 0, rx = 0, ry = 0, face = api.face, mouth = 0;
      const clip = api.usesClip(api.state);
      const st = api.state;
      if (st === 'idle') { sy = 1 + .025 * Math.sin(t * 2.2); sx = 1 - .012 * Math.sin(t * 2.2); rz = .03 * Math.sin(t * 1.3); }
      else if (st === 'sit') { sy = .91 + .015 * Math.sin(t * 2); rx = -.07; }
      else if (st === 'walk' || st === 'run') {
        const f = st === 'run' ? 14 : 9, a = st === 'run' ? .1 : .06;
        y = a * Math.abs(Math.sin(t * f)); rz = (st === 'run' ? .1 : .07) * Math.sin(t * f); rx = st === 'run' ? .12 : .04;
        sy = 1 - .04 * Math.cos(t * f * 2);
      } else if (st === 'eat') { rx = .18 + .08 * Math.sin(t * 12); mouth = .5 + .5 * Math.sin(t * 12); sy = 1 + .02 * Math.sin(t * 12); }
      else if (st === 'sleep') { const b = .03 * Math.sin(t * 1.3); sy = 1 + b; sx = 1 + b * .5; face = 'closed'; }   // ゆっくり いき(横になるのは 下の lie)
      if (clip) { y *= .3; sx = 1; sy = 1; rz *= .3; rx *= .3; }
      if (api.act) {
        api.actT += dt; const p = Math.min(1, api.actT / api.actDur), k = api.act;
        if (k === 'happy') { const q = Math.sin(p * Math.PI); y += .35 * q; sy *= p < .15 ? 1 - p * 1.6 : 1 + .08 * q; face = 'happy'; mouth = .7; }
        else if (k === 'poke') { const q = Math.exp(-p * 5) * Math.cos(p * 22); sy *= 1 - .14 * q; sx *= 1 + .1 * q; face = p < .5 ? 'closed' : 'happy'; mouth = .5; }
        else if (k === 'pet') { rz += .12 * Math.sin(p * Math.PI) * Math.sin(t * 4); face = 'happy'; sy *= 1 + .03 * Math.sin(t * 6); }
        else if (k === 'surprise') { y += .15 * Math.sin(p * Math.PI); face = 'open'; mouth = .9; sy *= 1 + .06 * Math.sin(p * Math.PI); }
        else if (k === 'shake') { ry += .25 * Math.sin(p * Math.PI * 8) * (1 - p); rx += .1; }
        else if (k === 'no') { ry += .35 * Math.sin(p * Math.PI * 6) * (1 - p * .5); face = 'closed'; }
        else if (k === 'yawn') { mouth = Math.sin(p * Math.PI) * 1.4; face = 'closed'; sy *= 1 + .05 * Math.sin(p * Math.PI); }
        else if (k === 'spin') { ry += p * Math.PI * 2; y += .12 * Math.sin(p * Math.PI); face = 'happy'; }
        else if (k === 'attack') { const q = Math.sin(Math.min(1, p * 1.6) * Math.PI); rx += .28 * q; sy *= 1 - .08 * q; sx *= 1 + .06 * q; y += .05 * q; face = 'closed'; mouth = .6 * q; }
        else if (k === 'hurt') { rx -= .3 * Math.sin(p * Math.PI); rz += .12 * Math.sin(p * Math.PI * 6) * (1 - p); face = 'closed'; mouth = .7; }
        else if (k === 'dodge') {
          // 足元が回転の中心だと、半回転したときに体が床の下へ入る。
          const turn=p*Math.PI*2,hop=Math.sin(p*Math.PI);
          sy*=1-.15*hop;rx+=turn;
          const pivot=.5*sy;
          y+=.24*hop+pivot*(1-Math.cos(turn));rollZ=-pivot*Math.sin(turn);
          face='closed';
        }
        if (p >= 1) { api.act = null; play(api.state); }
      }
      if (spring.x || spring.v) {
        const h = Math.min(dt, 1 / 30), w = 23.5; spring.v += (-w * w * spring.x - 2 * .43 * w * spring.v) * h; spring.x += spring.v * h;
        if (Math.abs(spring.x) < 1e-3 && Math.abs(spring.v) < 1e-2) { spring.x = 0; spring.v = 0; }
        const q = Math.max(-.4, Math.min(.5, spring.x)); sy *= 1 + q; sx /= Math.sqrt(1 + q);
      }
      if (api.rigged) { rigPose(st, api.act, api.act ? Math.min(1, api.actT / api.actDur) : 0, t); if (st === 'walk' || st === 'run') rz *= .5; }
      // ねる時は ベッドに 横になる(よこむきに ころん、顔は こっち)。おきる時は すっと 立つ
      const lieGoal = st === 'sleep' ? 1 : 0; let lx = 0;
      api.lie += (lieGoal - api.lie) * Math.min(1, dt * (lieGoal ? 2.4 : 5));
      if (api.lie > .002) { const L = lieFit(), k = api.lie * api.lie * (3 - 2 * api.lie); rz += L.th * k; y += L.lift * k; lx = L.shift * k; }
      motion.position.set(lx, y, rollZ); motion.scale.set(sx, sy, sx); motion.rotation.set(rx, ry, rz);
      // まばたき(仮キャラも モデルも)
      api.blinkT -= dt;
      if (api.blinkT < 0) { api.blink = .14; api.blinkT = (face === 'half' ? 1.2 : 2) + Math.random() * 3.5; }
      if (api.blink > 0) api.blink -= dt;
      const closed = face === 'closed' || ((face === 'open' || face === 'half') && api.blink > 0);
      if (api.faceSet) {
        const ey = closed ? 'closed' : face === 'happy' ? 'happy' : face === 'half' ? 'half' : 'open';
        const mo = mouth > .8 ? 'o2' : mouth > .35 ? 'o1' : (st === 'eat' || st === 'sleep' || api.faceMouth === 'shut') ? 'shut' : (api.faceMouth || 'none');
        api.faceSet(ey, mo);
      }
      // 仮キャラの顔
      const P = api.parts;
      if (P) {
        P.eyes.forEach(e => {
          e.ball.visible = face !== 'happy'; e.hl.visible = !closed && face !== 'happy'; e.arc.visible = face === 'happy';
          e.ball.scale.y = closed ? .12 : face === 'half' ? .55 : 1.15; e.ball.position.y = face === 'half' && !closed ? -.03 : 0;
        });
        P.mouth.scale.y = .3 + mouth * .9; P.mouth.scale.x = 1 + mouth * .3;
        const w = st === 'walk' || st === 'run' ? Math.sin(t * (st === 'run' ? 14 : 9)) : 0;
        const toe = st === 'sit' ? .2 : .1;
        P.feet[0].position.z = toe + w * .08; P.feet[1].position.z = toe - w * .08;
        P.arms[0].rotation.x = w * .5; P.arms[1].rotation.x = -w * .5;
        const flap = api.act === 'happy' ? Math.sin(t * 20) * .5 : 0;
        P.arms[0].rotation.z = flap; P.arms[1].rotation.z = -flap;
      }
    };
    return api;
  }
  g.Critter = {make, CLIP_NAMES};
})(typeof window !== 'undefined' ? window : globalThis);
