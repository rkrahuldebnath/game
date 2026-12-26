import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

export const STOPS = [
  ["Bazaar stretch", 70, 0], ["North village lane", -14, 64], ["West approach", -200, 0],
  ["Dirt connector", 209, -47], ["South village lane", -47, -36], ["East road", 225, 0]
];

// Deliver to each stop in turn. Arriving before the timer ends earns a time bonus.
export class Trips {
  constructor(scene, element) {
    this.element = element;
    this.beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(3.5, 3.5, 24, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe8b65d, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
    );
    scene.add(this.beacon);
    this.index = 0;
    this.score = 0;
    this.best = 0;
    try { this.best = Number(localStorage.getItem("tripura-best")) || 0; } catch {}
    this.next({ x: 0, z: 0 });
  }

  next(from) {
    const [name, x, z] = STOPS[this.index % STOPS.length];
    this.target = { name, x, z };
    this.time = Math.hypot(x - from.x, z - from.z) / 8 + 10;
    this.beacon.position.set(x, 12, z);
  }

  update(dt, position, quaternion) {
    this.time = Math.max(0, this.time - dt);
    const dx = this.target.x - position.x;
    const dz = this.target.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 6) {
      this.score += 100 + Math.ceil(this.time) * 5;
      if (this.score > this.best) {
        this.best = this.score;
        try { localStorage.setItem("tripura-best", String(this.best)); } catch {}
      }
      this.index += 1;
      this.next(position);
      return;
    }
    const f = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion);
    // Angle of the target relative to the nose; positive is to the right.
    const angle = Math.atan2(f.x * dz - f.z * dx, f.x * dx + f.z * dz);
    const arrow = `<b style="display:inline-block;transform:rotate(${angle}rad)">↑</b>`;
    const clock = this.time > 0 ? `${Math.ceil(this.time)} s` : "late";
    this.element.innerHTML = `${arrow} ${this.target.name} · ${Math.round(distance)} m · ${clock}<br>Score ${this.score} · Best ${this.best}`;
  }
}
