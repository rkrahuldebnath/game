import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { addStaticBox, addStaticCylinder } from "../physics/PhysicsWorld.js";

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x64834b, roughness: 1 }),
  field: new THREE.MeshStandardMaterial({ color: 0x87934c, roughness: 1 }),
  road: new THREE.MeshStandardMaterial({ color: 0x343a39, roughness: 0.96 }),
  shoulder: new THREE.MeshStandardMaterial({ color: 0x9b9272, roughness: 1 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xe6c45d, roughness: 0.8 }),
  water: new THREE.MeshStandardMaterial({ color: 0x4e9da5, roughness: 0.22, metalness: 0.12 }),
  bamboo: new THREE.MeshStandardMaterial({ color: 0x496d3d, roughness: 0.92 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x644a32, roughness: 1 }),
  houseA: new THREE.MeshStandardMaterial({ color: 0xd7c5a2, roughness: 0.94 }),
  houseB: new THREE.MeshStandardMaterial({ color: 0xb77e5e, roughness: 0.94 }),
  roof: new THREE.MeshStandardMaterial({ color: 0x704a3b, roughness: 1 }),
  shop: new THREE.MeshStandardMaterial({ color: 0x4d7b79, roughness: 0.9 }),
  sign: new THREE.MeshStandardMaterial({ color: 0x174c3e, roughness: 0.8 })
};

function meshBox(scene, material, size, position, rotationY = 0) {
  const object = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  object.position.set(...position);
  object.rotation.y = rotationY;
  object.castShadow = true;
  object.receiveShadow = true;
  scene.add(object);
  return object;
}

function addRoad(scene, world, x, z, length, width, heading = 0, friction = 0.92, colour = materials.road) {
  const road = meshBox(scene, colour, [length, 0.12, width], [x, 0.015, z], heading);
  road.castShadow = false;
  addStaticBox(world, { x, y: -0.025, z, hx: length / 2, hy: 0.045, hz: width / 2, rotationY: heading, friction });
  // Reflective centre dashes are intentionally sparse to suit a small rural-town road.
  if (width > 7) {
    for (let d = -length / 2 + 8; d < length / 2 - 5; d += 18) {
      const dash = meshBox(scene, materials.yellow, [4, 0.025, 0.12], [x + d, 0.09, z], heading);
      dash.castShadow = false;
    }
  }
}

function addHouse(scene, world, x, z, scale = 1, material = materials.houseA, shop = false, cameraBlockers = []) {
  const width = (shop ? 8.5 : 7.2) * scale;
  const depth = 6.2 * scale;
  const height = (shop ? 3.8 : 3.4) * scale;
  const body = meshBox(scene, shop ? materials.shop : material, [width, height, depth], [x, height / 2, z]);
  cameraBlockers.push(body);
  addStaticBox(world, { x, y: height / 2, z, hx: width / 2, hy: height / 2, hz: depth / 2, friction: 0.75 });
  const roof = meshBox(scene, materials.roof, [width * 1.1, 0.38 * scale, depth * 1.1], [x, height + 0.19 * scale, z]);
  cameraBlockers.push(roof);
  // A small porch and awning help the roadside buildings read as local shops/houses.
  if (shop) {
    meshBox(scene, materials.yellow, [width * 0.88, 0.12, 1.0 * scale], [x, height - 0.2, z + depth * 0.58]);
    meshBox(scene, materials.roof, [1.1 * scale, 2.2 * scale, 0.16], [x, height / 2, z + depth / 2 + 0.1]);
  }
}

function addBambooCluster(scene, world, x, z, scale = 1, cameraBlockers = []) {
  const stems = 5;
  const stemMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1, 1, 6),
    materials.bamboo,
    stems
  );
  stemMesh.castShadow = true;
  stemMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < stems; i += 1) {
    const px = x + (i - 2) * 0.42 * scale;
    const pz = z + Math.sin(i * 1.7) * 0.42 * scale;
    const h = (7 + (i % 3) * 1.2) * scale;
    dummy.position.set(px, h / 2, pz);
    dummy.scale.set(0.12 * scale, h / 2, 0.12 * scale);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(i, dummy.matrix);
    addStaticCylinder(world, { x: px, y: h * 0.43, z: pz, radius: 0.13 * scale, halfHeight: h * 0.43, friction: 0.5 });
  }
  stemMesh.instanceMatrix.needsUpdate = true;
  scene.add(stemMesh);
  cameraBlockers.push(stemMesh);

  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 * scale, 1), materials.bamboo);
  canopy.scale.set(1.5, 0.65, 1.2);
  canopy.position.set(x, 7.7 * scale, z);
  canopy.castShadow = true;
  scene.add(canopy);
  cameraBlockers.push(canopy);
}

