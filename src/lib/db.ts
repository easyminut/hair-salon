import { neon } from "@neondatabase/serverless";

const CONN = process.env.DATABASE_URL;
if (!CONN) throw new Error("DATABASE_URL missing");

const client = neon(CONN);

export async function sql<T = Record<string, unknown>>(
  query: string,
  params: unknown[] = []
): Promise<T[]> {
  const rows = await client.query(query, params);
  return (rows as T[]) ?? [];
}

export async function sqlOne<T = Record<string, unknown>>(
  query: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await sql<T>(query, params);
  return rows[0] ?? null;
}
