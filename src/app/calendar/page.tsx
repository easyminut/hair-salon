"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Booking = {
  id: string;
  token: number;
  status: string;
  professional_id: string | null;
  pro_name: string | null;
  customer_name: string | null;
  walk_in_name: string | null;
  services?: string;
  expected_start: string | null;
};

function hm(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function CalendarPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    fetch("/api/staff")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (data && (data as { error?: string }).error) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-40 animate-pulse rounded-[28px]" />;

  const bookings = (data.bookings || []) as Booking[];
  const pros = (data.professionals || []) as { id: string; name: string; shift_start?: string; shift_end?: string }[];
  const cols = pros.length ? pros : [{ id: "", name: "Any" }];

  return (
    <div className="space-y-4">
      <h1 className="display text-3xl">Day</h1>
      <div className="grid gap-3 md:grid-cols-3">
        {cols.map((p) => {
          const mine = bookings.filter((b) => (p.id ? b.professional_id === p.id : !b.professional_id));
          return (
            <div key={p.id || "any"} className="glass rounded-[24px] p-4">
              <p className="font-semibold">{p.name}</p>
              <p className="mb-3 text-xs text-[var(--muted)]">
                {p.shift_start || "09:00"} – {p.shift_end || "21:00"}
              </p>
              {mine.map((b) => (
                <div key={b.id} className="mb-2 rounded-xl bg-black/25 px-3 py-2 text-sm">
                  <p>
                    {hm(b.expected_start)} #{b.token}
                  </p>
                  <p className="text-[var(--muted)]">
                    {b.customer_name || b.walk_in_name} · {b.services} · {b.status}
                  </p>
                </div>
              ))}
              {!mine.length && <p className="text-sm text-[var(--muted)]">—</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
