import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js";
import { createPhysicsWorld, FIXED_DT } from "./physics/PhysicsWorld.js";
import { buildBeloniaSlice } from "./world/BeloniaSlice.js";
import { RaycastCar } from "./vehicle/RaycastCar.js";
import { InputManager } from "./input/InputManager.js";
import { VehicleCamera } from "./camera/VehicleCamera.js";
import { RoadNetwork } from "./world/roads/RoadNetwork.js";
import { ChunkManager } from "./world/streaming/ChunkManager.js";
import { PLACES } from "./world/WorldConfig.js";
import { buildMatabari } from "./world/locations/matabari/MatabariScene.js";
import { buildPalaces } from "./world/locations/palaces/PalaceSites.js";
import { SignManager } from "./signage/SignManager.js";
import { MiniMap } from "./ui/MiniMap.js";
import { HUD } from "./ui/HUD.js";
import { Trips } from "./game/Trips.js";
import { EngineSound } from "./audio/EngineSound.js";

const mount = document.getElementById("scene-container");
const hud = new HUD();
const sound = new EngineSound();
let trips;
let matabari;
let signs;
let palaces;
let network, chunks, miniMap, sun;
let gameStarted = false;
let paused = false;
let physics;
let car;
let controls;
let vehicleCamera;
let worldVisuals;
let renderer;
let accumulator = 0;
let previousTime = 0;
let lastLocation = "Belonia Road Test Area";

function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({
    antialias: !matchMedia("(pointer: coarse)").matches,
    alpha: false,
    powerPreference: "high-performance"
  });
  const coarse = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.2 : 1.6));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

function addLighting(scene) {
  scene.add(new THREE.HemisphereLight(0xe0f0e8, 0x59644a, 1.65));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2);
  sun.position.set(-65, 110, 45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -150;
  sun.shadow.camera.right = 150;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
}

function setPaused(value) {
  if (!gameStarted) return;
  paused = typeof value === "boolean" ? value : !paused;
  hud.setPaused(paused);
}

function resetVehicle() {
  if (!car) return;
  // Away from Belonia, reset onto the closest road rather than returning home.
  const p = car.getPosition(), r = network.nearest(p.x, p.z);
  car.reset(Math.hypot(p.x, p.z) > 340 && r ? r : undefined);
  chunks.update(car.getPosition(), 49);
}

function syncUI() {
  if (!car || !worldVisuals) return;
  const pos = car.getPosition();
  const town = PLACES.find((t) => Math.hypot(t.x - pos.x, t.z - pos.z) < 120);
  const road = network.nearest(pos.x, pos.z)?.road;
  lastLocation = town?.name ?? (Math.hypot(pos.x, pos.z) < 300 ? "Belonia" : road ? `${road.from} – ${road.to}`.replace(/(east|west)(Gate)?/g, "Belonia") : "Off road");
  hud.update(car, lastLocation);
}

function animate(now) {
  requestAnimationFrame(animate);
  if (!renderer || !car || !physics) return;
  const frameDt = Math.min((now - previousTime) / 1000 || 0, 0.1);
  previousTime = now;

  const inputFrame = controls.getFrame(); // read while paused so a gamepad can resume
  if (gameStarted && !paused) {
    accumulator = Math.min(accumulator + frameDt, 0.25);
    while (accumulator >= FIXED_DT) {
      car.step(inputFrame);
      accumulator -= FIXED_DT;
    }
    car.syncVisual(frameDt);
    syncUI();
    const here = car.getPosition();
    chunks.update(here);
    matabari.update(here);
    signs.update(here);
    palaces.update(here);
    miniMap.update(here);
    sun.position.set(here.x - 65, here.y + 110, here.z + 45);
    sun.target.position.copy(here);
    trips.update(frameDt, car.getPosition(), car.getQuaternion());
  } else {
    accumulator = 0;
  }

  sound.update(car.getSpeedKmh(), inputFrame.throttle, !gameStarted || paused || document.hidden);
  vehicleCamera.update(car, frameDt || FIXED_DT);
  renderer.render(physics.scene, vehicleCamera.camera);
}

async function boot() {
  try {
    renderer = makeRenderer();
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    addLighting(scene);
    const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 700);

    const rapierWorld = await createPhysicsWorld();
    physics = { ...rapierWorld, scene };
    worldVisuals = buildBeloniaSlice(scene, physics.world);
    car = new RaycastCar(physics.RAPIER, physics.world, scene);
    network = new RoadNetwork();
    chunks = new ChunkManager(physics.RAPIER, physics.world, scene, network);
    chunks.update(car.getPosition(), 49);
    miniMap = new MiniMap(network);
    matabari = buildMatabari(scene, physics.world);
    palaces = buildPalaces(scene, physics.world);
    worldVisuals.cameraBlockers.push(...palaces.blockers);
    window.addEventListener("keydown", (e) => {
      const node = { KeyU: { x: -522, z: -1931 }, KeyN: { x: -369, z: -832 } }[e.code];
      if (!node || e.repeat || !gameStarted) return;
      car.reset({ ...node, y: 0, dx: -1, dz: 0 });
      chunks.update(car.getPosition(), 49);
    });
    signs = new SignManager(scene, physics.world, network);
    signs.update(car.getPosition());
    worldVisuals.cameraBlockers.push(...matabari.blockers);
    window.addEventListener("keydown", (e) => {
      if (e.code !== "KeyT" || e.repeat || !gameStarted) return;
      car.reset({ x: 388, y: 0, z: -866, dx: 1, dz: 0 }); // quick travel to the temple approach
      chunks.update(car.getPosition(), 49);
    });
    sun = scene.children.find((o) => o.isDirectionalLight);
    scene.add(sun.target);
    vehicleCamera = new VehicleCamera(camera, worldVisuals.cameraBlockers);

    trips = new Trips(scene, document.getElementById("trip"));
    window.addEventListener("keydown", (e) => { if (e.code === "KeyM" && !e.repeat) sound.muted = !sound.muted; });
    document.addEventListener("visibilitychange", () => { if (document.hidden) setPaused(true); });

    window.addEventListener("keydown", (e) => { if (e.code === "KeyL" && !e.repeat && car.animation) car.animation.headlights = !car.animation.headlights; });

    controls = new InputManager({
      onCamera: () => {
        const mode = vehicleCamera.nextMode();
        document.getElementById("camera-button").textContent = `CAMERA · ${mode}`;
      },
      onPause: () => setPaused(),
      onReset: resetVehicle
    });

    document.getElementById("start-button").addEventListener("click", () => {
      sound.start();
      gameStarted = true;
      paused = false;
      hud.setStarted(true);
      previousTime = performance.now();
    });
    document.getElementById("resume-button").addEventListener("click", () => setPaused(false));

    window.addEventListener("resize", () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    window.addEventListener("gamepadconnected", (event) => {
      document.getElementById("location").textContent = `Controller connected · ${event.gamepad.id.slice(0, 34)}`;
    });

    vehicleCamera.update(car, 1 / 60);
    requestAnimationFrame(animate);
  } catch (error) {
    console.error(error);
    hud.showError(error);
  }
}

boot();
