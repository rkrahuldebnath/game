import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/loaders/GLTFLoader.js";

const URL_GLB = new URL("../../assets/vehicles/sports_hatchback/sports_hatchback.glb", import.meta.url).href;

// Swaps the placeholder meshes for the GLB. The placeholder stays if loading fails.
export async function loadVehicle(mount) {
  const { scene } = await new GLTFLoader().loadAsync(URL_GLB);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.material.name === "paint" || o.material.name === "tyre";
    if (o.material.name === "glass") o.material.depthWrite = false;
  });
  for (const child of mount.children) child.visible = false;
  mount.add(scene);
  return scene;
}
