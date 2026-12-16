/* Rebuild a GLB in memory from NAME.model.json (glTF JSON + bufferViews as plain numbers).
   Textures stay separate image files next to the JSON and load by their relative uri. */
(function (g) {
  const TYPES = {f32: Float32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array, i16: Int16Array, i8: Int8Array};
  function toGLB(model) {
    const gltf = JSON.parse(JSON.stringify(model.gltf));
    const parts = []; let off = 0;
    model.views.forEach((v, i) => {
      const bv = gltf.bufferViews[i];
      let bytes;
      if (v) { const T = TYPES[v.type]; bytes = new Uint8Array(new T(v.data).buffer); }
      else bytes = new Uint8Array(4); // view of an image that is now a separate file: keep a tiny placeholder
      bv.byteOffset = off; bv.byteLength = bytes.length; bv.buffer = 0;
      parts.push(bytes); off += bytes.length;
      const pad = (4 - off % 4) % 4; if (pad) { parts.push(new Uint8Array(pad)); off += pad; }
    });
    gltf.buffers = [{byteLength: off}];
    let json = new TextEncoder().encode(JSON.stringify(gltf));
    const jpad = (4 - json.length % 4) % 4;
    if (jpad) { const j2 = new Uint8Array(json.length + jpad).fill(0x20); j2.set(json); json = j2; }
    const total = 12 + 8 + json.length + 8 + off;
    const out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, json.length, true); dv.setUint32(16, 0x4E4F534A, true); out.set(json, 20);
    let p = 20 + json.length;
    dv.setUint32(p, off, true); dv.setUint32(p + 4, 0x004E4942, true); p += 8;
    for (const b of parts) { out.set(b, p); p += b.length; }
    return out.buffer;
  }
  g.DinoModel = {toGLB};
})(typeof window !== 'undefined' ? window : globalThis);
