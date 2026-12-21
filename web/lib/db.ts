import { Pool } from "pg";

const globalForPool = globalThis as unknown as { pool?: Pool };

export function getPool(): Pool {
  if (!globalForPool.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL não definida");
    globalForPool.pool = new Pool({ connectionString, max: 5 });
  }
  return globalForPool.pool;
}
