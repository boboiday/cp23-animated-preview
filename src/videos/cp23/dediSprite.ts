// Dedi sprite-billboard adapter for the CP23 3D preview (v2, 2026-11-28).
//
// Port of the DOM rig `remotion-push/src/kit/DediSpriteRig.tsx` to canvas 2D: the SAME
// part PNGs (crops from dedi-modular-breakdown.jpg — NO redraw, NO retrace) are composed
// onto the Actor canvas (600x1000 design space, feet at y=975) that cast.ts already
// billboards into the 3D world. The sprite therefore gets real 3D placement: correct
// occlusion (counter in S2), DOF blur, fog and the cardShade lighting of the Pen cast.
//
// Figure -> design mapping: figure 138x332 px, floor y=328. Scale S=2.35 maps the
// figure to ~760 design units tall, the same height as the Pen adult cast, so Dedi
// stands eye-to-eye with Bu Ratna. designX = 300 + (figX-69)*S, designY = 975 + (figY-328)*S.
//
// Poses are static per shot (no per-frame animation except the S1 mood swap):
//   S1: worried -> surprised, arms down.  S2: worried, arms down (behind counter).
//   S3: angry, right arm raised (shoulder -50 deg) with an open palm at the paper's
//       bottom edge, so the pasal sheet reads as held.
// Limitation: no blink (faces are static PNGs); expressions swap per shot instead.
import { staticFile } from "remotion";
import { Pen } from "./toon";
import type { CamInfo, Place } from "./cast";

// ---------------- sprite loading (preloaded via delayRender in CP23Short) ----------------
const FILES = [
  "face-worried.png", "face-surprised.png", "face-angry.png",
  "arm-1.png", "arm-2.png", "arm-3.png", "arm-4.png",
  "leg-1.png", "leg-3.png", "leg-4.png",
  "hand-fist.png", "hand-palm.png",
  "vest-front.png", "tie-blade.png",
];
let cache: Map<string, HTMLImageElement> | null = null;
let loading: Promise<Map<string, HTMLImageElement>> | null = null;
/** Load every sprite part once. A single failed file only warns — the draw skips that
 *  part (visible as a gap in stills) instead of failing the whole render. */
export const loadDediSprites = (): Promise<Map<string, HTMLImageElement>> => {
  if (cache) return Promise.resolve(cache);
  if (loading) return loading;
  loading = (async () => {
    const m = new Map<string, HTMLImageElement>();
    await Promise.all(FILES.map((f) => new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => { m.set(f, img); resolve(); };
      img.onerror = () => { console.warn(`[dedi-sprite] gagal load ${f}`); resolve(); };
      img.src = staticFile(`dedi-sprite/${f}`);
    })));
    cache = m;
    return m;
  })();
  return loading;
};
const img = (f: string): HTMLImageElement | undefined => cache?.get(f);

// ---------------- rig geometry (same numbers as DediSpriteRig.tsx) ----------------
/** figure px -> design units */
const S = 2.35;
const DX = (fx: number) => 300 + (fx - 69) * S;
const DY = (fy: number) => 975 + (fy - 328) * S;

type PartSpec = { file: string; cw: number; ch: number; sx: number; sy: number; px: number; py: number; ax: number; ay: number };
/** Draw one part: crop scaled, rotated `rot` deg (screen coords, y down) about its pivot,
 *  pivot placed at the figure anchor. Mirrors the rig's CSS rotate/flip about transform-origin. */
const drawPart = (p: Pen, spec: PartSpec, rot = 0, flip = false) => {
  const im = img(spec.file);
  if (!im) return;
  const g = p.g;
  const w = spec.cw * spec.sx * S, h = spec.ch * spec.sy * S;
  const ox = spec.px * spec.sx * S, oy = spec.py * spec.sy * S;
  g.save();
  g.translate(DX(spec.ax), DY(spec.ay));
  if (rot) g.rotate((rot * Math.PI) / 180);
  if (flip) g.scale(-1, 1);
  g.drawImage(im, -ox, -oy, w, h);
  g.restore();
};

