/** État partagé entre les actions serveur de l'admin et les formulaires clients. */
export type ActionState = { ok: boolean; error?: string; success?: string } | null;
