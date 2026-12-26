// Approach-road stalls, parking, houses, street furniture and boundary walls.
export function buildTown(b, ox, oz) {
  const stall = (x, z, face) => {
    b.box("wall", 5, 2.8, 3.4, x, 1.4, z, true);
    b.box("dark", 4.2, 1.8, 0.1, x, 1.2, z + face * 1.72);
    b.box("roof", 5.6, 0.2, 2, x, 2.9, z + face * 2.4);
    for (let i = -2; i <= 2; i++) b.box(i % 2 ? "red" : "gold", 0.6, 0.5, 0.5, x + i * 0.8, 0.7, z + face * 2);
  };
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) stall(ox + 4 + i * 6.5, oz + s * 11, -s);
  b.box("paving", 66, 0.04, 30, ox + 76, -0.11, oz + 63);
  for (let i = 0; i <= 12; i++) b.box("marble", 0.15, 0.02, 6, ox + 46 + i * 5, -0.08, oz + 72);
  for (let i = 0; i < 7; i++) {
    const x = ox + 40 + i * 14, z = oz - 62 - (i % 2) * 8;
    b.box(i % 2 ? "wall" : "boundary", 9, 4, 7, x, 2, z, true);
    b.box("roof", 10, 0.5, 8, x, 4.25, z);
    b.box("dark", 1.4, 2.2, 0.1, x, 1.1, z + 3.55);
  }
  // Poles and lamps stand clear of the carriageways.
  for (let x = 2; x <= 26; x += 8) for (const s of [-1, 1]) {
    b.cylinder("dark", 0.1, 0.14, 6, ox + x, 3, oz + s * 6);
    b.box("lamp", 0.5, 0.25, 0.5, ox + x, 6, oz + s * 6);
    b.solids.push({ x: ox + x, y: 3, z: oz + s * 6, hx: 0.15, hy: 3, hz: 0.15 });
  }
  const wall = (w, d, x, z) => { b.box("boundary", w, 1.8, d, ox + x, 0.9, oz + z, true); b.box("red", w + 0.1, 0.2, d + 0.1, ox + x, 1.85, oz + z); };
  wall(68, 0.5, 76, -30);
  wall(30, 0.5, 57, 30); wall(26, 0.5, 97, 30);      // gap at x 72–84 for the exit gate
  wall(0.5, 24, 42, -18); wall(0.5, 24, 42, 18);     // gap for the entrance gate
  wall(0.5, 60, 110, 0);
}
