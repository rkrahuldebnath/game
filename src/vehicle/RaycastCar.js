import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { loadVehicle } from "./VehicleLoader.js";
import { VehicleAnimation } from "./VehicleAnimation.js";
import { FIXED_DT } from "../physics/PhysicsWorld.js";

const MAX_ENGINE_FORCE = 3400;
const SERVICE_BRAKE = 24;
const HANDBRAKE_FORCE = 40;
const ROLLING_DRAG = 1.5;
const MAX_REVERSE = 9; // m/s
const MAX_SPEED = 31.5; // m/s, approximately 113 km/h
const MAX_STEER = 0.43; // radians at low speed

export class RaycastCar {
  constructor(RAPIER, world, scene) {
    this.RAPIER = RAPIER;
    this.world = world;
    this.scene = scene;
    this.wheelSpin = 0;
    this.steerVisual = 0;

    // Rapier's raycast vehicle convention uses local +X as forward and local Z as axle.
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, 1.18, 0)
        .setLinearDamping(0.06)
        .setAngularDamping(1.1)
        .setCanSleep(false)
        .setCcdEnabled(true)
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(2.05, 0.58, 1.02)
        .setDensity(72)
        .setFriction(0.72)
        .setRestitution(0.04),
      this.body
    );

    this.vehicle = world.createVehicleController(this.body);
    const wheelPositions = [
      { x: 1.42, y: -0.18, z: 0.91 },  // front left
      { x: 1.42, y: -0.18, z: -0.91 }, // front right
      { x: -1.43, y: -0.18, z: 0.91 }, // rear left
      { x: -1.43, y: -0.18, z: -0.91 } // rear right
    ];
    for (const position of wheelPositions) {
      this.vehicle.addWheel(position, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }, 0.34, 0.43);
    }
    for (let i = 0; i < this.vehicle.numWheels(); i += 1) {
      this.vehicle.setWheelSuspensionStiffness(i, 42);
      this.vehicle.setWheelSuspensionCompression(i, 4.4);
      this.vehicle.setWheelSuspensionRelaxation(i, 5.2);
      this.vehicle.setWheelFrictionSlip(i, 3.8);
      this.vehicle.setWheelSideFrictionStiffness(i, 1.7);
    }

    this.visual = this.createVisual();
    scene.add(this.visual);
    this.input = { brake: 0, handbrake: 0 };
    loadVehicle(this.visual.children[0])
      .then((model) => { this.animation = new VehicleAnimation(model); this.syncVisual(0); })
      .catch((error) => console.warn("Car model failed to load; keeping placeholder.", error));
  }

  createVisual() {
    const root = new THREE.Group();
    const model = new THREE.Group();
    model.rotation.y = Math.PI / 2; // map the model's +Z nose to Rapier's +X forward
    root.add(model);

    const paint = new THREE.MeshStandardMaterial({ color: 0x9b3e32, roughness: 0.32, metalness: 0.22 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1d2525, roughness: 0.85 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x8eb9bd, roughness: 0.18, metalness: 0.12 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xabb8b2, metalness: 0.75, roughness: 0.28 });
    const headlamp = new THREE.MeshStandardMaterial({ color: 0xf3ddb0, emissive: 0x57421a, roughness: 0.25 });

    const addBox = (parent, material, size, position) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    addBox(model, paint, [2.45, 0.74, 4.25], [0, 0.02, 0]);
    addBox(model, paint, [2.02, 0.86, 2.28], [0, 0.77, -0.2]);
    addBox(model, glass, [1.84, 0.61, 1.95], [0, 0.8, -0.23]);
    addBox(model, dark, [2.12, 0.16, 0.34], [0, -0.27, 2.02]);
    addBox(model, chrome, [1.9, 0.08, 0.1], [0, -0.1, 2.14]);
    for (const side of [-1, 1]) {
      addBox(model, headlamp, [0.42, 0.22, 0.08], [side * 0.82, 0.09, 2.15]);
      addBox(model, dark, [0.12, 0.25, 0.1], [side * 1.17, -0.11, 1.82]);
    }

    this.wheels = [];
    for (const x of [-1.12, 1.12]) {
      for (const z of [-1.38, 1.38]) {
        const pivot = new THREE.Group();
        pivot.position.set(x, -0.34, z);
        model.add(pivot);
        const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.3, 18), dark);
        tyre.rotation.z = Math.PI / 2;
        tyre.castShadow = true;
        pivot.add(tyre);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.315, 16), chrome);
        hub.rotation.z = Math.PI / 2;
        pivot.add(hub);
        this.wheels.push({ pivot, tyre, front: z > 0 });
      }
    }
    return root;
  }

  step(input) {
    this.input = input;
    const speed = this.vehicle.currentVehicleSpeed();
    const movingForward = speed > 0.8;
    const movingBackward = speed < -0.8;
    let engine = 0;
    let brake = 0;

    if (input.brake > 0.05) {
      if (movingForward) brake = SERVICE_BRAKE * input.brake;
      else if (speed > -MAX_REVERSE) engine = -MAX_ENGINE_FORCE * 0.48 * input.brake;
    } else if (input.throttle > 0.05) {
      if (movingBackward) brake = SERVICE_BRAKE * input.throttle;
      else engine = MAX_ENGINE_FORCE * input.throttle * THREE.MathUtils.clamp(1 - Math.max(0, speed) / MAX_SPEED, 0.12, 1);
    } else {
      brake = ROLLING_DRAG;
    }

    const speedRatio = Math.min(Math.abs(speed) / 28, 1);
    const steeringLimit = THREE.MathUtils.lerp(MAX_STEER, 0.22, speedRatio);
    const steering = input.steer * steeringLimit;
    this.vehicle.setWheelSteering(0, steering);
    this.vehicle.setWheelSteering(1, steering);

    // Rear-wheel drive keeps the initial controller straightforward and stable.
    this.vehicle.setWheelEngineForce(0, 0);
    this.vehicle.setWheelEngineForce(1, 0);
    this.vehicle.setWheelEngineForce(2, engine);
    this.vehicle.setWheelEngineForce(3, engine);

    for (let i = 0; i < 4; i += 1) this.vehicle.setWheelBrake(i, brake);
    if (input.handbrake > 0.05) {
      this.vehicle.setWheelBrake(2, Math.max(brake, HANDBRAKE_FORCE * input.handbrake));
      this.vehicle.setWheelBrake(3, Math.max(brake, HANDBRAKE_FORCE * input.handbrake));
    }

    this.vehicle.updateVehicle(FIXED_DT, this.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    this.world.step();
  }

  syncVisual(dt = FIXED_DT) {
    const p = this.body.translation();
    const r = this.body.rotation();
    this.visual.position.set(p.x, p.y, p.z);
    this.visual.quaternion.set(r.x, r.y, r.z, r.w);
    const speed = this.vehicle.currentVehicleSpeed();
    this.wheelSpin += speed * FIXED_DT / 0.43;
    this.steerVisual = THREE.MathUtils.damp(this.steerVisual, this.vehicle.wheelSteering(0) ?? 0, 8, FIXED_DT);
    this.animation?.update(this.vehicle, this.input, dt);
    for (const wheel of this.wheels) {
      wheel.pivot.rotation.y = wheel.front ? this.steerVisual : 0;
      wheel.tyre.rotation.x = this.wheelSpin;
    }
  }

  reset(road) {
    const yaw = road ? Math.atan2(-road.dz, road.dx) : 0;
    this.body.setTranslation({ x: road?.x ?? 0, y: (road?.y ?? 0) + 1.18, z: road?.z ?? 0 }, true);
    this.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  getSpeedKmh() {
    return this.vehicle.currentVehicleSpeed() * 3.6;
  }

  getPosition() {
    const p = this.body.translation();
    return new THREE.Vector3(p.x, p.y, p.z);
  }

  getQuaternion() {
    const r = this.body.rotation();
    return new THREE.Quaternion(r.x, r.y, r.z, r.w);
  }

  dispose() {
    this.scene.remove(this.visual);
    this.vehicle.free?.();
  }
}
