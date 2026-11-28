# CP23 — template episode (kartun 3D, skill claude-animated-shorts)

Preview EP23 "Mengganti Barang Perusahaan": 21 detik, 1080×1920, **24fps**,
504 frame, 3 shot × 7 detik, tanpa suara. Folder ini adalah **template** untuk
episode berikut — salin ke `src/videos/epNN/` dan ikuti checklist di bawah.

> Gaya di sini karakter 2D datar di dunia 3D ala skill — **BUKAN chibi CP**.
> Jangan ubah gaya visual secara kasar; episode CP yang sebenarnya tetap
> menunggu keputusan gaya terpisah.

## Fungsi tiap file

| File | Isi — apa yang diedit di sini |
| --- | --- |
| `story.ts` | **Shot + kamera + lensa.** `FPS`/`TOTAL`, `SHOTS` (batas frame tiap shot), `CAMS` (key kamera: pos/look/fov + durasi glide + push-in), `DOF` (titik fokus + cInf per shot). Semua angka waktu dalam **frame @FPS** — ubah FPS, ubah semua ambang (lihat konversi 30→24fps di bawah). |
| `world.ts` | **Dunia + staging.** `stageCP23(id, f, cam)` menaruh karakter + prop per shot (posisi x/y/z, ekspresi, blink). Juga: shadow map, papan toko, counter kasir, `World.update()` (pose per frame). Jembatan (`poseBridge`) dilewati untuk shot CP 1–3 — jembatan di z ±30 tidak pernah terlihat dari kamera CP (z 60–77, menghadap +z). |
| `dediSprite.ts` | **Sprite Dedi (billboard).** `drawDedi()` merakit part PNG di canvas Actor; `dediPlace()` menaruhnya sebagai `Place`; `loadDediSprites()` preload part. Pose/ekspresi per shot diedit di `world.ts` (`stageCP23`), bukan di sini. |
| `CP23Short.tsx` | **Komposisi + teks overlay + post chain + WarmUp.** `shotText` per shot (ambang frame!), `EffectComposer` (MSAA), `LensBlur` (maxCoC), `makeBloom` (levels), `toggles()` (inputProps `post.*` untuk A/B efek di stills). `CP23_TOTAL = TOTAL`. |
| `Root.tsx` (di `src/`) | **Registrasi komposisi.** Satu baris `<Composition id="CP23Preview" ... fps={24} ... />`. Jangan ubah `SHORT fps:30` milik Sample10s/Cuti10s. |
| `cast.ts` / `toon.ts` / `build.ts` / `paint.ts` / `shade.ts` / `ink.ts` / `lensblur.ts` / `lights.ts` / `grade.ts` / `cardshade.ts` | Mesin dari skill — **jangan diedit** kecuali tahu persis efeknya. Karakter digambar `Pen`/`toon.ts`, dunia dibangun `buildTown`/`world.ts`. |

## Checklist episode baru (copy cp23 → epNN)

1. Salin folder `src/videos/cp23/` → `src/videos/epNN/`; di file baru ganti
   nama `CP23Short` → `EpNNShort`, `stageCP23` → `stageEpNN`, `CP23_TOTAL` →
   `EpNN_TOTAL`, `CP23Preview` → `EpNNPreview`.
2. `story.ts`: sesuaikan `TOTAL` (= detik × FPS), `SHOTS` (a/b per shot),
   `CAMS` (framing per shot), `DOF` (fokus per shot). Semua ambang waktu
   dalam frame — 1 detik = 24 frame.
3. `world.ts`: tulis staging tiap shot di `stageEpNN` (karakter, posisi,
   ekspresi, prop). Prop kertas/kartu: `out.fx.push({ key, x, y, z, w, h, rot })`
   — ingat kamera menghadap +z, jadi screen-right ≈ arah **−x dunia**;
   jangan taruh prop di depan wajah (x ≈ 0 di depan karakter).
4. `EpNNShort.tsx`: teks overlay per shot (ambang frame = batas shot).
5. `src/Root.tsx`: daftarkan `<Composition id="EpNNPreview" ... />`.
6. `npx tsc --noEmit` — harus 0 error baru (1 error pre-existing di
   `Cuti10s.tsx` milik remote main dibiarkan).
7. **Verifikasi via workflow Stills dulu** (Actions → Stills → frames
   awal/tengah tiap shot): wajah penuh, prop tidak menutupi wajah, karakter
   terlihat sejak frame 0. Baru dispatch workflow **Render** penuh.

## Sprite Dedi (billboard, v2.1 — 2026-11-28)

Gilang digambar sebagai **sprite Dedi** (crop sheet modular, likeness disetujui
Avenir), BUKAN karakter prosedural Pen. Adapter: `dediSprite.ts`.

