// "El Farolero del Puente": corto animado 2D sobre 3D, 65 s, 1080x1920.
// Un guardián solitario enciende faroles en un puente colgante al caer la noche.

export const FPS = 30;
export const TOTAL = 1950; // 65 s * 30 fps

// ---------------- utilidades de cámara ----------------
export type Cam = { pos: [number, number, number]; look: [number, number, number]; fov?: number; roll?: number };
const full = (c: Partial<Cam>): Cam => ({ pos: [0, 0, 0], look: [0, 0, 0], fov: 40, roll: 0, ...c }) as Cam;
const glide = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as [number, number, number],
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as [number, number, number],
  fov: a.fov ?? 40 + (b.fov ?? 40 - (a.fov ?? 40)) * k,
  roll: a.roll ?? 0 + (b.roll ?? 0 - (a.roll ?? 0)) * k,
});
const dolly = (pos: [number, number, number], look: [number, number, number], k: number, rest: Partial<Cam> = {}): Cam =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: [number, number, number], look: [number, number, number], fov: number, k: number, rest: Partial<Cam> = {}): Cam =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

const T = (f: number) => f / FPS;

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: "day" | "golden" | "night"; crowd: "none" | "guardian"; tau: (t: number) => number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 300,  light: "day",    crowd: "guardian", tau: (t) => t },           // 0-10s: gancho, faroles apagados
  { id: 2, a: 300, b: 900,  light: "golden", crowd: "guardian", tau: (t) => t - 10 },      // 10-30s: recorrido encendiendo faroles
  { id: 3, a: 900, b: 1350, light: "golden", crowd: "guardian", tau: (t) => t - 30 },      // 30-45s: centro del puente, río
  { id: 4, a: 1350, b: 1710, light: "night",  crowd: "guardian", tau: (t) => t - 45 },     // 45-57s: orilla, estrellas
  { id: 5, a: 1710, b: 1950, light: "night",  crowd: "guardian", tau: (t) => t - 57 },     // 57-65s: cierre, faroles brillan
];

// ---------------- cámaras por shot ----------------
const S1a = (f: number) => dolly([6, 9, -20], [0, 7, 0], 1, { fov: 44 });
const S1b = (f: number) => dolly([2, 8, -12], [0, 7, 4], 0.85, { fov: 42, roll: -0.02 });

const S2a = (f: number) => dolly([1, 8, -10], [0, 6, 2], 0.9, { fov: 40 });
const S2b = (f: number) => dolly([-2, 8, -8], [0, 6, 0], 0.8, { fov: 40, roll: 0.02 });

const S3a = (f: number) => dolly([0, 10, -5], [0, 5, 0], 0.9, { fov: 38 });
const S3b = (f: number) => dolly([3, 9, -8], [0, 5, 2], 0.85, { fov: 38 });

const S4a = (f: number) => dolly([-1, 6, -6], [0, 3, -2], 0.9, { fov: 40 });
const S4b = (f: number) => dolly([0, 5, -4], [0, 2, 0], 0.85, { fov: 38, roll: -0.01 });

const S5a = (f: number) => dolly([-3, 12, -15], [0, 6, -5], 0.9, { fov: 42 });

const CAMS: Record<number, { f: number; dur?: number; s: (f: number) => Cam }[]> = {
  1: [{ f: 0, s: S1a }, { f: 150, dur: 60, s: S1b }],
  2: [{ f: 300, s: S2a }, { f: 600, dur: 120, s: S2b }],
  3: [{ f: 900, s: S3a }, { f: 1125, dur: 90, s: S3b }],
  4: [{ f: 1350, s: S4a }, { f: 1530, dur: 90, s: S4b }],
  5: [{ f: 1710, s: S5a }],
};

// ---------------- DOF ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => [number, number, number] };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 300, cInf: 8, focus: () => [0, 6, 2] },
  { f: 900, cInf: 10, focus: () => [0, 5, 0] },
  { f: 1350, cInf: 14, focus: () => [0, 2, -2] },
  { f: 1710, cInf: 5 },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- cámara activa ----------------
export const camAt = (id: number, f: number): Cam => {
  const cams = CAMS[id];
  if (!cams) return full({ pos: [0, 10, -10], look: [0, 0, 0] });
  let cur = full(cams[0].s(f));
  for (let i = 1; i < cams.length; i++) {
    const k = cams[i];
    if (f < k.f) break;
    cur = mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

// ---------------- capas para crossfade (simplificado) ----------------
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    if (f >= s.a && f < s.b) return [{ id: s.id, alpha: 1 }];
  }
  return [{ id: SHOTS[SHOTS.length - 1].id, alpha: 1 }];
};

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// ---------------- estado del puente (siempre intacto en esta historia) ----------------
export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const bridgeState = (id: number, t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });
export const deckY = (z: number, b: BridgeState) => 6.0;

// objetos en primer plano (opcional)
export type Fg = { a: number; b: number; kit: string; pos: [number, number, number]; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
export type V3 = [number, number, number];