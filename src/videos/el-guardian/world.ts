// "El Farolero del Puente": mundo 3D — puente, cielo, río y faroles colgantes.
import * as THREE from "three";
import { staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { camAt, SHOTS, V3 } from "./story";

// ---------------- cielo degradado ----------------
const makeSky = (light: "day" | "golden" | "night"): THREE.Mesh => {
  const geo = new THREE.SphereGeometry(500, 32, 32);
  let top: string, bot: string;
  if (light === "day") { top = "#87ceeb"; bot = "#e0f7fa"; }
  else if (light === "golden") { top = "#ffb74d"; bot = "#ff8a65"; }
  else { top = "#263238"; bot = "#37474f"; }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color(top) },
      bot: { value: new THREE.Color(bot) },
    },
    vertexShader: `varying vec3 vWorldPosition;\nvoid main(){ vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 top, bot; varying vec3 vWorldPosition;\nvoid main(){ float h = normalize(vWorldPosition).y; h = (h + 1.0) / 2.0; gl_FragColor = vec4(mix(bot, top, h), 1.0); }`,
    side: THREE.BackSide,
    fog: false,
  });
  return new THREE.Mesh(geo, mat);
};

// ---------------- suelo / orilla ----------------
const makeGround = (): THREE.Mesh => {
  const geo = new THREE.PlaneGeometry(200, 200);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color: "#4e342e" });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0;
  m.receiveShadow = true;
  return m;
};

// ---------------- agua ----------------
const makeWater = (): THREE.Mesh => {
  const geo = new THREE.PlaneGeometry(160, 160);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ color: "#263238" });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(0, 0.05, -40);
  m.receiveShadow = true;
  return m;
};

// ---------------- puente colgante simples ----------------
const makeBridge = (): THREE.Group => {
  const g = new THREE.Group();

  // torres
  const towerMat = new THREE.MeshLambertMaterial({ color: "#5d4037" });
  for (const z of [-18, 18]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2, 12, 2), towerMat);
    tower.position.set(0, 6, z);
    tower.castShadow = true; tower.receiveShadow = true;
    g.add(tower);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), towerMat);
    cap.position.set(0, 12.5, z);
    g.add(cap);
  }

  // cuerdas principales
  const ropeMat = new THREE.MeshLambertMaterial({ color: "#4e342e" });
  for (const x of [-3, 3]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 40, 8), ropeMat);
    rope.position.set(x, 6, 0);
    rope.rotation.x = Math.PI / 2;
    rope.castShadow = true;
    g.add(rope);
  }

  // tablones del puente
  const plankMat = new THREE.MeshLambertMaterial({ color: "#5d4037" });
  for (let i = -8; i <= 8; i++) {
    const z = i * 4;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 2.5), plankMat);
    plank.position.set(0, 0.2, z);
    plank.castShadow = true; plank.receiveShadow = true;
    g.add(plank);
  }

  // pasamanos
  const railMat = new THREE.MeshLambertMaterial({ color: "#3e2723" });
  for (const x of [-3, 3]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 40, 6), railMat);
    rail.position.set(x, 2.2, 0);
    rail.rotation.x = Math.PI / 2;
    g.add(rail);
  }

  return g;
};

// ---------------- faroles colgantes del puente ----------------
const makeLanterns = (): THREE.Group => {
  const g = new THREE.Group();
  const lanternGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.4, 8);
  const lanternMat = new THREE.MeshLambertMaterial({ color: "#795548" });
  const glassGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8);
  const glassMat = new THREE.MeshBasicMaterial({ color: "#fff9c4", transparent: true, opacity: 0.6 });

  for (let i = -6; i <= 6; i += 3) {
    const z = i * 3;
    const post = new THREE.Mesh(lanternGeo, lanternMat);
    post.position.set(0, 2, z);
    g.add(post);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(0, 1.7, z);
    g.add(glass);
    const light = new THREE.PointLight("#ffe082", 0, 5);
    light.position.set(0, 1.7, z);
    g.add(light);
    (glass as any).userData = { light, z };
  }
  return g;
};

export class World {
  root = new THREE.Group();
  sky: THREE.Mesh;
  ground: THREE.Mesh;
  water: THREE.Mesh;
  bridge: THREE.Group;
  lanterns: THREE.Group;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;

  constructor() {
    // cielo
    this.sky = makeSky("day");
    this.root.add(this.sky);

    // suelo
    this.ground = makeGround();
    this.root.add(this.ground);

    // agua
    this.water = makeWater();
    this.root.add(this.water);

    // puente
    this.bridge = makeBridge();
    this.root.add(this.bridge);

    // faroles colgantes
    this.lanterns = makeLanterns();
    this.root.add(this.lanterns);

    // luces
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.8);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#fff0d6", 1.0);
    this.sun.castShadow = true;
    this.sun.position.set(10, 20, 10);
    this.root.add(this.sun);
    this.root.add(this.sun.target);
  }

  setLight(light: "day" | "golden" | "night") {
    if (light === "day") {
      this.sky.material = makeSky("day").material;
      this.hemi.color.set("#cfe6ff"); this.hemi.groundColor.set("#6c5c8c");
      this.sun.color.set("#fff0d6"); this.sun.intensity = 1.0;
      this.hemi.intensity = 0.8;
    } else if (light === "golden") {
      this.sky.material = makeSky("golden").material;
      this.hemi.color.set("#ffb74d"); this.hemi.groundColor.set("#ff8a65");
      this.sun.color.set("#ffb74d"); this.sun.intensity = 0.7;
      this.hemi.intensity = 0.6;
    } else {
      this.sky.material = makeSky("night").material;
      this.hemi.color.set("#263238"); this.hemi.groundColor.set("#37474f");
      this.sun.color.set("#455a64"); this.sun.intensity = 0.2;
      this.hemi.intensity = 0.15;
    }
  }

  // encender/apagar faroles colgantes
  setLanterns(lit: boolean) {
    for (const child of this.lanterns.children) {
      if ((child as any).userData?.light) {
        (child as any).userData.light.intensity = lit ? 0.8 : 0;
      }
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / 30;
    const s = SHOTS[id - 1];
    const tau = s.tau(t);

    // cámara
    const c = camAt(id, f);
    cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    cam.rotateZ(c.roll ?? 0);
    cam.fov = c.fov ?? 40;
    cam.near = 0.2; cam.far = 1500;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // luz según escena
    this.setLight(s.light);

    // faroles: encender progresivamente en escena 2 y 3
    if (id === 2) {
      const progress = tau / 20;
      if (progress > 0.3) this.setLanterns(true);
      else this.setLanterns(false);
    } else if (id >= 3) {
      this.setLanterns(true);
    } else {
      this.setLanterns(false);
    }

    // el cielo refleja la luz
    this.sky.position.copy(cam.position);
    this.sky.frustumCulled = false;

    return [0, 6, 0]; // punto de enfoque (centro del puente)
  }
}