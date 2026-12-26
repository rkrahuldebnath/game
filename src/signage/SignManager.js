import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { addStaticBox } from "../physics/PhysicsWorld.js";
import { planSigns } from "./SignData.js";
import { drawBoards } from "./SignTextRenderer.js";

const createCanvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

export class SignManager {
  constructor(scene, world, network) {
    this.scene = scene;
    const plan = planSigns(network);
    this.bengali = plan.bengali;
    this.pole = new THREE.MeshStandardMaterial({ color: 0x9aa0a3, metalness: 0.6, roughness: 0.45 });
    this.back = new THREE.MeshStandardMaterial({ color: 0x6d7375, roughness: 0.8 });
    this.signs = plan.signs.map((sign) => {
      const left = { x: sign.hz, z: -sign.hx }; // India drives on the left
      const half = sign.width / 2;
      // Board centres and post positions, measured leftwards from the road centre.
      const layout = sign.type === "gantry" ? { boards: [[0, 6.6, sign.width + 3, (sign.width + 3) * 300 / 1600]], posts: [half + 1.6, -half - 1.6] }
        : sign.type === "tourist" ? { boards: [[half + 4, 3.4, 5, 2.5]], posts: [half + 2.2, half + 5.8] }
        : { boards: [[half + 3.2, 3.4, 3.2, 2.4], [half + 6.7, 2.9, 3.4, 2.15]], posts: [half + 3.2, half + 6.7] };
      const place = (offset) => ({ x: sign.x + left.x * offset, z: sign.z + left.z * offset });
      // Skip a sign whose post would stand on a road.
      const blocked = layout.posts.some((offset) => {
        const p = place(offset), near = network.nearest(p.x, p.z);
        return near && near.d < near.road.width / 2 + 0.4;
      });
      if (blocked) return null;
      for (const offset of layout.posts) {
        const p = place(offset);
        addStaticBox(world, { x: p.x, y: sign.y + 2.5, z: p.z, hx: 0.12, hy: 2.5, hz: 0.12 });
      }
      return { ...sign, layout, place, group: null };
    }).filter(Boolean);
  }

  build(sign) {
    const group = new THREE.Group();
    const yaw = Math.atan2(-sign.hx, -sign.hz); // face the approaching driver
    const textures = drawBoards(sign, this.bengali, createCanvas);
    sign.layout.boards.forEach(([offset, height, w, h], i) => {
      const map = new THREE.CanvasTexture(textures[i]);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const geometry = new THREE.PlaneGeometry(w, h);
      // Unlit face stays readable in shade, like a reflective board.
      const front = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map }));
      const back = new THREE.Mesh(geometry, this.back);
      const p = sign.place(offset);
      for (const [mesh, turn, shift] of [[front, yaw, 0.03], [back, yaw + Math.PI, -0.03]]) {
        mesh.position.set(p.x - sign.hx * shift, sign.y + height, p.z - sign.hz * shift);
        mesh.rotation.y = turn;
        group.add(mesh);
      }
    });
    const tall = sign.type === "gantry" ? 8 : 4;
    for (const offset of sign.layout.posts) {
      const p = sign.place(offset);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, tall, 8), this.pole);
      post.position.set(p.x + sign.hx * 0.15, sign.y + tall / 2, p.z + sign.hz * 0.15);
      post.castShadow = true;
      group.add(post);
    }
    this.scene.add(group);
    return group;
  }

  // Text textures exist only for nearby signs, which keeps phone memory low.
  update(position) {
    for (const sign of this.signs) {
      const d = Math.hypot(sign.x - position.x, sign.z - position.z);
      if (d < 330 && !sign.group) sign.group = this.build(sign);
      else if (d > 400 && sign.group) {
        this.scene.remove(sign.group);
        sign.group.traverse((o) => {
          o.geometry?.dispose();
          if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); }
        });
        sign.group = null;
      }
    }
  }
}
