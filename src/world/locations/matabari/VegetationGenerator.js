import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

export function buildTrees(group, materials, solids, ox, oz) {
  const spots = [[52, -20], [52, 20], [100, -20], [100, 20]];
  for (let x = 40; x <= 210; x += 12) spots.push([x, -53], [x, 82]);
  for (let z = -44; z <= 44; z += 11) spots.push([214, z], [128, z]);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 4, 7), materials.trunk, spots.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.6, 1), materials.foliage, spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z], i) => {
    trunks.setMatrixAt(i, m.makeTranslation(ox + x, 2, oz + z));
    crowns.setMatrixAt(i, m.makeTranslation(ox + x, 5.2 + (i % 3) * 0.4, oz + z));
    solids.push({ x: ox + x, y: 2, z: oz + z, hx: 0.35, hy: 2, hz: 0.35 });
  });
  trunks.castShadow = crowns.castShadow = true;
  group.add(trunks, crowns);
}
