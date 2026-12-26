import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { addStaticBox } from "../../../physics/PhysicsWorld.js";
import { ORIGIN } from "./MatabariConfig.js";
import { Builder } from "./Builder.js";
import { buildTemple, buildGate } from "./TempleGenerator.js";
import { buildLake } from "./LakeGenerator.js";
import { buildTown } from "./MarketGenerator.js";
import { buildTrees } from "./VegetationGenerator.js";

export function makeMaterials() {
  const loader = new THREE.TextureLoader();
  const make = (file, options = {}) => {
    const material = new THREE.MeshStandardMaterial({ roughness: 0.9, ...options });
    if (file) {
      const map = loader.load(new URL(`../../../../assets/generated/matabari/${file}.webp`, import.meta.url).href);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
      Object.assign(material, { map, bumpMap: map, bumpScale: 0.6 });
    }
    return material;
  };
  return {
    wall: make("temple_wall"), red: make("red_paint", { roughness: 0.6 }), roof: make("roof_tile", { roughness: 0.7, side: THREE.DoubleSide }),
    stone: make("stone_tile"), marble: make("marble", { roughness: 0.35 }), paving: make("paving_block"), asphalt: make("road_asphalt"),
    boundary: make("boundary_wall"), foliage: make("foliage"), water: make("lake_water", { roughness: 0.08, metalness: 0.35 }),
    trunk: make(null, { color: 0x6b4c34 }), dark: make(null, { color: 0x2b211d, side: THREE.DoubleSide }),
    gold: make(null, { color: 0xe0ac3c, metalness: 0.8, roughness: 0.3 }), flag: make(null, { color: 0xe0281c }),
    lamp: make(null, { color: 0xfff1c4, emissive: 0xffd98a, emissiveIntensity: 0.8 })
  };
}

function sign(group, text, x, y, z, ry) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 96;
  const g = canvas.getContext("2d");
  g.fillStyle = "#f6e7c8"; g.fillRect(0, 0, 512, 96);
  g.fillStyle = "#a51912"; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 256, 50, 492);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  board.position.set(x, y, z);
  board.rotation.y = ry;
  group.add(board);
}

export function buildMatabari(scene, world) {
  const materials = makeMaterials(), group = new THREE.Group(), b = new Builder();
  const { x: ox, z: oz } = ORIGIN;
  // Flat visual surfaces; the terrain chunk collider underneath carries the car.
  const road = (w, d, x, z) => b.box("asphalt", w, 0.04, d, ox + x, -0.1, oz + z);
  road(32, 9, 16, 0);
  road(8, 92, 35, 0);
  road(92, 8, 77, -42); road(92, 8, 77, 42); road(8, 92, 119, 0);
  b.box("paving", 76, 0.04, 68, ox + 77, -0.09, oz);
  buildTemple(b, ox + 78, oz);
  buildGate(b, ox + 42, oz);
  buildGate(b, ox + 78, oz + 30, true);
  buildTown(b, ox, oz);
  buildLake(b, ox, oz);
  buildTrees(group, materials, b.solids, ox, oz);
  b.finish(group, materials);
  sign(group, "ত্রিপুরা সুন্দরী মন্দির", ox + 41.2, 7.6, oz, -Math.PI / 2);
  sign(group, "প্রস্থান · EXIT", ox + 78, 7.6, oz + 30.8, 0);
  sign(group, "ॐ", ox + 70, 4.6, oz, -Math.PI / 2);
  for (const solid of b.solids) addStaticBox(world, { ...solid, friction: 0.6 });
  scene.add(group);
  return {
    group,
    blockers: group.children.filter((o) => o.isMesh),
    // Simple distance culling; fog hides the change.
    update(p) { group.visible = Math.hypot(p.x - ox - 110, p.z - oz) < 520; }
  };
}
