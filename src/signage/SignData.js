// Decides what every board says and where it stands, using the same road network the car drives on.
const INFO = { // Bengali name, name shown, tourist attraction listed there
  Belonia: ["বিলোনিয়া"], Agartala: ["আগরতলা", null, "UJJAYANTA PALACE"], Udaipur: ["উদয়পুর"], Sabroom: ["সাব্রুম"],
  Khowai: ["খোয়াই"], Ambassa: ["আমবাসা"], Kailashahar: ["কৈলাশহর"], Dharmanagar: ["ধর্মনগর"],
  Matabari: ["মাতাবাড়ি", null, "TRIPURA SUNDARI TEMPLE"], "Melaghar · Neermahal": ["মেলাঘর", "MELAGHAR", "NEERMAHAL · RUDRASAGAR"],
  Unakoti: ["ঊনকোটি", null, "UNAKOTI"], "Jampui Hills": ["জম্পুই পাহাড়", null, "JAMPUI HILLS"]
};
const PRIORITY = ["Agartala", "Belonia", "Udaipur", "Matabari", "Melaghar · Neermahal", "Dharmanagar", "Unakoti", "Jampui Hills", "Ambassa", "Kailashahar", "Khowai", "Sabroom"];
export const label = (id) => INFO[id]?.[1] ?? id.toUpperCase();
const METRES_PER_KM = 30; // map scale, so boards read in real-world-like kilometres

export function planSigns(network) {
  const edges = {};
  const add = (from, to, road, points) => {
    let length = 0;
    for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    (edges[from] ||= []).push({ from, to, road, points, length });
  };
  for (const road of network.roads) {
    add(road.from, road.to, road, road.points);
    add(road.to, road.from, road, [...road.points].reverse());
  }
  // The hand-built Belonia main street joins the two ends.
  for (const [end, x] of [["east", 260], ["west", -260]]) {
    const street = { width: 11 };
    const points = [{ x: 0, y: 0, z: 0 }, { x, y: 0, z: 0 }];
    add("Belonia", end, street, points);
    add(end, "Belonia", street, [...points].reverse());
  }

  // Shortest distance and first road to take from a node to every other node.
  const routes = (start) => {
    const best = { [start]: { distance: 0 } }, open = new Set([start]);
    while (open.size) {
      const node = [...open].reduce((a, b) => (best[a].distance <= best[b].distance ? a : b));
      open.delete(node);
      for (const edge of edges[node]) {
        const distance = best[node].distance + edge.length;
        if (!best[edge.to] || distance < best[edge.to].distance) {
          best[edge.to] = { distance, first: best[node].first ?? edge };
          open.add(edge.to);
        }
      }
    }
    return best;
  };

  // Position a given distance along an edge, with the direction of travel.
  const along = (edge, distance) => {
    const p = edge.points;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i].x - p[i - 1].x, dz = p[i].z - p[i - 1].z, step = Math.hypot(dx, dz);
      if (distance <= step || i === p.length - 1) {
        const t = Math.min(1, distance / step);
        return { x: p[i - 1].x + dx * t, y: p[i - 1].y + (p[i].y - p[i - 1].y) * t, z: p[i - 1].z + dz * t, hx: dx / step, hz: dz / step };
      }
      distance -= step;
    }
  };
  const arrow = (heading, edge) => {
    const next = along(edge, 30);
    const turn = Math.atan2(heading.hx * next.hz - heading.hz * next.hx, heading.hx * next.hx + heading.hz * next.hz);
    return Math.abs(turn) < 0.7 ? "↑" : turn > 0 ? "→" : "←";
  };

  const signs = [];
  for (const list of Object.values(edges)) for (const edge of list) {
    if (edge.from === "Belonia" || edge.to === "Belonia") continue;
    const width = edge.road.width;
    // Junction board: stands before the node at the far end of this road.
    const at = along(edge, edge.length - Math.min(55, edge.length / 2));
    const table = routes(edge.to);
    const exits = new Map();
    for (const id of PRIORITY) {
      const way = table[id];
      if (!way?.first || way.first.road === edge.road) continue; // never point back the way you came
      if (!exits.has(way.first)) exits.set(way.first, []);
      const remaining = Math.min(55, edge.length / 2) + way.distance;
      exits.get(way.first).push({ id, arrow: arrow(at, way.first), km: Math.max(1, Math.round(remaining / METRES_PER_KM)) });
    }
    // Take destinations from each exit in turn so every road is represented.
    const rows = [], queues = [...exits.values()];
    for (let i = 0; rows.length < 6 && queues.some((q) => q[i]); i++) for (const q of queues) if (q[i] && rows.length < 6) rows.push(q[i]);
    if (rows.length) {
      signs.push({ type: "gantry", ...at, width, rows });
      const tourist = rows.filter((r) => INFO[r.id][2]).slice(0, 2);
      if (tourist.length) signs.push({ type: "tourist", ...along(edge, Math.max(10, edge.length - 100)), width, rows: tourist.map((r) => ({ ...r, name: INFO[r.id][2] })) });
    }
    // Welcome boards before arriving in a town or at an attraction.
    if (INFO[edge.to]) signs.push({ type: "welcome", ...along(edge, edge.length - Math.min(110, edge.length * 0.7)), width,
      name: edge.to === "Jampui Hills" ? "VANGHMUN" : label(edge.to), bengali: INFO[edge.to][0] });
  }
  return { signs, bengali: (id) => INFO[id]?.[0] ?? "" };
}
