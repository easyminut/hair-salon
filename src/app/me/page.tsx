"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MePage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then(setData);
  }, []);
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
            <Link key={b.id} href={`/track/${b.reference}`} className="flex justify-between py-2 text-sm">
              <span>
                #{b.token} · {b.status}
              </span>
              <span>₹{b.total_paise / 100}</span>
            </Link>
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
