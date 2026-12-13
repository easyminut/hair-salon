"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MePage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then(setData);
  }, []);
  if (data && (data as { error?: string }).error) return <Link href="/login?next=/me">Login</Link>;
  if (!data) return <p>…</p>;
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{user.name}</h1>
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
      <div className="card3d p-4">
        <h2 className="mb-2 font-semibold">Bookings</h2>
        {bookings.map((b) => (
          <p key={b.id} className="flex justify-between text-sm">
            <Link href={`/track/${b.reference}`}>
              #{b.token} {b.status} {b.pro_name}
            </Link>
            <span>₹{b.total_paise / 100}</span>
          </p>
        ))}
      </div>
      <div className="card3d p-4">
        <h2 className="mb-2 font-semibold">Bills</h2>
        {bills.map((b) => (
          <p key={b.id} className="flex justify-between text-sm">
            <Link href={`/bill/${b.booking_id}`}>{b.pay_status}</Link>
            <span>₹{b.total_paise / 100}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
