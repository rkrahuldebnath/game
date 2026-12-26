import { LAKE } from "./MatabariConfig.js";

// Water, stone ghats on the temple side and a solid railing all round so cars stay dry.
export function buildLake(b, ox, oz) {
  const x = ox + LAKE.x, z = oz + LAKE.z, { hx, hz } = LAKE;
  b.box("water", hx * 2, 0.04, hz * 2, x, -0.09, z);
  for (let i = 0; i < 4; i++) b.box("stone", 1.2, 0.5 - i * 0.12, 24, x - hx + 0.6 + i * 1.2, -0.1 + (0.5 - i * 0.12) / 2, z);
  const rail = (w, d, cx, cz) => {
    b.solids.push({ x: cx, y: 0.6, z: cz, hx: w / 2 + 0.1, hy: 0.7, hz: d / 2 + 0.1 });
    for (const y of [0.55, 1.05]) b.box("red", w || 0.12, 0.1, d || 0.12, cx, y, cz);
    for (let s = -(w || d) / 2; s <= (w || d) / 2; s += 3) b.box("marble", 0.22, 1.2, 0.22, cx + (w ? s : 0), 0.5, cz + (d ? s : 0));
  };
  for (const s of [-1, 1]) { rail(hx * 2 + 3, 0, x, z + s * (hz + 1.5)); rail(0, hz * 2 + 3, x + s * (hx + 1.5), z); }
  for (const s of [-1, 1]) b.box("paving", hx * 2 + 9, 0.04, 3, x, -0.11, z + s * (hz + 3));
}
