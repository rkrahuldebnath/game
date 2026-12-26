// Approximate town coordinates, compressed to 30 game metres per real km. Road shapes are fictionalised.
export const SEED = 1972;
export const CHUNK = 160;
export const HOME_RADIUS = 340; // flat area holding the hand-built Belonia slice
const at = (name, lat, lon) => ({ name, x: (lon - 91.45) * 102 * 30, z: (23.25 - lat) * 111 * 30 });
export const PLACES = [
  at("Agartala", 23.83, 91.28), at("Udaipur", 23.53, 91.49), { name: "Matabari", x: 380, z: -866 }, // nudged east so the complex clears Udaipur
  at("Melaghar · Neermahal", 23.50, 91.33), at("Sabroom", 23.00, 91.72), at("Khowai", 24.07, 91.60),
  at("Ambassa", 23.92, 91.85), at("Kailashahar", 24.33, 92.01), at("Unakoti", 24.32, 92.07),
  at("Dharmanagar", 24.37, 92.17), at("Jampui Hills", 23.95, 92.27)
];
export const NODES = Object.fromEntries(PLACES.map((p) => [p.name, p]));
Object.assign(NODES, {
  east: { x: 260, z: 0 }, west: { x: -260, z: 0 }, eastGate: { x: 420, z: 0 }, westGate: { x: -420, z: 0 }
});
export const CLASSES = {
  national: { width: 11, color: 0x343a39, friction: 0.95 },
  state: { width: 8, color: 0x414644, friction: 0.92 },
  hill: { width: 6.5, color: 0x4a4b47, friction: 0.88 },
  dirt: { width: 5, color: 0x94704a, friction: 0.6 }
};
export const LINKS = [
  ["east", "eastGate", "national"], ["west", "westGate", "state"],
  ["eastGate", "Udaipur", "national"], ["eastGate", "Sabroom", "national"], ["westGate", "Melaghar · Neermahal", "state"],
  ["Melaghar · Neermahal", "Udaipur", "state"], ["Udaipur", "Matabari", "state"], ["Udaipur", "Agartala", "national"],
  ["Agartala", "Khowai", "state"], ["Agartala", "Ambassa", "national"], ["Khowai", "Ambassa", "hill"],
  ["Ambassa", "Dharmanagar", "national"], ["Dharmanagar", "Kailashahar", "state"], ["Kailashahar", "Unakoti", "dirt"],
  ["Unakoti", "Dharmanagar", "dirt"], ["Dharmanagar", "Jampui Hills", "hill"]
];