/** Rotate a vector by deg (screen coords, y down) — same as the rig's rotVec. */
const rotVec = (vx: number, vy: number, deg: number) => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return { x: vx * c - vy * s, y: vx * s + vy * c };
};

export type DediMood = "worried" | "surprised" | "angry";
export type DediArm = "straight" | "bent1" | "bent2" | "bent3";
export type DediLeg = "straightL" | "straightR" | "bent";
export type DediHand = "fist" | "palm";
export type DediPose = {
  armL?: DediArm; armR?: DediArm;
  /** shoulder rotation, CSS deg (positive = clockwise on screen, 0 = arm hangs down) */
  shoulderL?: number; shoulderR?: number;
  handL?: DediHand; handR?: DediHand;
  /** extra wrist rotation on top of the shoulder rotation */
  wristL?: number; wristR?: number;
  legL?: DediLeg; legR?: DediLeg;
  /** hip rotation, deg (0 = leg straight down) */
  hipL?: number; hipR?: number;
};

/** Joint balls measured from the crops (centroid of opaque px, top/bottom 30 rows). */
const ARMS: Record<DediArm, { file: string; cropW: number; cropH: number; top: [number, number]; bot: [number, number]; scale: number }> = {
  straight: { file: "arm-4.png", cropW: 33, cropH: 112, top: [15.1, 16.2], bot: [16.6, 94.7], scale: 0.95 },
  bent1: { file: "arm-1.png", cropW: 49, cropH: 109, top: [30.4, 16.7], bot: [31.5, 91.4], scale: 0.95 },
  bent2: { file: "arm-2.png", cropW: 47, cropH: 109, top: [30.3, 16.7], bot: [29.7, 91.6], scale: 0.95 },
  bent3: { file: "arm-3.png", cropW: 42, cropH: 109, top: [24.2, 16.4], bot: [24.8, 91.4], scale: 0.95 },
};
const LEGS: Record<DediLeg, { file: string; cropW: number; cropH: number; hip: [number, number]; scale: number }> = {
  straightL: { file: "leg-1.png", cropW: 73, cropH: 205, hip: [54.5, 16.5], scale: 0.59 },
  straightR: { file: "leg-4.png", cropW: 76, cropH: 205, hip: [17.0, 16.5], scale: 0.59 },
  bent: { file: "leg-3.png", cropW: 92, cropH: 188, hip: [62.3, 16.6], scale: 0.59 },
};
const FACES: Record<DediMood, { file: string; cropW: number; cropH: number }> = {
  worried: { file: "face-worried.png", cropW: 140, cropH: 152 },
  surprised: { file: "face-surprised.png", cropW: 129, cropH: 149 },
  angry: { file: "face-angry.png", cropW: 141, cropH: 148 },
};
const HANDS: Record<DediHand, { file: string; cropW: number; cropH: number; scale: number }> = {
  palm: { file: "hand-palm.png", cropW: 64, cropH: 58, scale: 0.34 },
  fist: { file: "hand-fist.png", cropW: 49, cropH: 51, scale: 0.42 },
};

/** Compose the full figure onto the Actor canvas, in the rig's draw order:
 *  legs (behind vest) -> arms (behind vest) -> vest -> tie -> face -> hands. */