export function buildBeloniaSlice(scene, world) {
  const cameraBlockers = [];
  scene.background = new THREE.Color(0x9fc5c8);
  scene.fog = new THREE.Fog(0x9fc5c8, 120, 430);

  // Belonia-inspired main street and branching village lanes; geometry is fictionalised.
  addRoad(scene, world, 0, 0, 520, 11, 0, 0.95);
  addRoad(scene, world, 42, 42, 190, 6, 0.38, 0.9);
  addRoad(scene, world, -95, -50, 170, 5.5, -0.28, 0.88);
  addRoad(scene, world, 170, -38, 150, 5, 0.22, 0.58, materials.shoulder); // compacted dirt connector

  // Town blocks and shopfronts along both sides of the main road.
  const shopLocations = [
    [-38, 12], [-18, -13], [18, 14], [43, -15], [68, 14], [95, -16],
    [122, 15], [148, -15], [-67, -14], [-92, 15]
  ];
  shopLocations.forEach(([x, z], i) => addHouse(scene, world, x, z, 0.95 + (i % 3) * 0.07, i % 2 ? materials.houseB : materials.houseA, i < 6, cameraBlockers));

  // Rural homes, paddy plots, a pond and bamboo patches.
  for (let i = 0; i < 18; i += 1) {
    const x = -235 + i * 26;
    const side = i % 2 === 0 ? 1 : -1;
    const z = side * (48 + (i % 4) * 11);
    if (Math.abs(x) < 170) continue;
    addHouse(scene, world, x, z, 0.78 + (i % 3) * 0.12, i % 3 ? materials.houseA : materials.houseB, false, cameraBlockers);
  }

  const fieldPatch = (x, z, sx, sz) => {
    const field = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), materials.field);
    field.rotation.x = -Math.PI / 2;
    field.position.set(x, -0.045, z);
    field.receiveShadow = true;
    scene.add(field);
  };
  fieldPatch(-225, 130, 150, 90);
  fieldPatch(235, 125, 150, 90);
  fieldPatch(-225, -135, 150, 100);
  fieldPatch(240, -140, 150, 100);

  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48), materials.water);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(30, 20, 1);
  pond.position.set(235, -0.035, 25);
  scene.add(pond);
  addStaticBox(world, { x: 235, y: -0.16, z: 25, hx: 30, hy: 0.05, hz: 20, friction: 0.22 });

  const bambooPositions = [[-250, 35], [-190, -190], [220, 185], [280, -70], [-280, -80], [95, 185]];
  bambooPositions.forEach(([x, z], i) => addBambooCluster(scene, world, x, z, 0.8 + (i % 3) * 0.12, cameraBlockers));

  // Simple Indian-style green direction board, intentionally not a licensed real sign.
  const signGroup = new THREE.Group();
  signGroup.position.set(188, 0, -13);
  const postMat = materials.trunk;
  for (const x of [-4.3, 4.3]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 4.2, 8), postMat);
    post.position.set(x, 2.1, 0);
    signGroup.add(post);
  }
  const board = meshBox(scene, materials.sign, [9.5, 1.8, 0.3], [188, 4.2, -13]);
  cameraBlockers.push(board);
  addStaticBox(world, { x: 188, y: 2.1, z: -13, hx: 4.8, hy: 2.1, hz: 0.2, friction: 0.6 });
  scene.add(signGroup);

  // Scattered foliage is instanced to keep draw calls under control on mobile GPUs.
  const treePositions = [];
  for (let i = 0; i < 54; i += 1) {
    const x = -310 + ((i * 61) % 620);
    const z = (i % 2 === 0 ? 1 : -1) * (75 + ((i * 29) % 190));
    if (Math.abs(z) < 44 && Math.abs(x) < 175) continue;
    treePositions.push({ x, z, h: 5 + (i % 4) * 1.2, crown: 2.2 + (i % 3) * 0.35 });
  }
  const trunkInstances = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(1, 1.35, 1, 7), materials.trunk, treePositions.length
  );
  const crownInstances = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1), materials.bamboo, treePositions.length
  );
  trunkInstances.castShadow = true;
  trunkInstances.receiveShadow = true;
  crownInstances.castShadow = true;
  crownInstances.receiveShadow = true;
  const treeDummy = new THREE.Object3D();
  treePositions.forEach(({ x, z, h, crown }, index) => {
    treeDummy.position.set(x, h / 2, z);
    treeDummy.scale.set(0.28, h / 2, 0.28);
    treeDummy.updateMatrix();
    trunkInstances.setMatrixAt(index, treeDummy.matrix);

    treeDummy.position.set(x, h + 1.5, z);
    treeDummy.scale.set(crown * 1.25, crown * 1.55, crown * 1.2);
    treeDummy.updateMatrix();
    crownInstances.setMatrixAt(index, treeDummy.matrix);
    addStaticCylinder(world, { x, y: h / 2, z, radius: 0.3, halfHeight: h / 2, friction: 0.55 });
  });
  trunkInstances.instanceMatrix.needsUpdate = true;
  crownInstances.instanceMatrix.needsUpdate = true;
  scene.add(trunkInstances, crownInstances);
  cameraBlockers.push(trunkInstances, crownInstances);

  return { cameraBlockers, startLocation: "Belonia • South Tripura", mapLabel: "FICTIONALISED BELONIA ROAD TEST AREA" };
}
