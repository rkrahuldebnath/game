import { PLACES } from "../world/WorldConfig.js";

export class MiniMap {
  constructor(network) {
    this.network = network;
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = 180;
    this.canvas.className = "panel minimap";
    document.getElementById("hud").appendChild(this.canvas);
  }

  update(p) {
    const g = this.canvas.getContext("2d"), s = 0.12;
    const X = (x) => 90 + (x - p.x) * s, Z = (z) => 90 + (z - p.z) * s;
    g.clearRect(0, 0, 180, 180);
    g.strokeStyle = "#d8e5d7";
    for (const road of this.network.roads) {
      g.beginPath();
      road.points.forEach((q) => g.lineTo(X(q.x), Z(q.z)));
      g.stroke();
    }
    g.fillStyle = "#e8b65d";
    g.font = "10px sans-serif";
    for (const t of PLACES) g.fillText(t.name, X(t.x), Z(t.z));
    g.fillRect(87, 87, 6, 6);
  }
}
