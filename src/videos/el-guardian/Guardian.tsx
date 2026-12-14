// "El Farolero del Puente": componente Remotion que ensambla mundo + personaje + faroles.
// Personaje dibujado por código (meshes de Three.js), nunca imágenes generadas por IA.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { World } from "./world";
import { SHOTS, camAt, layersAt } from "./story";

export const GUARDIAN_FRAMES = 1950; // 65 s @ 30 fps

// ---------------- personaje: guardián dibujado por código ----------------
export const makeGuardian = (): THREE.Group => {
  const g = new THREE.Group();

  // sombrero
  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.4, 16),
    new THREE.MeshLambertMaterial({ color: "#3d2b1f" })
  );
  hat.position.y = 2.6;
  g.add(hat);

  // cabeza
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 16),
    new THREE.MeshLambertMaterial({ color: "#e0ac69" })
  );
  head.position.y = 2.15;
  g.add(head);

  // cuerpo (abrigo)
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 1.2, 16),
    new THREE.MeshLambertMaterial({ color: "#2c3e50" })
  );
  body.position.y = 1.0;
  g.add(body);

  // brazos
  const armL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.7, 12),
    new THREE.MeshLambertMaterial({ color: "#2c3e50" })
  );
  armL.position.set(-0.62, 0.9, 0);
  armL.rotation.z = 0.4;
  g.add(armL);

  const armR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.7, 12),
    new THREE.MeshLambertMaterial({ color: "#2c3e50" })
  );
  armR.position.set(0.62, 0.9, 0);
  armR.rotation.z = -0.4;
  g.add(armR);

  // manos
  const handL = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshLambertMaterial({ color: "#e0ac69" })
  );
  handL.position.set(-0.85, 0.55, 0);
  g.add(handL);

  const handR = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshLambertMaterial({ color: "#e0ac69" })
  );
  handR.position.set(0.85, 0.55, 0);
  g.add(handR);

  // piernas
  const legL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12),
    new THREE.MeshLambertMaterial({ color: "#3d2b1f" })
  );
  legL.position.set(-0.22, 0.05, 0);
  g.add(legL);

  const legR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12),
    new THREE.MeshLambertMaterial({ color: "#3d2b1f" })
  );
  legR.position.set(0.22, 0.05, 0);
  g.add(legR);

  // zapatos
  const shoeL = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.15, 0.25),
    new THREE.MeshLambertMaterial({ color: "#222" })
  );
  shoeL.position.set(-0.22, -0.4, 0);
  g.add(shoeL);

  const shoeR = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.15, 0.25),
    new THREE.MeshLambertMaterial({ color: "#222" })
  );
  shoeR.position.set(0.22, -0.4, 0);
  g.add(shoeR);

  g.position.y = 0.5;
  return g;
};

// ---------------- farol del personaje ----------------
export const makeLantern = (): THREE.Group => {
  const g = new THREE.Group();

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.5, 12),
    new THREE.MeshLambertMaterial({ color: "#5d4037" })
  );
  post.position.y = 0.25;
  g.add(post);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.4, 12),
    new THREE.MeshLambertMaterial({ color: "#795548" })
  );
  body.position.y = 0.05;
  g.add(body);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12),
    new THREE.MeshBasicMaterial({ color: "#fff9c4", transparent: true, opacity: 0.7 })
  );
  glass.position.y = 0.05;
  g.add(glass);

  const light = new THREE.PointLight("#ffe082", 0, 6);
  light.position.set(0, 0.05, 0);
  g.add(light);

  return g;
};

const useKit = () => {
  const [world, setWorld] = useState<World | null>(null);
  const [handle] = useState(() => delayRender("guardian world"));
  useEffect(() => {
    setWorld(new World());
    continueRender(handle);
  }, [handle]);
  return world;
};

const Inner: React.FC<{ id: number; world: World }> = ({ id, world }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;

  const c = camAt(id, f);
  cam.position.set(c.pos[0], c.pos[1], c.pos[2]);
  cam.up.set(0, 1, 0);
  cam.lookAt(c.look[0], c.look[1], c.look[2]);
  cam.rotateZ(c.roll ?? 0);
  cam.fov = c.fov ?? 40;
  cam.near = 0.2; cam.far = 1500;
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();

  const t = f / 30;
  const s = SHOTS[id - 1];
  const tau = s.tau(t);

  // actualizar mundo (luces, faroles colgantes, cámara)
  const focus = world.update(id, f, cam, scene);

  // --- posición del guardián según escena ---
  let gx = 0, gz = -5, gExpr: "neutral" | "happy" | "tired" = "neutral";
  if (id === 1) { gx = -2; gz = -8; gExpr = "neutral"; }
  if (id === 2) { gx = Math.sin(t * 0.5) * 2; gz = -8 + (tau / 20) * 12; gExpr = "neutral"; }
  if (id === 3) { gx = 0; gz = 0; gExpr = "neutral"; }
  if (id === 4) { gx = -1; gz = -20; gExpr = "tired"; }
  if (id === 5) { gx = 0; gz = -5; gExpr = "happy"; }

  const lanternLit = id >= 2;

  return (
    <>
      {/* mundo 3D (puente, cielo, agua, faroles colgantes) */}
      <primitive object={world.root} dispose={null} />

      {/* personaje: grupo de meshes 3D dibujado por código */}
      <primitive object={makeGuardian()} dispose={false}
        position={[gx, 0, gz]}
        rotation={[0, 0, 0]}
        scale={[1.6, 1.6, 1.6]}
      />

      {/* farol que lleva el personaje (luz + mesh) */}
      {lanternLit && (
        <>
          <primitive object={makeLantern()} dispose={false}
            position={[gx, 1.4, gz]}
          />
          <pointLight
            position={[gx, 1.6, gz]}
            color="#ffe082"
            intensity={0.8 + 0.2 * Math.sin(t * 6)}
            distance={7}
            decay={1}
          />
        </>
      )}
    </>
  );
};

export const GuardianShort: React.FC = () => {
  const f = useCurrentFrame();
  const world = useKit();
  if (!world) return null;

  const layers = layersAt(f);
  const id = layers[0].id;

  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner id={id} world={world} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};