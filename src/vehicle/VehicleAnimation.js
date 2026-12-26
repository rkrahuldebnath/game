import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";

const WHEELS = ["Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"]; // same order as the physics wheels

export class VehicleAnimation {
  constructor(model) {
    this.wheels = WHEELS.map((name) => model.getObjectByName(name));
    this.wheels.forEach((w) => { w.rotation.order = "YXZ"; });
    this.steeringWheel = model.getObjectByName("SteeringWheel");
    this.materials = {};
    model.traverse((o) => { if (o.material) this.materials[o.material.name] = o.material; });
    // One shadowless spotlight keeps the cost low on phones.
    this.beam = new THREE.SpotLight(0xfff0cc, 60, 45, 0.5, 0.6, 1.3);
    this.beam.position.set(0, -0.1, 2.1);
    this.beam.target.position.set(0, -0.9, 14);
    model.add(this.beam, this.beam.target);
    this.headlights = true;
    this.spin = 0;
  }

  update(vehicle, input, dt) {
    this.spin += (vehicle.currentVehicleSpeed() * dt) / 0.43;
    const steer = vehicle.wheelSteering(0) ?? 0;
    this.wheels.forEach((wheel, i) => {
      wheel.position.y = -0.18 - (vehicle.wheelSuspensionLength(i) ?? 0.34);
      wheel.rotation.set(this.spin, i < 2 ? steer : 0, 0);
    });
    this.steeringWheel.rotation.z = -steer * 7;
    const braking = input.brake > 0.05 || input.handbrake > 0.05;
    const tail = this.materials.brakelight;
    tail.emissive.set(0xff0000);
    tail.emissiveIntensity = braking ? 2.5 : this.headlights ? 0.35 : 0;
    this.materials.headlight.emissiveIntensity = this.headlights ? 2 : 0;
    this.beam.visible = this.headlights;
  }
}
