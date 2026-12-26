import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

export class VehicleCamera {
  constructor(camera, blockerObjects = []) {
    this.camera = camera;
    this.blockers = blockerObjects;
    this.mode = 0; // 0 chase, 1 hood, 2 cockpit, 3 garage orbit
    this.orbit = 0.8;
    this.dragging = false;
    const canvas = document.querySelector("#scene-container canvas");
    canvas?.addEventListener("pointerdown", () => { this.dragging = true; });
    window.addEventListener("pointerup", () => { this.dragging = false; });
    window.addEventListener("pointermove", (e) => { if (this.dragging) this.orbit += e.movementX * 0.01; });
    this.raycaster = new THREE.Raycaster();
    this.positionGoal = new THREE.Vector3();
    this.lookGoal = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.desired = new THREE.Vector3();
  }

  nextMode() {
    this.mode = (this.mode + 1) % 4;
    return ["CHASE", "HOOD", "COCKPIT", "GARAGE"][this.mode];
  }

  update(car, dt) {
    const position = car.getPosition();
    const rotation = car.getQuaternion();
    this.forward.set(1, 0, 0).applyQuaternion(rotation).normalize();
    this.focus.copy(position).add(new THREE.Vector3(0, 1.15, 0));

    if (this.mode === 0) {
      this.desired.copy(this.focus).addScaledVector(this.forward, -10.5).add(new THREE.Vector3(0, 4.2, 0));
      this.lookGoal.copy(this.focus).addScaledVector(this.forward, 5.5);
      // Keep the chase camera from passing through a building, tree or roadside obstacle.
      const rayDirection = this.desired.clone().sub(this.focus);
      const rayLength = rayDirection.length();
      rayDirection.normalize();
      this.raycaster.set(this.focus, rayDirection);
      this.raycaster.far = rayLength;
      const hit = this.raycaster.intersectObjects(this.blockers, false)[0];
      if (hit) this.desired.copy(hit.point).addScaledVector(rayDirection, -0.45);
    } else if (this.mode === 1) {
      this.desired.copy(position).addScaledVector(this.forward, 1.15).add(new THREE.Vector3(0, 1.65, 0));
      this.lookGoal.copy(this.desired).addScaledVector(this.forward, 14);
    } else if (this.mode === 2) {
      // Right-hand-drive seat: local +X is forward, +Z is the car's right.
      this.desired.set(-0.3, 0.5, 0.42).applyQuaternion(rotation).add(position);
      this.lookGoal.set(10, -0.6, 0.42).applyQuaternion(rotation).add(position);
    } else {
      if (!this.dragging) this.orbit += dt * 0.25;
      this.desired.set(Math.cos(this.orbit) * 7, 1.6, Math.sin(this.orbit) * 7).add(position);
      this.lookGoal.copy(position);
    }

    // In-car views are rigidly mounted; smoothing would leave them behind at speed.
    if (this.mode === 1 || this.mode === 2) this.camera.position.copy(this.desired);
    else this.camera.position.lerp(this.desired, 1 - Math.exp(-7 * Math.max(0, dt)));
    this.camera.lookAt(this.lookGoal);
  }
}
