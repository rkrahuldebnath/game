import { frame, palms } from "./PalaceParts.js";
import { UJJAYANTA as O } from "./SiteConfig.js";

export function buildUjjayanta(b, group, materials) {
  const f = frame(b, O);
  f.box("asphalt", 42, 0.04, 10, 19, -0.1, 0);
  f.box("grass", 138, 0.02, 120, 110, -0.125, 0);
  for (const s of [-18, 18]) f.box("asphalt", 92, 0.04, 8, 86, -0.095, s);
  f.box("paving", 16, 0.04, 44, 46, -0.09, 0);
  f.box("paving", 14, 0.04, 90, 132, -0.09, 0);
  // Water channel with a low stone rim, and the fountain.
  f.box("water", 46, 0.1, 6, 93, -0.05, 0);
  for (const s of [-3.3, 3.3]) f.box("marble", 46, 0.5, 0.6, 93, 0.2, s, true);
  f.cyl("marble", 6, 6.4, 0.7, 60, 0.25, 0, 20);
  f.cyl("water", 5.4, 5.4, 0.1, 60, 0.65, 0, 20);
  f.cyl("marble", 0.5, 0.9, 2.4, 60, 1.6, 0, 10);
  f.cyl("water", 0, 0.6, 2.5, 60, 4, 0, 8);
  b.solids.push({ x: O.x - 60, y: 0.5, z: O.z, hx: 4.6, hy: 0.5, hz: 4.6 });
  // Statue on its red plinth.
  f.box("red", 3.4, 2.4, 3.4, 124, 1.2, 0, true);
  f.cyl("trunk", 0.4, 0.7, 2.6, 124, 3.7, 0);
  f.cyl("trunk", 0.35, 0.35, 0.7, 124, 5.35, 0);
  // Palace: central block and dome, two wings, end pavilions, entrance and steps.
  f.block(150, 0, 20, 24, 12);
  f.dome(150, 13, 0, 6);
  for (const side of [-1, 1]) {
    f.block(150, side * 24, 14, 24, 9);
    f.block(150, side * 42, 18, 12, 11);
    f.dome(150, 12, side * 42, 3);
    f.dome(143, 13, side * 10, 1.5);
    f.dome(150, 10, side * 24, 1.8);
  }
  for (let i = 0; i < 5; i++) f.box("marble", 1, 0.3 * (i + 1), 14 - i, 135.5 + i, 0.15 * (i + 1), 0, true);
  f.box("dark", 0.2, 5, 4.5, 139.9, 3.9, 0);
  for (const s of [-5, -3, 3, 5]) f.cyl("marble", 0.4, 0.45, 8, 138.8, 4, s);
  f.box("wall", 2.6, 1.4, 12, 139, 8.7, 0);
  // Boundary wall, railings and the main gate (open in the middle).
  for (const side of [-1, 1]) {
    f.box("wall", 0.6, 1, 52, 41, 0.5, side * 34, true);
    for (let s = 9; s <= 60; s += 3) f.cyl("dark", 0.08, 0.08, 1.6, 41, 1.8, side * s, 6);
    f.box("wall", 130, 1.6, 0.6, 106, 0.8, side * 60, true);
    f.box("wall", 2.4, 6, 2.4, 41, 3, side * 7.5, true);
    f.dome(41, 6, side * 7.5, 1);
  }
  f.box("wall", 0.6, 1.6, 120, 171, 0.8, 0, true);
  f.box("paving", 26, 0.04, 20, 62, -0.085, 45);
  const spots = [];
  for (let d = 70; d <= 118; d += 12) for (const s of [-26, -10, 10, 26]) spots.push([O.x - d, O.z + s]);
  for (let d = 8; d <= 32; d += 8) for (const s of [-8, 8]) spots.push([O.x - d, O.z + s]);
  palms(group, materials, b.solids, spots);
}
