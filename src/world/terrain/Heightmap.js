import { SEED, HOME_RADIUS } from "../WorldConfig.js";
import { FLAT_SITES } from "../locations/palaces/SiteConfig.js";
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7 + SEED) * 43758.5453; return s - Math.floor(s); };
const ease = (t) => t * t * (3 - 2 * t);
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), u = ease(x - ix), v = ease(z - iz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// North-south hill ranges, placed by approximate longitude: [x, strength, height].
const RIDGES = [[500, 190, 22], [1150, 190, 30], [1600, 180, 34], [2550, 220, 75]];
export function naturalHeight(x, z) {
  let h = noise(x / 260, z / 260) * 8 + noise(x / 80, z / 80) * 2 - 4;
  for (const [rx, spread, top] of RIDGES) {
    const d = (x - rx - (noise(z / 500, rx) - 0.5) * 200) / spread;
    h += top * Math.exp(-d * d) * (0.6 + 0.4 * noise(x / 150, z / 150)) * ease(Math.min(1, Math.max(0, -z / 500)));
  }
  for (const f of FLAT_SITES) h *= ease(Math.min(1, Math.max(0, (Math.hypot(x - f.x, z - f.z) - f.inner) / (f.outer - f.inner))));
  return h * ease(Math.min(1, Math.max(0, (Math.hypot(x, z) - HOME_RADIUS) / 300)));
}
