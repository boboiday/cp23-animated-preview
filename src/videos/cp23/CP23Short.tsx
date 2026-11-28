// "The Bridge That Fell for a Song": our original 67 s short in the flat-characters-in-a-3D-toon-world style.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 2 (v2: 4 -> 2).
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { loadDediSprites } from "./dediSprite";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, FLASH_AT, SHOTS, layersAt, dofAt } from "./story";

export const CP23_TOTAL = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("cp23 kit"));
  // kit GLB (kosong — aset Kenney tidak ada) + sprite Dedi dimuat sebelum frame pertama.
  useEffect(() => { Promise.all([loadKit(), loadDediSprites()]).then(([k]) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

/** TEMP DIAGNOSIS (2026-11-28): probe apakah advance R3F benar-benar menggambar di `remotion still`.
 *  HAPUS setelah diagnosis selesai. Log tampil di GHA logs (browser console diteruskan Remotion). */
const DebugProbe: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const [handle] = useState(() => delayRender("cp23 debug"));
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    try {
      const info = gl.info;
      const canvases = document.querySelectorAll("canvas").length;
      // console.error (bukan log/warn): hanya pesan level error browser yang diteruskan Remotion ke GHA logs.
      console.error(`[debug] canvases=${canvases} buffer=${gl.domElement.width}x${gl.domElement.height} size=${size.width}x${size.height} calls=${info.render.calls} tris=${info.render.triangles} programs=${(info as unknown as { programs?: unknown[] }).programs?.length ?? -1}`);
    } catch (e) {
      console.error(`[debug] probe error: ${String(e)}`);
    }
    continueRender(handle);
  }, [gl, size, handle]);
  return null;
};

/** Warm-up: frame pertama di page baru tertangkap blank di `remotion still` (dan video
 *  v1 frame 0 kosong) padahal teks DOM-nya render dan satu advance R3F jalan (~2 dtk
 *  kerja GL per still). Penyebabnya di sisi capture: still men-screenshot permukaan
 *  compositor, yang baru diperbarui saat BeginFrame — dan di page baru dengan
 *  frameloop="never" tidak ada BeginFrame lagi sesudah advance menggambar. Advance
 *  kedua + tunggu dua animation frame memaksa browser mem-present canvas yang sudah
 *  tergambar SEBELUM delayRender diteruskan (race dengan timeout 5 dtk supaya tidak
 *  pernah menggantung render). Jalan sekali saat mount. */
const WarmUp: React.FC = () => {
  const { advance } = useThree();
  const [handle] = useState(() => delayRender("cp23 warm-up"));
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    let cancelled = false;
    (async () => {
      try { advance(performance.now()); } catch { /* advance tidak boleh menggagalkan render */ }
      const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      const timeout = new Promise<void>((r) => setTimeout(r, 5000));
      await Promise.race([
        (async () => { await raf(); await raf(); })(),
        timeout,
      ]);
      if (!cancelled) continueRender(handle);
    })();
    return () => { cancelled = true; };
  }, [advance, handle]);
  return null;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 16, nearScale: 1.2 }), // v2: 24 -> 16 (DOF masih terbaca di stills v2)
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={2}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <WarmUp />
      <DebugProbe />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0, preserveDrawingBuffer: true }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const CP23Short: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const flash = f >= FLASH_AT && f < FLASH_AT + 4 ? [1, 0.75, 0.45, 0.2][f - FLASH_AT] : 0;
  // CP23: big text per shot (penyimpangan sadar dari aturan skill "no captions" — CP butuh teks besar).
  const shotText = f < 168 ? "GAJI DIPOTONG 64%" : f < 336 ? "SELISIH Rp1.250.000" : "PASAL 65 — MAKS 50%";
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170, pointerEvents: "none" }}>
        <div style={{ fontFamily: "sans-serif", fontSize: 88, fontWeight: 900, color: "#ffffff", textAlign: "center", lineHeight: 1.05, textShadow: "0 4px 0 #1d1d1d, 0 0 24px rgba(0,0,0,0.6)", padding: "0 40px" }}>{shotText}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64, pointerEvents: "none" }}>
        <div style={{ fontFamily: "sans-serif", fontSize: 30, fontWeight: 700, color: "#ffffff", background: "rgba(0,0,0,0.55)", padding: "10px 22px", borderRadius: 999 }}>CERITA PEKERJA • EP23 PREVIEW</div>
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
