import "server-only";
import { Pool, types, type PoolClient } from "pg";

types.setTypeParser(20, Number); // BIGINT
types.setTypeParser(1082, (v: string) => v); // DATE giữ dạng yyyy-mm-dd

const g = globalThis as unknown as { tmPool?: Pool };
function pool() {
  if (!g.tmPool) {
    if (!process.env.DATABASE_URL) throw new Error("Chưa có DATABASE_URL trong tệp .env");
    g.tmPool = new Pool({ connectionString: process.env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
    g.tmPool.on("error", (e) => console.error("PostgreSQL:", e.message));
  }
  return g.tmPool;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function q<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query(sql, params)).rows as T[];
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

/** Ngày hôm nay theo giờ Việt Nam. */
export const TODAY = "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";
