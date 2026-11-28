// CP23 preview — Cerita Pekerja EP23 "Mengganti Barang Perusahaan" (preview 21 detik, 504 frame @24fps)
// Diadaptasi dari templates/bridge/story.ts (mromidev/claude-animated-shorts, MIT).
// Yang DIPAKAI dari skill: grammar kamera (glide/push-in/cut), DOF per shot, struktur SHOTS/CAMS/DOF.
// Yang DIGANTI: cerita jembatan (fisika march/deck runtuh) -> 3 shot EP23; dunia jembatan -> jalan + minimarket.
// Fisika jembatan (front/marchPhase/deckY/dll) dipertahankan sebagai STUB hanya supaya import cast.ts/world.ts
// tetap resolve — tidak dipakai oleh staging CP23. TOTAL 504 frame = 21 detik @24fps (bukan 55-70 detik penuh).
// v2 (2026-11-28): 30fps -> 24fps (standar CP, hemat ~20% frame); durasi detik per shot tetap 7 dtk.
// Gaya: karakter 2D datar di dunia 3D ala skill ini (BUKAN chibi CP — itu gaya berbeda).
export const FPS = 24;
export const TOTAL = 504;
export const D0 = 6.0; // ground level jalan utama (sama seperti world bridge)
export const HALF = 27;
export const FILES = [-1.65, -0.55, 0.55, 1.65];
export const ROW_GAP = 1.3;
export const COUNT = 74;
export const PARK: V3 = [70, D0, -75];
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- story physics: STUB (jembatan tidak dipakai di preview ini) ----------------
export const front = (_tau: number) => 0;
export const marchPhase = (_tau: number) => 0;
export const SNAP = 34.62, DROP0 = 36.35, DROP1 = 36.95;
export const amp = (_tau: number) => 0;
export const stomp = (_tau: number) => 1;
export const shapeZ = (_z: number) => 0;
export const dropW = (_z: number) => 0;
export const dropU = (_tau: number) => 0;
export const DROP_H = 6.6;

export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (_z: number, _b: BridgeState) => D0;

// ---------------- shots: EP23, 3 shot x 7 detik ----------------
export type Light = "day" | "golden";
export type Crowd = "march" | "fall" | "water" | "bank" | "tourists" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  // S1 hook: Gilang di jalan, menatap slip gaji (nervous -> shock). Narasi: "Gilang menatap slip gajinya..."
  { id: 1, a: 0, b: 168, light: "day", crowd: "none", tau: (t) => t },
  // S2 konflik: meja kasir minimarket, Bu Ratna stern, Gilang nervous. Narasi: "Akhir shift, kasnya selisih..."
  { id: 2, a: 168, b: 336, light: "day", crowd: "none", tau: (t) => t },
  // S3 pasal: Gilang mengangkat salinan pasal, determined. Narasi: "Peraturan Pemerintah Nomor 36 Tahun 2021, Pasal 65."
  { id: 3, a: 336, b: 504, light: "day", crowd: "none", tau: (t) => t },
];
/** tanpa crossfade (hard cut antar shot, seperti mayoritas pergantian shot di bridge) */
export const XFADE: Record<number, number> = {};
/** tanpa flash putih (nilai di luar jangkauan frame) */
export const FLASH_AT = 1e9;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** layers to draw at frame f: base shot, plus the next shot fading in during a crossfade */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** jembatan selalu utuh (tidak runtuh) — poseBridge di world.ts memakainya, tapi jembatan di luar frame CP23 */
export const bridgeState = (_id: number, _t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });

// ---------------- camera (grammar dari skill: glide smootherstep, push-in tiap hold, cut untuk reframe besar) ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
/** reference camera ease: symmetric smootherstep (attack = release, ~10 f each on a 23 f move) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
/** push-in factor since f0: the subject grows ~rate per frame; `punch` raises it (with 8 f soft edges) for the first n frames */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 24) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
/** dolly push: camera slides toward the look point by factor k */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** zoom push (camera stays put, for lenses next to towers / houses): tan(fov/2) shrinks by k */
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
/** a roll-only move on top of an existing framing */
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// near-left anchorage (stub, tidak dipakai CP23 — dipertahankan untuk import world.ts)
export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];
export const snapEnd = (_snap: number): V3 => [ANCHOR[0], ANCHOR[1], ANCHOR[2]];

// ---- framings (f -> camera); jalan utama kota: x -6..6, z 46..150, ground y = D0 ----
const S1a = (f: number) => dolly([1.6, D0 + 1.7, 60.5], [0, D0 + 1.55, 66], pushK(f, 0, 0.00275), { fov: 40 });
const S1b = (f: number) => dolly([0.9, D0 + 1.6, 62.5], [0, D0 + 1.6, 66], pushK(f, 84, 0.0025, 0.00625, 24), { fov: 36 });
// v2: kamera S2 ditarik mundur/kiri + FOV dilebar supaya wajah Ratna penuh sejak awal shot (v1 terpotong tepi kanan)
const S2a = (f: number) => dolly([4.7, D0 + 2.05, 69.8], [0.35, D0 + 1.35, 76.5], pushK(f, 168, 0.0025), { fov: 46 });
const S2b = (f: number) => dolly([3.8, D0 + 1.85, 71.8], [0.35, D0 + 1.4, 76.5], pushK(f, 252, 0.0025), { fov: 42 });
const S3a = (f: number) => dolly([1.4, D0 + 1.5, 61.5], [0, D0 + 1.7, 66], pushK(f, 336, 0.003125), { fov: 38 });
const S3b = (f: number) => dolly([0.7, D0 + 1.65, 63], [0, D0 + 1.75, 66], pushK(f, 420, 0.0025, 0.00625, 24), { fov: 34 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 84, dur: 24, s: S1b }, // lebih dekat saat ekspresi berubah nervous -> shock
  ],
  2: [
    { f: 168, s: S2a },
    { f: 252, dur: 24, s: S2b },
  ],
  3: [
    { f: 336, s: S3a },
    { f: 420, dur: 24, s: S3b }, // punch saat salinan pasal diangkat
  ],
};

// tanpa impact kicks di preview ini
const KICKS: [number, number][] = [];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a; // metres at the look distance for 3 px x a
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** frame at which the current key's move has finished (for picking billboard views per key, not per frame) */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: () => [0, D0 + 1.55, 66] }, // S1: Gilang tajam, jalan blur
  { f: 168, cInf: 10, focus: () => [0, D0 + 1.3, 77] }, // S2: meja kasir tajam
  { f: 336, cInf: 12, focus: () => [0, D0 + 1.7, 66] }, // S3: Gilang + pasal tajam
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
/** what the lens focuses on (DOF): the DOF table's focus point, else the camera look point */
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

/** near framing objects — kosong di preview (tidak ada prop Kenney GLB di repo skill) */
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
