"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MePage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const load = () => fetch("/api/me").then((r) => r.json()).then(setData);
  useEffect(() => {
    load();
  }, []);
  const cancel = async (id: string) => {
    await fetch("/api/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel", booking_id: id }),
    });
    load();
  };
  if (data && (data as { error?: string }).error) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login?next=/me">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-40 animate-pulse rounded-[28px]" />;
  const bookings = (data.bookings || []) as {
    id: string;
    token: number;
    status: string;
    reference: string;
    pro_name: string;
    total_paise: number;
  }[];
  const bills = (data.bills || []) as { id: string; total_paise: number; pay_status: string; booking_id: string }[];
  const user = data.user as { name: string };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <h1 className="display text-5xl">{user.name}</h1>
        <button
          className="btn ghost"
          onClick={async () => {
            await fetch("/api/auth", { method: "DELETE" });
            location.href = "/";
          }}
        >
          Logout
        </button>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass rounded-[28px] p-5">
          <p className="mb-3 text-sm text-[var(--muted)]">Bookings</p>
          {bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 py-2 text-sm">
              <Link href={`/track/${b.reference}`}>
                #{b.token} · {b.status}
              </Link>
              <span className="flex items-center gap-2">
                <span>₹{b.total_paise / 100}</span>
                {["waiting", "confirmed", "awaiting", "checked_in"].includes(b.status) && (
                  <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => cancel(b.id)}>
                    Cancel
                  </button>
                )}
              </span>
            </div>
          ))}
          {!bookings.length && <p className="text-[var(--muted)]">—</p>}
        </div>
        <div className="glass rounded-[28px] p-5">
          <p className="mb-3 text-sm text-[var(--muted)]">Bills</p>
          {bills.map((b) => (
            <Link key={b.id} href={`/bill/${b.booking_id}`} className="flex justify-between py-2 text-sm">
              <span>{b.pay_status}</span>
              <span>₹{b.total_paise / 100}</span>
            </Link>
          ))}
          {!bills.length && <p className="text-[var(--muted)]">—</p>}
        </div>
      </div>
    </div>
  );
}
