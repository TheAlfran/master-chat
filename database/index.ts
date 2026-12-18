import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// Neon Postgres. Use the pooled connection string (host contains "-pooler").
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

export const database = drizzle(pool);
