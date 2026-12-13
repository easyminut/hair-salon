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
    return <Link href="/login?next=/owner">Login</Link>;
  }
  if (!data) return <p>…</p>;

  const byPro = (data.by_pro || []) as { name: string; revenue: number; visits: number }[];
  const url =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="card3d p-4">
          <p className="text-xs">Today</p>
          <p className="text-3xl font-semibold">₹{Number(data.today_revenue) / 100}</p>
        </div>
        <div className="card3d p-4">
          <p className="text-xs">Unpaid</p>
          <p className="text-3xl font-semibold">₹{Number(data.unpaid) / 100}</p>
        </div>
        <div className="card3d p-4">
          <p className="text-xs">Wait</p>
          <p className="text-3xl font-semibold">{String(pub?.min_wait ?? "—")}m</p>
        </div>
      </div>
      <div className="card3d flex flex-wrap gap-2 p-4">
        <button className="btn" onClick={() => act("open")}>Open now</button>
        <button className="btn ghost" onClick={() => act("close")}>Close now</button>
        <button className="btn ghost" onClick={() => act("pause")}>Pause</button>
        <button className="btn ghost" onClick={() => act("resume")}>Resume</button>
        <button className="btn ghost" onClick={() => act("close_early", { close_time: "18:00" })}>Close 18:00</button>
        <button className="btn ghost" onClick={() => act("extend", { close_time: "22:00" })}>Extend 22:00</button>
        <button className="btn ghost" onClick={() => act("emergency", { reason: "Emergency" })}>Emergency</button>
      </div>
      <div className="card3d p-4">
        <h2 className="mb-2 font-semibold">Staff today</h2>
        {byPro.map((p) => (
          <p key={p.name} className="flex justify-between text-sm">
            <span>{p.name}</span>
            <span>
              {p.visits} · ₹{p.revenue / 100}
            </span>
          </p>
        ))}
      </div>
      <div className="card3d p-4 text-center">
        <h2 className="mb-2 font-semibold">QR</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="QR"
          className="mx-auto"
          width={220}
          height={220}
          src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(url)}`}
        />
        <p className="mt-2 text-sm">{url}</p>
        <p className="text-xs text-[var(--muted)]">Scan to wait / book</p>
      </div>
    </div>
  );
}
