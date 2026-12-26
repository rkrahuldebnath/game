import { frame, palms } from "./PalaceParts.js";
import { NEERMAHAL as O } from "./SiteConfig.js";

export function buildNeermahal(b, group, materials) {
  const f = frame(b, O);
  f.box("asphalt", 62, 0.04, 9, 29, -0.1, 0);
  f.box("paving", 34, 0.04, 34, 46, -0.095, 22);
  // Ticket office and stalls beside the approach.
  for (const [d, s] of [[24, -14], [36, -14], [48, -14]]) {
    f.box("wall", 6, 3, 5, d, 1.5, s, true);
    f.box("roof", 7, 0.5, 6, d, 3.25, s);
    f.box("dark", 1.4, 2, 0.1, d, 1, s + 2.55);
  }
  // Rudrasagar Lake with a solid shore railing.
  f.box("water", 160, 0.04, 150, 150, -0.085, 0);
  const rail = (depth, width, d, s) => {
    b.solids.push({ x: O.x - d, y: 0.7, z: O.z + s, hx: depth / 2, hy: 0.7, hz: width / 2 });
    f.box("red", depth, 0.15, width, d, 1.05, s);
    const long = Math.max(depth, width);
    for (let t = -long / 2; t <= long / 2; t += 4) f.box("marble", 0.25, 1.2, 0.25, d + (depth > width ? t : 0), 0.5, s + (width > depth ? t : 0));
  };
  rail(0.3, 151, 69, 0);
  rail(0.3, 151, 231, 0);
  for (const s of [-75.5, 75.5]) rail(162, 0.3, 150, s);
  // Jetty, shelter and boats.
  f.box("trunk", 26, 0.3, 5, 82, 0.35, 12);
  for (const d of [89, 94]) for (const s of [10, 14]) f.cyl("marble", 0.15, 0.15, 3.2, d, 1.9, s, 6);
  f.cyl("roof", 0.2, 4.6, 1.6, 91.5, 4.3, 12, 4);
  for (const [d, s] of [[82, 19], [90, 4], [112, 30]]) {
    f.box("trunk", 7, 0.6, 2, d, 0.2, s);
    f.box("dark", 5.6, 0.1, 1.4, d, 0.55, s);
  }
  // The water palace: red ramparts, white halls and domes.
  f.box("red", 34, 4, 72, 160, 2, 0, true);
  f.block(160, 0, 20, 22, 8, 4);
  f.dome(160, 13, 0, 4.5);
  for (const side of [-1, 1]) {
    f.block(160, side * 21, 14, 20, 5, 4);
    f.block(160, side * 33, 22, 8, 7, 4);
    for (const d of [150, 170]) f.dome(d, 12, side * 33, 2.2);
    f.dome(153, 13, side * 9, 1.4);
    for (const d of [144, 176]) f.cyl("red", 4, 4, 5, d, 2.5, side * 36, 12);
  }
  const spots = [];
  for (let d = 8; d <= 60; d += 10) spots.push([O.x - d, O.z - 24], [O.x - d, O.z + 44]);
  for (let s = -66; s <= 66; s += 12) spots.push([O.x - 65, O.z + (Math.abs(s) < 10 ? s * 4 : s)]);
  palms(group, materials, b.solids, spots);
}
