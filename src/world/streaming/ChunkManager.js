import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { CHUNK } from "../WorldConfig.js";
import { noise } from "../terrain/Heightmap.js";

const N = 20, VIEW = 3;
export class ChunkManager {
  constructor(RAPIER, world, scene, network) {
    Object.assign(this, { RAPIER, world, scene, network, chunks: new Map() });
    this.ground = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
    this.paint = new Map();
  }

  mesh(vertices, indices, material, colors) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    if (colors) g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  build(cx, cz) {
    const v = [], c = [], index = [], color = new THREE.Color();
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = (cx + i / N) * CHUNK, z = (cz + j / N) * CHUNK, y = this.network.height(x, z);
      v.push(x, y, z);
      color.set(y > 30 ? 0x3f5f3c : y > 10 ? 0x4f7342 : noise(x / 90, z / 90) > 0.55 ? 0x87934c : 0x64834b);
      c.push(color.r, color.g, color.b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + N + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const chunk = { cx, cz, meshes: [this.mesh(v, index, this.ground, c)], solid: [[v, index, 0.7]], colliders: [] };
    for (const road of this.network.roads) {
      const rv = [], ri = [], left = this.network.lane(road, true), h = road.width / 2;
      road.points.forEach((p, k) => {
        const q = road.points[k + 1];
        if (!q || Math.floor(p.x / CHUNK) !== cx || Math.floor(p.z / CHUNK) !== cz) return;
        // Edge offsets come from the lane normals, so neighbouring segments share their edges.
        const s = rv.length / 3;
        for (const [pt, l] of [[p, left[k]], [q, left[k + 1]]]) {
          const ox = ((l.x - pt.x) / road.width) * 4 * h, oz = ((l.z - pt.z) / road.width) * 4 * h;
          rv.push(pt.x + ox, pt.y + 0.03, pt.z + oz, pt.x - ox, pt.y + 0.03, pt.z - oz);
        }
        ri.push(s, s + 1, s + 2, s + 2, s + 1, s + 3);
      });
      if (!ri.length) continue;
      if (!this.paint.has(road.type)) this.paint.set(road.type, new THREE.MeshStandardMaterial({
        color: road.color, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
      chunk.meshes.push(this.mesh(rv, ri, this.paint.get(road.type)));
      chunk.solid.push([rv, ri, road.friction]);
    }
    return chunk;
  }

  // Loads at most `budget` chunks per call; physics exists only near the car.
  update(position, budget = 1) {
    const px = Math.floor(position.x / CHUNK), pz = Math.floor(position.z / CHUNK);
    for (let r = 0; r <= VIEW; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
      const key = `${px + i},${pz + j}`;
      if (budget > 0 && Math.max(Math.abs(i), Math.abs(j)) === r && !this.chunks.has(key)) {
        this.chunks.set(key, this.build(px + i, pz + j));
        budget--;
      }
    }
    for (const [key, chunk] of this.chunks) {
      const d = Math.max(Math.abs(chunk.cx - px), Math.abs(chunk.cz - pz));
      if (d <= 1 && !chunk.colliders.length) chunk.colliders = chunk.solid.map(([v, i, friction]) =>
        this.world.createCollider(this.RAPIER.ColliderDesc.trimesh(new Float32Array(v), new Uint32Array(i)).setFriction(friction)));
      if (d > 1) { chunk.colliders.forEach((col) => this.world.removeCollider(col, false)); chunk.colliders = []; }
      if (d > VIEW + 1) {
        chunk.meshes.forEach((m) => { this.scene.remove(m); m.geometry.dispose(); });
        this.chunks.delete(key);
      }
    }
  }
}