- **File sprite** (14 file, 224 KB) di `public/dedi-sprite/` — ikut ter-commit
  ke repo supaya render GHA bisa memakainya: 3 wajah (worried/surprised/angry),
  4 lengan, 3 kaki, 2 tangan, rompi, dasi. Dilarang gambar ulang — semua part
  adalah crop `dedi-modular-breakdown.jpg`.
- **Cara kerja:** `drawDedi()` merakit part-part itu di canvas 2D (math sama
  persis dengan `DediSpriteRig.tsx`: pivot/anchor/skala/rotasi bahu) ke dalam
  canvas Actor 600×1000 (kaki y=975, skala 2.35 ≈ tinggi figur Pen). `dediPlace()`
  menaruhnya sebagai `Place` biasa — oklusi, DOF, dan bayangan kontak jalan
  seperti karakter Pen. Bu Ratna tetap Pen.
- **Ekspresi per shot:** S1 worried → surprised (ganti di frame 84), S2 worried,
  S3 angry (tidak ada sprite stern/determined — angry yang paling dekat).
  S3: lengan kanan terangkat (shoulder −50°) + telapak terbuka di tepi bawah
  kertas pasal, supaya kertas terbaca dipegang.
- **Batasan:** tanpa kedip (wajah PNG statis); tangan tidak menggenggam prop
  secara harfiah — kertas tetap Fx terpisah. Campuran raster chibi di dunia 3D
  vektor dinilai JUJUR dari contact sheet (lihat laporan).
- **Preload:** `loadDediSprites()` di `CP23Short.tsx` (delayRender "cp23 kit").
  Satu file gagal load hanya warn di log — gambar bagian itu bolong di stills,
  bukan gagal render.

## Frame pertama blank — WarmUp (v2, 2026-11-28)

Diagnosis via stills v1: **semua** still fresh-page blank (canvas 3D kosong,
teks DOM render) — bukan soal kamera S1, melainkan frame pertama di page baru
tertangkap sebelum canvas sempat di-present (video v1 frame 0 blank, frame 1+
normal). **Kesimpulan akhir (terbukti di video v2): WarmUp TIDAK
memperbaiki** — frame 0–1 video final tetap blank (1 frame blank per page
render; concurrency 2 → 2 frame blank = 0,08 dtk). Penyebabnya di sisi
capture compositor (`Page.captureScreenshot` menangkap permukaan pre-draw),
bukan di advance/delayRender. WarmUp dibiarkan di kode (tidak merugikan),
tapi jangan andalkan untuk memperbaiki frame 0. Konsekuensi praktis:
**stills 3D selalu blank** — verifikasi staging/sprite pakai partial render
(input `frames` di `render.yml`), bukan `remotion still`.

## Konversi frame 30fps → 24fps (catatan v2, 2026-11-28)

Durasi detik per shot tetap — yang berubah hanya angka frame (×0,8):

- `FPS` 30→24, `TOTAL` 630→504; shot: S1 0–168, S2 168–336, S3 336–504.
- `CAMS` keys: S1b 105→84, S2a 210→168, S2b 315→252, S3a 420→336, S3b 525→420;
  durasi move 30→24; `pushK` rate ×1,25 dan punch `n` 30→24.
- `DOF` keys 210→168, 420→336; `world.ts` ambang ekspresi S1 `f < 105` → `f < 84`;
  `CP23Short.tsx` ambang teks `f<210`→`f<168`, `f<420`→`f<336`.
- `blinkAt` periode 90→72 frame (tetap 3 detik). `cast.ts` memakai `FPS`
  simbolis — ikut berubah otomatis.

## Optimasi render v2 (2026-11-28)

Baseline v1: 71 mnt 41 dtk (630 frame @30fps, ~6,8 dtk/frame) di runner gratis.
**Hasil v2 (terukur, run GHA 46133267877, 28 Nov 2026): 38 mnt 41 dtk**
render (job ~39 mnt) untuk 504 frame — 46% lebih cepat, target <45 mnt
tercapai. Yang dipakai:

- 24fps (504 frame, hemat ~20%).
- Shadow map 4096→2048 (`world.ts`).
- `EffectComposer` multisampling 4→2, bloom levels 6→4, `LensBlur` maxCoC 24→16
  (`CP23Short.tsx`) — ketiganya dicek via partial render: tampilan tidak rusak
  (DOF masih terbaca, bandingkan contact sheet v1 vs v2).
- `poseBridge()` dilewati untuk shot CP 1–3 (`world.ts` `World.update()`).
- `render.yml` + `package.json`: `--concurrency=2`. **Jangan 4** — 4 page
  SwiftShader bersamaan membuat page timeout 33 dtk (frame 5/88) dan 2 dari
  4 partial render gagal; 2 stabil. Efek tiap optimasi tidak diukur
  terpisah — angka di atas adalah hasil gabungan (frame efektif ~4,6 dtk;
  per page ~9,2 dtk karena 2 page berbagi 4 vCPU).

Yang **tidak** diubah: resolusi 1080×1920, InkPass, grade/tone mapping, palet/gaya.
