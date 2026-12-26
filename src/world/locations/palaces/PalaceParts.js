import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

// Local coordinates: d = metres west of the road node, s = metres south.
export function frame(b, origin) {
  return {
    box: (m, depth, h, width, d, y, s, solid) => b.box(m, depth, h, width, origin.x - d, y, origin.z + s, solid),
    cyl: (m, top, bottom, h, d, y, s, sides) => b.cylinder(m, top, bottom, h, origin.x - d, y, origin.z + s, sides),
    add: (m, g, d, y, s, ry) => b.add(m, g, origin.x - d, y, origin.z + s, ry),
    dome(d, y, s, r) {
      this.cyl("wall", r, r, r * 0.9, d, y + r * 0.45, s, 12);
      this.add("marble", new THREE.SphereGeometry(r * 1.05, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), d, y + r * 0.9, s);
      this.cyl("gold", 0, r * 0.14, r * 0.9, d, y + r * 2.55, s, 6);
    },
    // A building block with arched windows on the east (front) and west faces.
    block(d, s, depth, width, height, base = 0, wall = "wall") {
      this.box(wall, depth, height, width, d, base + height / 2, s, true);
      this.box("marble", depth + 0.8, 0.45, width + 0.8, d, base + height, s);
      this.box("wall", depth, 0.8, width, d, base + height + 0.6, s);
      const count = Math.floor(width / 3.4), gap = width / count;
      for (let floor = 0; floor + 4 <= height; floor += 4.5) for (let i = 0; i < count; i++) for (const face of [-1, 1]) {
        const wd = d + face * (depth / 2 + 0.03), ws = s - width / 2 + gap * (i + 0.5);
        this.box("dark", 0.1, 1.9, 1.4, wd, base + floor + 1.65, ws);
        this.add("dark", new THREE.CircleGeometry(0.7, 10, 0, Math.PI), wd - face * -0.06, base + floor + 2.6, ws, face < 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    }
  };
}

export function palms(group, materials, solids, spots) {
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.3, 7, 7), materials.trunk, spots.length);
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1).scale(2.4, 0.8, 2.4), materials.foliage, spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z], i) => {
    trunks.setMatrixAt(i, m.makeTranslation(x, 3.5, z));
    crowns.setMatrixAt(i, m.makeTranslation(x, 7.2, z));
    solids.push({ x, y: 3.5, z, hx: 0.25, hy: 3.5, hz: 0.25 });
  });
  trunks.castShadow = crowns.castShadow = true;
  group.add(trunks, crowns);
}
