const CONN = process.env.DATABASE_URL!;

function hostFromConn(url: string) {
  const u = new URL(url.replace(/^postgresql:/, "http:"));
  return u.hostname;
}

export async function sql<T = Record<string, unknown>>(
  query: string,
  params: unknown[] = []
): Promise<T[]> {
  const host = hostFromConn(CONN);
  const res = await fetch(`https://${host}/sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": CONN,
    },
    body: JSON.stringify({ query, params }),
    cache: "no-store",
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(t || `db ${res.status}`);
  }
  const json = (await res.json()) as {
    rows?: T[];
    fields?: { name: string }[];
    rowCount?: number;
  };
  if (json.rows) return json.rows;
  // neon http sometimes returns { rows: [[]] } with fields
  const raw = json as unknown as { rows: unknown[][]; fields: { name: string }[] };
  if (Array.isArray(raw.rows) && raw.fields) {
    return raw.rows.map((r) => {
      const o: Record<string, unknown> = {};
      raw.fields.forEach((f, i) => {
        o[f.name] = r[i];
      });
      return o as T;
    });
  }
  return [];
}

export async function sqlOne<T = Record<string, unknown>>(
  query: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await sql<T>(query, params);
  return rows[0] ?? null;
}
