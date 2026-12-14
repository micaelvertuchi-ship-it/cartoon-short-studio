// "El Farolero del Puente": personajes y efectos dibujados por código.
// Reglamento del estudio: personajes SIEMPRE de código, nunca imágenes generadas por IA.

import * as THREE from "three";

// ---------------- pluma de dibujo (estilo bridge/cast.ts) ----------------
export class Pen {
  constructor(private g: CanvasRenderingContext2D) {}
  poly(pts: [number, number][], fill: string, stroke: string = "none", lw = 2) {
    if (pts.length === 0) return;
    this.g.beginPath();
    this.g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) this.g.lineTo(pts[i][0], pts[i][1]);
    this.g.closePath();
    if (fill !== "none") { this.g.fillStyle = fill; this.g.fill(); }
    if (stroke !== "none") { this.g.strokeStyle = stroke; this.g.lineWidth = lw; this.g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string, stroke: string = "none", lw = 2, start = 0, end = Math.PI * 2) {
    this.g.beginPath();
    this.g.ellipse(cx, cy, rx, ry, 0, start, end);
    if (fill !== "none") { this.g.fillStyle = fill; this.g.fill(); }
    if (stroke !== "none") { this.g.strokeStyle = stroke; this.g.lineWidth = lw; this.g.stroke(); }
  }
  line(p1: [number, number], p2: [number, number], col: string, lw = 2) {
    this.g.beginPath(); this.g.moveTo(p1[0], p1[1]); this.g.lineTo(p2[0], p2[1]);
    this.g.strokeStyle = col; this.g.lineWidth = lw; this.g.stroke();
  }
  text(txt: string, x: number, y: number, col: string, size = 20, font = "sans-serif") {
    this.g.fillStyle = col; this.g.font = `bold ${size}px ${font}`; this.g.textAlign = "center"; this.g.textBaseline = "middle";
    this.g.fillText(txt, x, y);
  }
}

// ---------------- paleta ----------------
const C_SKIN = "#e0ac69";
const C_HAIR = "#3d2b1f";
const C_COAT = "#2c3e50";
const C_COAT_DIM = "#1a252f";
const C_LANTERN = "#f4a261";
const C_LIGHT = "#ffe082";
const C_ROPE = "#5d4037";

// ---------------- personaje: guardián ----------------
export const drawGuardian = (p: Pen, t: number, expr: "neutral" | "happy" | "tired" = "neutral") => {
  const s = 1;
  const blink = Math.sin(t * 3) > 0.95 ? 1 : 0;

  // sombra en el suelo
  p.ell(0, 95, 40, 12, "rgba(0,0,0,0.25)", "none", 0);

  // cuerpo (abrigo)
  p.poly([[-22, 20], [-22, -40], [22, -40], [22, 20]], C_COAT, C_COAT_DIM, 3);
  p.line([-15, -40], [-15, 20], C_COAT_DIM, 1);
  p.line([15, -40], [15, 20], C_COAT_DIM, 1);

  // brazos
  p.line([-22, -25], [-40, -10], C_COAT_DIM, 4);
  p.line([22, -25], [40, -10], C_COAT_DIM, 4);

  // manos sosteniendo farol
  p.ell(-42, -12, 6, 6, C_SKIN, C_COAT_DIM, 2);
  p.ell(42, -12, 6, 6, C_SKIN, C_COAT_DIM, 2);

  // cabeza
  p.ell(0, -55, 18, 20, C_SKIN, C_COAT_DIM, 3);

  // cabello
  p.poly([[-18, -58], [-10, -70], [10, -70], [18, -58]], C_HAIR, C_HAIR, 0);

  // cejas
  p.line([-8, -66], [-4, -68], C_HAIR, 3);
  p.line([4, -68], [8, -66], C_HAIR, 3);

  // ojos
  const eyeOpen = blink === 0;
  if (eyeOpen) {
    p.ell(-7, -63, 3, 4, "#222", "#000", 1);
    p.ell(7, -63, 3, 4, "#222", "#000", 1);
  } else {
    p.line([-10, -63], [-4, -63], C_HAIR, 2);
    p.line([4, -63], [10, -63], C_HAIR, 2);
  }

  // nariz
  p.line([0, -59], [0, -55], C_COAT_DIM, 2);

  // boca según expresión
  if (expr === "happy") {
    p.poly([[-5, -48], [5, -48], [3, -44], [0, -42], [-3, -44]], "#8e24aa", "#6a1b9a", 2);
  } else if (expr === "tired") {
    p.line([-6, -49], [6, -49], C_HAIR, 2);
  } else {
    p.line([-5, -50], [5, -50], C_HAIR, 2);
  }

  // piernas
  p.line([-10, 20], [-14, 45], C_COAT_DIM, 4);
  p.line([10, 20], [14, 45], C_COAT_DIM, 4);
  // zapatos
  p.ell(-14, 48, 7, 4, "#222", "#000", 1);
  p.ell(14, 48, 7, 4, "#222", "#000", 1);
};

// ---------------- farol ----------------
export const drawLantern = (p: Pen, lit: boolean, t: number) => {
  const glow = lit ? (0.7 + 0.3 * Math.sin(t * 6)) : 0;
  const body = lit ? "#ffcc4a" : "#8d6e63";
  const rim = lit ? "#ffe082" : "#5d4037";

  // poste
  p.line([0, 0], [0, 40], rim, 6);
  // base del farol
  p.poly([[-14, 0], [-14, 16], [14, 16], [14, 0]], rim, "#3e2723", 3);
  // vidrio
  p.poly([[-12, 2], [-12, 14], [12, 14], [12, 2]], body, "#37474f", 2);
  // llama / luz
  if (lit) {
    p.ell(0, 8, 8 + glow * 2, 10 + glow * 3, C_LIGHT, "#ffeb3b", 2);
    p.ell(0, 6, 4, 4, "#fff", "none", 0);
  }
  // asa
  p.line([-12, 2], [-16, -4], rim, 2);
  p.line([12, 2], [16, -4], rim, 2);
  p.line([-16, -4], [16, -4], rim, 2);
};

// ---------------- tipos locales ----------------
export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; mirror?: boolean; size?: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number };

export const q = (v: number, n = 120) => Math.round(v * n) / n;

export const placeGuardian = (x: number, y: number, z: number, scale = 1, expr: "neutral" | "happy" | "tired" = "neutral", t: number): Place => ({
  key: `guardian|${expr}|${q(t)}`,
  x, y, z, scale, mirror: false,
  draw: (p) => drawGuardian(p, t, expr),
  size: [200, 340, 1],
});

export const placeLantern = (x: number, y: number, z: number, lit: boolean, t: number): Place => ({
  key: `lantern|${lit}|${q(t)}`,
  x, y, z, scale: 0.8, mirror: false,
  draw: (p) => drawLantern(p, lit, t),
  size: [60, 100, 1],
});