import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL est manquant dans .env");
}

export const prisma = new PrismaClient({
  // Chaque connexion ne sert qu'une fois (nécessaire sur Workers)
  adapter: new PrismaPg({ connectionString, maxUses: 1 }),
  log: ["error"],
});