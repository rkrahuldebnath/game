import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { mergeGeometries } from "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/utils/BufferGeometryUtils.js";

// Collects geometry per material, then merges it into one draw call each.
export class Builder {
  constructor() { this.parts = new Map(); this.solids = []; }

  add(material, geometry, x, y, z, ry = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.rotateY(ry).translate(x, y, z);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material).push(g);
  }

  box(material, w, h, d, x, y, z, solid = false, ry = 0) {
    this.add(material, new THREE.BoxGeometry(w, h, d), x, y, z, ry);
    if (solid) this.solids.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2 });
  }

  cylinder(material, top, bottom, h, x, y, z, sides = 10) {
    this.add(material, new THREE.CylinderGeometry(top, bottom, h, sides), x, y, z);
  }

  finish(group, materials) {
    for (const [name, list] of this.parts) {
      const g = mergeGeometries(list);
      // World-space box mapping: one texture tile every 3 m, so nothing stretches.
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const flatY = Math.abs(n.getY(i)) > 0.6, alongX = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
        uv.setXY(i, (!flatY && alongX ? p.getZ(i) : p.getX(i)) / 3, (flatY ? p.getZ(i) : p.getY(i)) / 3);
      }
      const mesh = new THREE.Mesh(g, materials[name]);
      mesh.castShadow = !["paving", "asphalt", "water", "grass"].includes(name);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}
