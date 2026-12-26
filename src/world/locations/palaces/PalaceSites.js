import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { addStaticBox } from "../../../physics/PhysicsWorld.js";
import { Builder } from "../matabari/Builder.js";
import { makeMaterials } from "../matabari/MatabariScene.js";
import { UJJAYANTA, NEERMAHAL } from "./SiteConfig.js";
import { buildUjjayanta } from "./UjjayantaPalace.js";
import { buildNeermahal } from "./Neermahal.js";

export function buildPalaces(scene, world) {
  const materials = makeMaterials();
  materials.grass = new THREE.MeshStandardMaterial({ color: 0x5f8f3e, roughness: 1 });
  const sites = [[UJJAYANTA, buildUjjayanta], [NEERMAHAL, buildNeermahal]].map(([origin, build]) => {
    const group = new THREE.Group(), b = new Builder();
    build(b, group, materials);
    b.finish(group, materials);
    for (const solid of b.solids) addStaticBox(world, { ...solid, friction: 0.6 });
    scene.add(group);
    return { origin, group };
  });
  return {
    blockers: sites.flatMap((s) => s.group.children),
    update(p) { for (const s of sites) s.group.visible = Math.hypot(p.x - s.origin.x + 100, p.z - s.origin.z) < 520; }
  };
}
