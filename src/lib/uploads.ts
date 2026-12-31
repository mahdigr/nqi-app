import path from "node:path";

/** Dossier des photos envoyées depuis l'admin (volume Docker en production). */
export function uploadsDir(): string {
  return process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
}
