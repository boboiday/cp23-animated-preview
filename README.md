# CP23 Animated Preview — Cerita Pekerja

Preview pendek **EP23 "Mengganti Barang Perusahaan"** (21 detik, 1080×1920, 30fps)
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
prosedural tetap render, prop GLB dilewati.

## Komposisi

| ID | Durasi | Isi |
| --- | --- | --- |
| `CP23Preview` | 21 detik | Preview EP23 di atas (3D, three.js) |
| `Sample10s` | 10 detik | Raka lembur tak dibayar — 3 shot 2D (stickman, dari repo CP) |

## Cara render

### Laptop (disarankan untuk CP23Preview)

Render 3D di runner gratis GitHub Actions **terlalu lambat** (software GL,
tanpa GPU — render 630 frame melewati batas 60 menit). Di laptop dengan GPU:

```bash
git clone https://github.com/boboiday/cp23-animated-preview.git
cd cp23-animated-preview
npm ci
npx remotion browser ensure
npx remotion render src/index.ts CP23Preview out.mp4 --overwrite
```

Butuh Node 22. Output: `out.mp4` (1080×1920, 30fps, ~21 detik).

### GitHub Actions (hanya untuk Sample10s 2D)

1. Buka tab **Actions** → workflow **Render** → **Run workflow**.
2. Isi composition id (`Sample10s` untuk 2D — render ~24 detik; jangan pilih
   `CP23Preview`, terlalu berat untuk runner gratis).
3. Download MP4 dari **Artifacts → video** (tersimpan 7 hari).

## Tidak ada secret

Pipeline ini tidak butuh API key, token, atau kredensial apa pun — hanya
Node + headless Chrome + repo ini. Jangan commit secret apa pun ke sini.

## Kredit

Skill + pipeline 3D dari
[mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts)
(MIT). Kit stickman 2D (Sample10s) diturunkan dari
[SyedBahjat/claude-stickman-shorts](https://github.com/SyedBahjat/claude-stickman-shorts)
(MIT). Cerita, karakter, dan naskah adalah karya asli Cerita Pekerja.
