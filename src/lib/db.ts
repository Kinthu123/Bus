import "server-only";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import { env } from "@/lib/env";

// One shared pool per server process. On Vercel each function instance gets its own,
// so the limit stays small (see spec 0001).
const globalForDb = globalThis as unknown as { dbPool?: Pool };

function createPool(): Pool {
  const e = env();
  return mysql.createPool({
    host: e.DB_HOST,
    port: e.DB_PORT,
    user: e.DB_USERNAME,
    password: e.DB_PASSWORD,
    database: e.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: 5,
    // TiDB Cloud requires TLS; XAMPP runs without it.
    ssl: e.DB_SSL ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
    dateStrings: true,
    decimalNumbers: true,
  });
}

function createPoolWithTimezone(): Pool {
  const p = createPool();
  // Bangkok time on every connection so CURRENT_TIMESTAMP / CURDATE() match on
  // XAMPP (laptop clock) and TiDB (UTC). Numeric offset: no time zone tables needed. (spec 0002, AC-8)
  p.pool.on("connection", (conn) => {
    conn.query("SET time_zone = '+07:00'");
  });
  return p;
}

export const pool: Pool = globalForDb.dbPool ?? createPoolWithTimezone();
if (process.env.NODE_ENV !== "production") globalForDb.dbPool = pool;

/** Run a SELECT and get typed rows back. Always pass values through `params`, never string concatenation. */
export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

/** Run an INSERT / UPDATE / DELETE and get the result header (insertId, affectedRows). */
export async function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await pool.execute<ResultSetHeader>(sql, params as never[]);
  return result;
}