export const drawDedi = (p: Pen, mood: DediMood, pose: DediPose = {}) => {
  const armL = ARMS[pose.armL ?? "straight"], armR = ARMS[pose.armR ?? "straight"];
  const legL = LEGS[pose.legL ?? "straightL"], legR = LEGS[pose.legR ?? "straightR"];
  const handL = HANDS[pose.handL ?? "fist"], handR = HANDS[pose.handR ?? "fist"];
  const face = FACES[mood];
  const shL = pose.shoulderL ?? 0, shR = pose.shoulderR ?? 0;
  // legs
  drawPart(p, { file: legL.file, cw: legL.cropW, ch: legL.cropH, sx: legL.scale, sy: legL.scale, px: legL.hip[0], py: legL.hip[1], ax: 56, ay: 216 }, pose.hipL ?? 0);
  drawPart(p, { file: legR.file, cw: legR.cropW, ch: legR.cropH, sx: legR.scale, sy: legR.scale, px: legR.hip[0], py: legR.hip[1], ax: 82, ay: 216 }, pose.hipR ?? 0, pose.legR === "bent");
  // arms (bent arms: elbow points left in the crop — flipped on the right arm, as in the rig)
  drawPart(p, { file: armL.file, cw: armL.cropW, ch: armL.cropH, sx: armL.scale, sy: armL.scale, px: armL.top[0], py: armL.top[1], ax: 28, ay: 130 }, shL);
  drawPart(p, { file: armR.file, cw: armR.cropW, ch: armR.cropH, sx: armR.scale, sy: armR.scale, px: armR.top[0], py: armR.top[1], ax: 110, ay: 130 }, shR, pose.armR !== "straight");
  // vest + tie
  drawPart(p, { file: "vest-front.png", cw: 93, ch: 147, sx: 1.01, sy: 0.79, px: 46.5, py: 0, ax: 69, ay: 98 });
  drawPart(p, { file: "tie-blade.png", cw: 44, ch: 120, sx: 0.4, sy: 0.4, px: 22, py: 0, ax: 69, ay: 120 });
  // face
  drawPart(p, { file: face.file, cw: face.cropW, ch: face.cropH, sx: 0.8, sy: 0.8, px: face.cropW / 2, py: 135, ax: 69, ay: 112 });
  // wrists + hands (wrist = shoulder anchor + rotated upper-arm vector)
  const wL = rotVec((armL.bot[0] - armL.top[0]) * armL.scale, (armL.bot[1] - armL.top[1]) * armL.scale, shL);
  const wR = rotVec((armR.bot[0] - armR.top[0]) * armR.scale, (armR.bot[1] - armR.top[1]) * armR.scale, shR);
  const wristL = { x: 28 + wL.x, y: 130 + wL.y }, wristR = { x: 110 + wR.x, y: 130 + wR.y };
  drawPart(p, { file: handL.file, cw: handL.cropW, ch: handL.cropH, sx: handL.scale, sy: handL.scale, px: handL.cropW / 2, py: handL.cropH / 2, ax: wristL.x, ay: wristL.y }, shL + (pose.wristL ?? 0));
  drawPart(p, { file: handR.file, cw: handR.cropW, ch: handR.cropH, sx: handR.scale, sy: handR.scale, px: handR.cropW / 2, py: handR.cropH / 2, ax: wristR.x, ay: wristR.y }, shR + (pose.wristR ?? 0));
};

// ---------------- placement (mirrors person() in cast.ts) ----------------
/** Canvas resolution by camera distance — same tiers as tier() in cast.ts. */
const tierFor = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

/** A Dedi sprite-billboard at (x, y, z): same Place shape as person(), so World.update
 *  treats it identically (frustum culling, yaw-to-camera, contact blob, DOF). */
export const dediPlace = (cam: CamInfo, x: number, y: number, z: number, mood: DediMood, pose: DediPose = {}): Place => {
  const d = Math.hypot(cam.pos.x - x, cam.pos.y + 1.2 - y, cam.pos.z - z);
  const [w, h, k] = tierFor(d);
  const key = `dedi|${mood}|${pose.armL ?? "s"}${pose.shoulderL ?? 0}|${pose.armR ?? "s"}${pose.shoulderR ?? 0}|${pose.handL ?? "f"}|${pose.handR ?? "f"}|${pose.legL ?? "L"}|${pose.legR ?? "R"}`;
  return { key, x, y, z, draw: (p) => drawDedi(p, mood, pose), size: [w, h, k] };
};
