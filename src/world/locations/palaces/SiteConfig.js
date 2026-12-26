// Each site starts at its town's road node and extends west. Terrain is flattened inside the circle.
export const UJJAYANTA = { x: -520, z: -1931 };
export const NEERMAHAL = { x: -367, z: -832 };
export const FLAT_SITES = [
  { x: 490, z: -866, inner: 160, outer: 300 },          // Matabari
  { x: UJJAYANTA.x - 100, z: UJJAYANTA.z, inner: 150, outer: 280 },
  { x: NEERMAHAL.x - 115, z: NEERMAHAL.z, inner: 165, outer: 290 }
];
