# Image Sources and Licensing Record — Maharaj Ji Ram Jyoti

All production visual assets are stored locally under `public/` and `public/images/` (zero external hotlinking).

---

## 1. Authentic Maharaj Ji & Sacred Ashram Photographs (Wikimedia Commons)

| Local Asset | Dimensions | Wikimedia Commons Source | Author / Uploader | Verified License | Usage Location |
|---|---|---|---|---|---|
| `public/images/maharaj-ji.webp` | `453 × 640` | [File:Neemkaroli 14.jpg](https://commons.wikimedia.org/wiki/File:Neemkaroli_14.jpg) | `Prabhard` | Public Domain (`PD-self`) | Homepage Hero portrait, Darshan Gallery |
| `public/images/maharaj-ji-emblem.webp` | `256 × 256` | Derived (aspect-preserving portrait crop of `File:Neemkaroli 14.jpg`) | `Prabhard` | Public Domain (`PD-self`) | Circular brand logo (Header, Footer, Offline page) |
| `public/favicon.png`, `public/apple-icon.png`, `public/icon-192.png`, `public/icon-512.png` | `64`, `180`, `192`, `512` | Derived circular emblem from `File:Neemkaroli 14.jpg` | `Prabhard` | Public Domain (`PD-self`) | Browser favicon, Apple touch icon, PWA manifest icons |
| `public/images/maharaj-ji-blessing.webp` | `450 × 700` | [File:Shri Neem Karoli Baba.png](https://commons.wikimedia.org/wiki/File:Shri_Neem_Karoli_Baba.png) | `HelloDolly89` | `CC0 1.0` (Public Domain) | Maharaj Ji Introduction (`#maharaj`), Darshan Gallery |
| `public/images/maharaj-ji-murti-kainchi.webp` | `720 × 715` | [File:Statue and Samadhi of Neem Karoli Baba at Kainchi Dham.jpg](https://commons.wikimedia.org/wiki/File:Statue_and_Samadhi_of_Neem_Karoli_Baba_at_Kainchi_Dham.jpg) | `Kartik Paliwal` | `CC BY-SA 4.0` | Inspiration Section (`#maharaj-inspiration`), Darshan Gallery |
| `public/images/maharaj-ji-ramdass-library.webp` | `800 × 600` | [File:Neem Karoli Baba Sculpture in Ram Dass Library.jpg](https://commons.wikimedia.org/wiki/File:Neem_Karoli_Baba_Sculpture_in_Ram_Dass_Library.jpg) | `Ken Wieland` | `CC BY-SA 2.0` | Darshan Gallery |
| `public/images/kainchi-dham-morning.webp` | `960 × 720` | [File:Early morning Glimpse of Kainchi Dham Nainital 2023.jpg](https://commons.wikimedia.org/wiki/File:Early_morning_Glimpse_of_Kainchi_Dham_Nainital_2023.jpg) | `25 Cents FC` | `CC BY-SA 3.0` | Global Ram Naam Sankalp (`#global-ram-naam`), Darshan Gallery |
| `public/images/vrindavan-samadhi-mandir.webp` | `720 × 1087` | [File:Neem Karoli Baba, Samadhi Mandir, Vrindavan.JPG](https://commons.wikimedia.org/wiki/File:Neem_Karoli_Baba,_Samadhi_Mandir,_Vrindavan.JPG) | `Ekabhishek` | `CC BY-SA 4.0` | Daily Bhakti Calendar badge, Darshan Gallery |

*Note: Attribution for CC BY-SA images is displayed directly in the Darshan Gallery captions and recorded here.*

---

## 2. Original Lord Hanuman Ji Devotional Illustrations

All four Hanuman Ji devotional watercolor/gouache artworks were created specifically for this project (no third-party copyright restrictions, consistent style and color palette):

| Local Asset | Dimensions | Composition | Usage Location |
|---|---|---|---|
| `public/images/hanuman-ji.webp` | `720 × 960` | Meditative Hanuman Ji seated in anjali mudra beside a brass diya | Ram Naam Jaap companion card (`#jaap`), Hanuman Bhakti Gallery (`#hanuman-bhakti`) |
| `public/images/hanuman-ji-pranam.webp` | `720 × 960` | Hanuman Ji standing gracefully in humble pranam (folded hands) | Hanuman Bhakti Gallery (`#hanuman-bhakti`) |
| `public/images/hanuman-ji-gada.webp` | `720 × 960` | Hanuman Ji standing calmly in abhaya assurance holding a traditional brass gada | Hanuman Bhakti Gallery (`#hanuman-bhakti`) |
| `public/images/hanuman-ji-bhakti.webp` | `720 × 960` | Hanuman Ji seated reading Shri Ram Naam from a palm-leaf pothi beside diya & tulsi | Bhakti Library badge (`#bhakti-library-expanded`), Hanuman Bhakti Gallery (`#hanuman-bhakti`) |

---

## 3. 3D Model & PBR Texture Assets

| Local Asset | Size | Source & Package | Verified License | Usage Location |
|---|---|---|---|---|
| `public/models/anatomical-hand-photorealistic.glb` | `8,351,612` bytes | Blender 5.3.1 sculpted & Cycles 2K-baked anatomical right hand (`Dakshina Hasta` chirality-repaired `det=+1`) + cotton sleeve cuff; derived from `anatomical-hand.glb` (MakeHuman/MPFB CC0) + Poly Haven `cotton_jersey` CC0 (`colormass, Rico Cilliers`) | `CC0 1.0 Universal` (https://polyhaven.com/license) | Primary Desktop 3D Japa Mala experience (`components/mala-3d-canvas.tsx`) |
| `public/models/anatomical-hand-photorealistic-mobile.glb` | `3,978,524` bytes | Mobile-optimized (`1K` Cycles PBR textures + sculpted base geometry + cotton cuff) sibling of `anatomical-hand-photorealistic.glb` | `CC0 1.0 Universal` | Mobile 3D Japa Mala tier (`data-quality-tier="mobile"`) |
| `public/models/rudraksha-five-mukhi.glb` | `853,376` bytes | Blender 5.3.1 sculpted 5-mukhi botanical *Elaeocarpus ganitrus* seed (`1,280` faces, `512x512` Cycles PBR) + Poly Haven `bark_brown_01` CC0 (`Rob Tuytel`, downloaded `2026-12-26`, `assets/cc0/PROVENANCE.json`) | `CC0 1.0 Universal` (https://polyhaven.com/license) | 108 counting beads + Sumēru bead (`InstancedMesh`) |
| `public/textures/hand/`, `public/textures/rudraksha/`, `public/textures/cord/` | Various | Cycles-baked 2K/1K skin/nail/AO maps, 512px Rudraksha seed maps, and 512px cotton prayer cord maps (`cotton_jersey` CC0 + `studio_small_08` CC0 lighting by `Sergej Majboroda, Greg Zaal`, `assets/cc0/PROVENANCE.json`) | `CC0 1.0 Universal` | 3D PBR materials & mobile/desktop profiles |
| `public/models/anatomical-hand.glb` | `506,476` bytes | Posable anatomical right hand — Innerscene (based on MakeHuman / MPFB body, skeleton & skin mesh; mirror verified at `chenzhiyong1994/model-space`, SHA-256 `d1705ec1317516e79deb5c5ce4ef34e69bf6315bba9025e8a7374fbd0c745f47`) | `CC0 1.0 Universal` (Public Domain, preserved at `public/models/ANATOMICAL_HAND_LICENSE.txt`) | Preserved Phase 17A.49 base & `?handModel=legacy` fallback (`components/mala-3d-canvas.tsx`) |
| `public/models/webxr-right-hand.glb` | `94,004` bytes | `@webxr-input-profiles/assets` (`dist/profiles/generic-hand/right.glb`) — Immersive Web Working Group (`immersive-web/webxr-input-profiles`) | `MIT License` (Copyright 2019 Amazon, preserved at `public/models/LICENSE.txt`) | Preserved legacy 3D asset |
