import "dotenv/config";
import { defineConfig } from "prisma/config";

// DATABASE_URL is only needed by commands that talk to the database (migrate, seed,
// studio). `prisma generate` runs without it, so CI can build without a database.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
