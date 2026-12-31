// Prépare les visuels de marque et optimise les photos de plats (à lancer une fois).
// Usage : node scripts/prepare-assets.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const BRAND_SRC = "C:/Users/mehditech/.opencode/plan/nqi-brand/logo-1.png";
const PHOTO_SRC = "C:/Users/mehditech/Pictures/nqi-plats";

const PHOTOS = {
  "POULET RIZ.JPG": "poulet-riz",
  "POULET PDT.JPG": "poulet-pdt",
  "POULET DOUCE.JPG": "poulet-douce",
  "CHEVAL RIZ.JPG": "cheval-riz",
  "CHEVAL PDT.JPG": "cheval-pdt",
  "CHEVAL DOUCE.JPG": "cheval-douce",
  "BOEUF RIZ.jpeg": "boeuf-riz",
  "BOEUF PDT.jpeg": "boeuf-pdt",
  "BOEUF DOUCE.jpeg": "boeuf-douce",
};

async function makeLogo() {
  const outDir = path.join(ROOT, "public", "brand");
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Trouver le cercle exact (bounding box des pixels non blancs)
  const { data, info } = await sharp(BRAND_SRC).raw().toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  let minX = info.width, minY = info.height, maxX = 0, maxY = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * ch;
      const white = data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245;
      if (!white) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cx = (minX + maxX + 1) / 2;
  const cy = (minY + maxY + 1) / 2;
  const r = Math.min(maxX - minX + 1, maxY - minY + 1) / 2;
  console.log(`logo source ${info.width}x${info.height} — cercle centre (${cx.toFixed(1)}, ${cy.toFixed(1)}) rayon ${r.toFixed(1)}`);

  for (const size of [1024, 512, 128]) {
    const bmp = await sharp(BRAND_SRC).resize(size, size).png().toBuffer();
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 0.5}" fill="#fff"/></svg>`,
    );
    await sharp(bmp).composite([{ input: mask, blend: "dest-in" }]).png().toFile(path.join(outDir, `logo-nqi-${size}.png`));
  }
  void cx; void cy; void r;
  // icône de l'application (favicon) 128 px
  fs.mkdirSync(path.join(ROOT, "src", "app"), { recursive: true });
  fs.copyFileSync(path.join(outDir, "logo-nqi-128.png"), path.join(ROOT, "src", "app", "icon.png"));
  console.log("✓ logo + icône");
}

async function preparePhotos() {
  const outDir = path.join(ROOT, "public", "photos");
  fs.mkdirSync(outDir, { recursive: true });
  for (const [file, slug] of Object.entries(PHOTOS)) {
    const src = path.join(PHOTO_SRC, file);
    if (!fs.existsSync(src)) {
      console.warn("photo absente :", src);
      continue;
    }
    await sharp(src)
      .rotate()
      .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(path.join(outDir, `${slug}.webp`));
    console.log("✓ photo", slug);
  }
}

await makeLogo();
await preparePhotos();
console.log("Terminé.");
