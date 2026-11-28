# CP23 Animated Preview — Cerita Pekerja

Preview pendek **EP23 "Mengganti Barang Perusahaan"** (21 detik, 1080×1920, 24fps)
dibangun dengan skill
[mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(MIT): karakter kartun 2D datar di dunia 3D (three.js di Remotion).

> ⚠️ Gaya preview ini **BUKAN chibi Cerita Pekerja** — ini gaya skill-nya
> (karakter 2D datar di dunia 3D). Preview ini hanya membuktikan pipeline-nya
> jalan. Episode EP23 yang sebenarnya tetap pakai gaya chibi CP.

## Cerita (21 detik, 3 shot)

Gilang (27), kasir minimarket Makassar, gaji Rp3.500.000 dipotong
Rp2.250.000 (64%) setelah kas selisih Rp1.250.000 + denda Rp1.000.000.
PP 36/2021 Pasal 65 membatasi total potongan gaji maksimal 50%.

| Shot | Isi |
| --- | --- |
| S1 (0–7 dtk) | Hook: Gilang di jalan dengan slip gaji — "GAJI DIPOTONG 64%" |
| S2 (7–14 dtk) | Konflik: kasir, Bu Ratna tegas — "SELISIH Rp1.250.000" |
| S3 (14–21 dtk) | Pasal: Gilang angkat salinan pasal — "PASAL 65 — MAKS 50%" |

Preview ini **tanpa suara** (VO Sulafat menyusul sebagai langkah terpisah).
Tidak ada aset Kenney GLB (tidak termasuk di repo skill) — pohon/semak
prosedural tetap render, prop GLB dilewati. Gilang digambar sebagai **sprite
Dedi** (billboard 3D dari 14 crop sheet modular, 224 KB di `public/dedi-sprite/`,
tanpa gambar ulang); Bu Ratna tetap karakter prosedural Pen. Detail adapter:
`src/videos/cp23/README.md` + `src/videos/cp23/dediSprite.ts`.

## Komposisi

| ID | Durasi | Isi |
| --- | --- | --- |
| `CP23Preview` | 21 detik, 24fps | Preview EP23 di atas (3D, three.js) |
| `Sample10s` | 10 detik, 30fps | Raka lembur tak dibayar — 3 shot 2D (stickman, dari repo CP) |

## Cara render

### GitHub Actions — CP23Preview (v2, sudah dioptimasi)

Render 3D v1 butuh **71 mnt 41 dtk** di runner gratis (software GL, tanpa
GPU). v2 (24fps + shadow 2048 + MSAA 2 + bloom 4 level + skip pose jembatan
+ `--concurrency=4`) menargetkan **di bawah ~45 menit** untuk 504 frame.

1. Buka tab **Actions** → workflow **Render** → **Run workflow**.
2. Isi composition id `CP23Preview` (timeout workflow 120 menit).
3. Download MP4 dari **Artifacts → video** (tersimpan 7 hari).

Atau dari laptop (lihat bawah) dengan script:

```bash
npm run render:cp23
```

### Verifikasi dulu dengan stills (sebelum render penuh)

Workflow **Stills** me-render JPEG per frame yang diminta (default
`0,84,168,252,336,420,503` — awal/pertengahan tiap shot @24fps):

1. Tab **Actions** → workflow **Stills** → **Run workflow**.
2. Isi `frames` (daftar frame, 0-based) dan `composition` (`CP23Preview`).
3. Download dari **Artifacts → stills** dan cek framing tiap shot.
4. Opsional `props` (JSON) untuk A/B efek post, misal
   `{"post":{"bloom":false}}`.

### Laptop (paling cepat, bila ada GPU)

```bash
git clone https://github.com/boboiday/cp23-animated-preview.git
cd cp23-animated-preview
npm ci
npx remotion browser ensure
npm run render:cp23
```

Butuh Node 22. Output: `out.mp4` (1080×1920, 24fps, ~21 detik).

### GitHub Actions — Sample10s 2D (cepat)

1. Buka tab **Actions** → workflow **Render** → **Run workflow**.
2. Isi composition id `Sample10s` (render ~24 detik).
3. Download MP4 dari **Artifacts → video** (tersimpan 7 hari).

## Episode berikut — cara buat

Pola copy template `src/videos/cp23/` → `src/videos/epNN/` (lihat
`src/videos/cp23/README.md` untuk fungsi tiap file + checklist):

1. Salin folder `src/videos/cp23/` ke `src/videos/epNN/`, ganti nama
   `CP23Short` → `EpNNShort` dan `CP23Preview` → `EpNNPreview`.
2. Edit `story.ts`: `FPS`/`TOTAL`/`SHOTS`/`CAMS`/`DOF` (shot, kamera, fokus).
3. Edit `world.ts` → fungsi `stageCP23`: staging karakter + prop per shot.
4. Edit `EpNNShort.tsx`: teks overlay per shot.
5. Daftarkan komposisi baru di `src/Root.tsx`.
6. Verifikasi via workflow **Stills** dulu, baru **Render** penuh.

## Tidak ada secret

Pipeline ini tidak butuh API key, token, atau kredensial apa pun — hanya
Node + headless Chrome + repo ini. Jangan commit secret apa pun ke sini.

## Kredit

Skill + pipeline 3D dari
[mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(MIT). Kit stickman 2D (Sample10s) diturunkan dari
[SyedBahjat/claude-stickman-shorts](https://github.com/SyedBahjat/claude-stickman-shorts)
(MIT). Cerita, karakter, dan naskah adalah karya asli Cerita Pekerja.
