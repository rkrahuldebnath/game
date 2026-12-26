import RAPIER from "https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs";

export const FIXED_DT = 1 / 60;

export async function createPhysicsWorld() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.integrationParameters.dt = FIXED_DT;
  return { RAPIER, world };
}

export function addStaticBox(world, { x, y, z, hx, hy, hz, rotationY = 0, friction = 0.8, restitution = 0.02 }) {
  const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
    .setTranslation(x, y, z)
    .setRotation({ x: 0, y: Math.sin(rotationY / 2), z: 0, w: Math.cos(rotationY / 2) })
    .setFriction(friction)
    .setRestitution(restitution);
  return world.createCollider(desc);
}

export function addStaticCylinder(world, { x, y, z, radius, halfHeight, friction = 0.7 }) {
  const desc = RAPIER.ColliderDesc.cylinder(halfHeight, radius)
    .setTranslation(x, y, z)
    .setFriction(friction);
  return world.createCollider(desc);
}
