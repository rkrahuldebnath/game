import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

// Square sanctum, four porches, curved ribbed roof and gold finial. Main door west, small door north.
export function buildTemple(b, x, z) {
  b.box("stone", 17, 0.8, 17, x, 0.4, z, true);
  b.box("wall", 11, 5.5, 11, x, 3.5, z, true);
  for (const [dx, dz, ry] of [[-1, 0, Math.PI / 2], [1, 0, Math.PI / 2], [0, -1, 0], [0, 1, 0]]) {
    const px = x + dx * 6.6, pz = z + dz * 6.6, across = dx ? [2.4, 7] : [7, 2.4];
    b.box("wall", across[0], 4, across[1], px, 2.8, pz, true);
    b.box("red", across[0] + 0.6, 0.35, across[1] + 0.6, px, 4.95, pz);
    b.box("roof", across[0], 0.5, across[1], px, 5.35, pz);
    for (const s of [-2.3, 0, 2.3]) {
      const ax = x + dx * 7.85 + (dx ? 0 : s), az = z + dz * 7.85 + (dz ? 0 : s);
      const door = s === 0 && (dx === -1 || dz === -1);
      b.box(door ? "dark" : "red", dx ? 0.12 : 1.4, door ? 2.8 : 2, dz ? 0.12 : 1.4, ax, door ? 2.2 : 2.6, az);
      b.add(door ? "dark" : "red", new THREE.CircleGeometry(0.7, 12, 0, Math.PI),
        ax + dx * 0.08, 3.6, az + dz * 0.08, Math.atan2(dx, dz));
    }
    for (const s of [-3.4, -1.15, 1.15, 3.4]) b.box("red", 0.35, 4, 0.35, x + dx * 7.8 + (dx ? 0 : s), 2.8, z + dz * 7.8 + (dz ? 0 : s));
  }
  b.box("red", 12.4, 0.6, 12.4, x, 6.55, z);
  const profile = [[7, 0], [6.1, 1.4], [5, 3.2], [3.6, 5.2], [2, 6.8], [0.7, 7.6]];
  b.add("roof", new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16), x, 6.8, z);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r)));
    b.add("marble", new THREE.TubeGeometry(curve, 10, 0.09, 4), x, 6.8, z);
  }
  [[1, 0.5], [0.6, 0.9], [0.8, 0.5], [0.35, 0.8]].reduce((y, [r, h]) => {
    b.cylinder("gold", r * 0.6, r, h, x, y + h / 2, z);
    return y + h;
  }, 14.3);
  b.cylinder("gold", 0.05, 0.05, 2.5, x, 18.2, z);
  b.box("flag", 1.6, 0.8, 0.05, x + 0.8, 19, z);
}

// Arched gateway spanning a road that runs along x (or along z when turned).
export function buildGate(b, x, z, turned = false) {
  const at = (across, along = 0) => (turned ? [x + across, z + along] : [x + along, z + across]);
  for (const s of [-1, 1]) {
    const [px, pz] = at(s * 5.4);
    b.box("wall", 1.6, 6, 1.6, px, 3, pz, true);
    b.box("red", 1.9, 0.5, 1.9, px, 6.2, pz);
    b.cylinder("gold", 0, 0.5, 1.2, px, 7.1, pz);
    b.box("flag", 0.05, 0.8, 1.2, px, 8.4, pz);
    b.cylinder("gold", 0.04, 0.04, 2.2, px, 7.9, pz);
  }
  b.add("wall", new THREE.TorusGeometry(4.7, 0.45, 6, 20, Math.PI), x, 3.6, z, turned ? 0 : Math.PI / 2);
  b.box("red", turned ? 12.4 : 1.3, 0.4, turned ? 1.3 : 12.4, x, 8.7, z);
}
