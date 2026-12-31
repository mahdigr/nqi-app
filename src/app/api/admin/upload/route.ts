import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { auth } from "@/auth";
import { uploadsDir } from "@/lib/uploads";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let form: FormData | null = null;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucun fichier reçu" }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json(
      { error: "Format non accepté (JPG, PNG, WebP ou AVIF uniquement)" },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Fichier trop lourd (8 Mo maximum)" }, { status: 400 });
  }

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const output = await sharp(input)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const dir = uploadsDir();
    await mkdir(dir, { recursive: true });
    const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.webp`;
    await writeFile(path.join(dir, name), output);
    return NextResponse.json({ url: `/api/uploads/${name}` });
  } catch (e) {
    console.error("[upload] échec", e);
    return NextResponse.json({ error: "Image illisible ou corrompue" }, { status: 400 });
  }
}
