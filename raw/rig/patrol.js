/* Evaluate after game boot. Exercises the local and remote patrol vehicle factory. */
(() => {
  const a = Heat.mesh(), b = Heat.mesh();
  function check(ok, message) { if (!ok) throw Error(message); }
  let triangles = 0;
  try {
    check(a.userData.L.length === 2, 'missing emergency lights');
    a.userData.L[0].visible = false;
    check(b.userData.L[0].visible && a.userData.L[1].visible, 'shared light state');
    for (const [i, m] of a.children.entries()) {
      const g = m.geometry;
      check(g === b.children[i].geometry && g.userData.shared, 'geometry lifetime');
      check(m.material === b.children[i].material, 'material duplication');
      for (const attr of Object.values(g.attributes)) {
        check(attr.count === g.attributes.position.count && attr.array.every(Number.isFinite), 'invalid vertex data');
      }
      triangles += g.index.count / 3;
    }
    check(a.children.length <= 4 && triangles <= 1250, 'patrol render budget');
    return { triangles, meshes: a.children.length };
  } finally {
    disposeTree(a); disposeTree(b);
  }
})();
