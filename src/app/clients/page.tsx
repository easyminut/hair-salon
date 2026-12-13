"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Visit = {
  id: string;
  token: number;
  name: string;
  phone: string | null;
  services: string | null;
  total_paise: number;
  pay_status: string | null;
  status: string;
  created_at: string;
};

export default function ClientsPage() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Visit[] | null>(null);
  const [err, setErr] = useState(false);

  const load = (query: string) =>
    fetch(`/api/clients?q=${encodeURIComponent(query)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.error) setErr(true);
        else setRows(j.visits || []);
      });

  useEffect(() => {
    load("");
  }, []);

  if (err) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login">
          Login
        </Link>
      </div>
    );
  }
  if (!rows) return <div className="glass h-40 animate-pulse rounded-[28px]" />;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="display text-3xl">Clients</h1>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          load(q);
        }}
      >
        <input className="field" placeholder="Name or mobile" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn h-12 min-h-0 px-4" type="submit">
          Find
        </button>
      </form>
      <div className="glass divide-y divide-[var(--line)] rounded-[24px] px-4">
        {rows.map((v) => (
          <div key={v.id} className="py-3 text-sm">
            <p className="font-semibold">
              {v.name || "Guest"} · {v.phone || "—"}
            </p>
            <p className="text-[var(--muted)]">
              #{v.token} · {String(v.created_at).slice(0, 10)} · {v.services} · ₹{v.total_paise / 100} · {v.pay_status || v.status}
            </p>
          </div>
        ))}
        {!rows.length && <p className="py-4 text-sm text-[var(--muted)]">—</p>}
      </div>
    </div>
  );
}
