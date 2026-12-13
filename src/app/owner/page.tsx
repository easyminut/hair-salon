"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function OwnerPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [pub, setPub] = useState<Record<string, unknown> | null>(null);

  const load = () => {
    fetch("/api/owner").then((r) => r.json()).then(setData);
    fetch("/api/public").then((r) => r.json()).then(setPub);
  };
  useEffect(() => {
    load();
  }, []);

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    load();
  };

  if (data && (data as { error?: string }).error) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login?next=/owner">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-48 animate-pulse rounded-[28px]" />;

  const byPro = (data.by_pro || []) as { name: string; revenue: number; visits: number }[];
  const url = typeof window !== "undefined" ? `${window.location.origin}/book?src=qr` : "";

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <h1 className="display text-5xl">Owner</h1>
        <div className="flex gap-2">
          <Link className="btn ghost" href="/qr">
            QR poster
          </Link>
          <button
            className="btn"
            onClick={() => {
              const rows = (data.bills || []) as { token: number; pay_status: string; total_paise: number }[];
              const csv = ["token,status,inr", ...rows.map((b) => `${b.token},${b.pay_status},${b.total_paise / 100}`)].join("\n");
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
              a.download = "bills.csv";
              a.click();
            }}
          >
            CSV
          </button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="glass rounded-3xl p-5">
          <p className="text-xs text-[var(--muted)]">Today</p>
          <p className="display text-4xl">₹{Number(data.today_revenue) / 100}</p>
        </div>
        <div className="glass rounded-3xl p-5">
          <p className="text-xs text-[var(--muted)]">Unpaid</p>
          <p className="display text-4xl">₹{Number(data.unpaid) / 100}</p>
        </div>
        <div className="glass rounded-3xl p-5">
          <p className="text-xs text-[var(--muted)]">Wait</p>
          <p className="display text-4xl">{String(pub?.min_wait ?? "—")}m</p>
        </div>
      </div>
      <div className="glass flex flex-wrap gap-2 rounded-3xl p-4">
        {[
          ["open", "Open"],
          ["close", "Close"],
          ["pause", "Pause"],
          ["resume", "Resume"],
        ].map(([a, l]) => (
          <button key={a} className="btn ghost" onClick={() => act(a)}>
            {l}
          </button>
        ))}
        <button className="btn ghost" onClick={() => act("close_early", { close_time: "18:00" })}>
          Close 18:00
        </button>
        <button className="btn ghost" onClick={() => act("extend", { close_time: "22:00" })}>
          Extend 22:00
        </button>
        <button className="btn ghost" onClick={() => act("holiday", { reason: "Holiday" })}>
          Holiday today
        </button>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass rounded-3xl p-5">
          <p className="mb-3 text-sm text-[var(--muted)]">Staff</p>
          {byPro.map((p) => (
            <p key={p.name} className="flex justify-between py-2 text-sm">
              <span>{p.name}</span>
              <span>
                {p.visits} · ₹{p.revenue / 100}
              </span>
            </p>
          ))}
          {!byPro.length && <p className="text-[var(--muted)]">—</p>}
        </div>
        <div className="glass rounded-3xl p-6">
          <p className="mb-3 text-sm text-[var(--muted)]">Bills</p>
          {((data.bills || []) as { id: string; token: number; total_paise: number; pay_status: string; booking_id: string }[]).map(
            (b) => (
              <Link key={b.id} href={`/bill/${b.booking_id}`} className="flex justify-between py-2 text-sm">
                <span>
                  #{b.token} · {b.pay_status}
                </span>
                <span>₹{b.total_paise / 100}</span>
              </Link>
            )
          )}
        </div>
        <div className="glass rounded-3xl p-6 text-center">
          <p className="text-sm text-[var(--muted)]">QR</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="QR"
            className="mx-auto mt-3 rounded-2xl bg-white p-3"
            width={200}
            height={200}
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`}
          />
          <p className="mt-3 text-xs text-[var(--muted)]">{url}</p>
        </div>
      </div>
    </div>
  );
}
