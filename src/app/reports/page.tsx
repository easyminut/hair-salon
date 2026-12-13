"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ReportsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  useEffect(() => {
    fetch("/api/reports")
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

  const month = (data.month || {}) as { revenue?: number; visits?: number; bills?: number };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="display text-3xl">Reports</h1>
      <div className="grid grid-cols-3 gap-2">
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Today</p>
          <p className="text-xl font-semibold">₹{Number(data.today) / 100}</p>
        </div>
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Month</p>
          <p className="text-xl font-semibold">₹{Number(month.revenue || 0) / 100}</p>
        </div>
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Unpaid</p>
          <p className="text-xl font-semibold">₹{Number(data.unpaid) / 100}</p>
        </div>
      </div>
      <div className="glass space-y-2 rounded-[24px] p-4">
        <p className="text-sm text-[var(--muted)]">This month</p>
        <p className="text-sm">
          {month.visits || 0} visits · {month.bills || 0} bills
        </p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="glass space-y-2 rounded-[24px] p-4">
        <p className="text-sm text-[var(--muted)]">Staff</p>
        {((data.month_by_pro || []) as { name: string; revenue: number; visits: number }[]).map((p) => (
          <p key={p.name} className="flex justify-between text-sm">
            <span>{p.name}</span>
            <span>
              {p.visits} · ₹{p.revenue / 100}
            </span>
          </p>
        ))}
      </div>
      <div className="glass space-y-2 rounded-[24px] p-4">
        <p className="text-sm text-[var(--muted)]">Services</p>
        {((data.month_by_service || []) as { name: string; n: number; revenue: number }[]).map((p) => (
          <p key={p.name} className="flex justify-between text-sm">
            <span>{p.name}</span>
            <span>
              {p.n} · ₹{p.revenue / 100}
            </span>
          </p>
        ))}
      </div>
      </div>
      <div className="glass space-y-2 rounded-[24px] p-4">
        <p className="text-sm text-[var(--muted)]">History</p>
        {((data.history || []) as { day: string; revenue: number; bills: number }[]).map((d) => (
          <p key={String(d.day)} className="flex justify-between text-sm">
            <span>{String(d.day).slice(0, 10)}</span>
            <span>
              {d.bills} · ₹{d.revenue / 100}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}
