import { FLAT_SITES } from "../locations/palaces/SiteConfig.js";
import { NODES, LINKS, CLASSES, HOME_RADIUS } from "../WorldConfig.js";
import { naturalHeight, noise } from "../terrain/Heightmap.js";

const STEP = 6, CELL = 48, REACH = 40;
export class RoadNetwork {
  constructor() {
    this.grid = new Map();
    this.roads = LINKS.map(([from, to, type], n) => {
      const a = NODES[from], b = NODES[to];
      const length = Math.hypot(b.x - a.x, b.z - a.z), count = Math.max(2, Math.ceil(length / STEP));
      const nx = -(b.z - a.z) / length, nz = (b.x - a.x) / length;
      const points = Array.from({ length: count + 1 }, (_, i) => {
        const t = i / count;
        const bend = Math.sin(Math.PI * t) ** 2 * (noise((t * length) / 220, n * 9.3) - 0.5) * Math.min(160, length / 4);
        const x = a.x + (b.x - a.x) * t + nx * bend, z = a.z + (b.z - a.z) * t + nz * bend;
        return { x, z, y: naturalHeight(x, z) };
      });
      // Smooth the height profile with fixed ends so junctions meet and slopes stay drivable.
      for (let k = 0; k < 250; k++) for (let i = 1; i < count; i++) {
        if (Math.hypot(points[i].x, points[i].z) > HOME_RADIUS && !FLAT_SITES.some((f) => Math.hypot(points[i].x - f.x, points[i].z - f.z) < f.inner)) points[i].y = (points[i - 1].y + points[i + 1].y) / 2;
      }
      return { from, to, type, points, ...CLASSES[type] };
    });
    for (const road of this.roads) for (let i = 1; i < road.points.length; i++) {
      const segment = { a: road.points[i - 1], b: road.points[i], road };
      const key = this.key(segment.a.x, segment.a.z);
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(segment);
    }
  }

  key(x, z) { return `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; }

  nearest(x, z) {
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const { a, b, road } of this.grid.get(this.key(x + i * CELL, z + j * CELL)) || []) {
        const dx = b.x - a.x, dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
        const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        if (!best || d < best.d) best = { d, y: a.y + (b.y - a.y) * t, x: a.x + dx * t, z: a.z + dz * t, dx, dz, road };
      }
    }
    return best;
  }

  // Terrain height after cutting and filling for roads.
  height(x, z) {
    const natural = naturalHeight(x, z), r = this.nearest(x, z);
    if (!r || r.d > REACH) return natural - 0.14;
    const t = Math.max(0, Math.min(1, (r.d - r.road.width / 2 - 9) / (REACH - r.road.width / 2 - 9)));
    return r.y + (natural - r.y) * t * t * (3 - 2 * t) - 0.14;
  }

  // Lane centre lines for future traffic. India drives on the left.
  lane(road, forward = true) {
    const points = forward ? road.points : [...road.points].reverse();
    return points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const l = Math.hypot(b.x - a.x, b.z - a.z), o = road.width / 4;
      return { x: p.x + ((b.z - a.z) / l) * o, y: p.y, z: p.z - ((b.x - a.x) / l) * o };
    });
  }
}
