import { defineConfig } from "drizzle-kit";

if (!process.env.DATABASE_URL) {
  // Load .env when running drizzle-kit outside Next.js
  process.loadEnvFile?.(".env");
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  casing: "snake_case",
  verbose: true,
  strict: true,
});
