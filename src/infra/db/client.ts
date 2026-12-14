import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

export type Database = NodePgDatabase<typeof schema>;
export type DbExecutor = Pick<Database, "select" | "insert" | "update" | "delete" | "execute">;

export interface DatabaseHandle {
  db: Database;
  close(): Promise<void>;
}

export function connect(connectionString: string): DatabaseHandle {
  const pool = new pg.Pool({ connectionString });
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}
