import { neon } from "@neondatabase/serverless";

/**
 * Server-only Neon database client.
 * Never import this module into a Client Component.
 */
export function getDb() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  return neon(connectionString);
}
