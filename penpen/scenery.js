/* A model is loaded once and sized from its bounds. The caller can keep its own fallback until it loads. */
(function (g) {
  const models = new Map();
  function load(T, name) {
    if (!models.has(name)) {
      models.set(name, new Promise((resolve, reject) => {
        // まず scenery/NAME.glb.json(GLBをbase64にしたもの。アーティファクトでも読める)、だめなら .glb
        const done = ({scene}) => {
          if (name.startsWith('flower_') || name === 'lily_small') {
            scene.traverse(object => {
              if (!object.isMesh) return;
              for (const material of [].concat(object.material)) {
                material.metalness = 0;
                material.roughness = .85;
              }
            });
          }
          resolve(scene);
        };
        const glb = () => new T.GLTFLoader().load('scenery/' + name + '.glb', done, undefined, reject);
        if (typeof fetch !== 'function' || typeof atob !== 'function') { glb(); return; }
        fetch('scenery/' + name + '.glb.json').then(r => { if (!r.ok) throw new Error('no json'); return r.json(); })
          .then(j => { const bin = atob(j.glb), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            new T.GLTFLoader().parse(u.buffer, 'scenery/', done, reject); })
          .catch(glb);
      }).catch(error => {
        models.delete(name);
        console.warn('Could not load scenery: ' + name, error);
        return null;
      }));
    }
    return models.get(name);
  }

  async function place(T, name, parent, {height, width, x = 0, y = 0, z = 0, yaw = 0}) {
    const source = await load(T, name);
    if (!source) return null;
    const model = source.clone(true);
    const bounds = new T.Box3().setFromObject(model);
    if (bounds.isEmpty()) return null;
    const size = bounds.getSize(new T.Vector3());
    const scale = width ? width / size.x : height / size.y;
    if (!Number.isFinite(scale)) return null;
    const center = bounds.getCenter(new T.Vector3());
    const pivot = new T.Group();
    pivot.name = name;
    pivot.position.set(x, y, z);
    pivot.rotation.y = yaw;
    pivot.scale.setScalar(scale);
    model.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
    pivot.add(model);
    parent.add(pivot);
    return pivot;
  }

  g.Scenery = {place};
})(window);
