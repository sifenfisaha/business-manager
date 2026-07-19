import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env and start the database with `docker compose up -d`.",
  );
}

// Reuse the client across hot reloads in development to avoid exhausting connections.
const globalForDb = globalThis as unknown as {
  __bmSql?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__bmSql ??
  postgres(connectionString, {
    max: 10,
    // Neon's pooled endpoint (PgBouncer) works best without named prepared
    // statements. Safe for a direct Postgres connection too.
    prepare: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__bmSql = client;
}

export const db = drizzle(client, { schema, casing: "snake_case" });

export type Database = typeof db;
export { schema };
