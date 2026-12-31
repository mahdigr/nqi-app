import path from "node:path";
import { readFile } from "node:fs/promises";
import { uploadsDir } from "@/lib/uploads";

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".avif": "image/avif",
};

/** Sert les photos envoyées depuis l'admin (stockées sur le disque du serveur). */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  const safe = segments.every((s) => /^[a-zA-Z0-9._-]+$/.test(s) && s !== "." && s !== "..");
  if (!safe || segments.length === 0) {
    return new Response("Introuvable", { status: 404 });
  }
  const dir = uploadsDir();
  const filePath = path.join(dir, ...segments);
  if (!filePath.startsWith(dir)) {
    return new Response("Introuvable", { status: 404 });
  }
  try {
    const data = await readFile(filePath);
    const type = TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream";
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}
