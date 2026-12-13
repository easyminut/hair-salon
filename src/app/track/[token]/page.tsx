"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const steps = ["confirmed", "awaiting", "checked_in", "waiting", "in_service", "completed"];

export default function TrackPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const load = () => fetch(`/api/track/${token}`).then((r) => r.json()).then(setData);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [token]);

  const act = async (action: string) => {
    const b = data?.booking as { id: string };
    await fetch("/api/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, booking_id: b.id }),
    });
    load();
  };

  if (!data?.booking) return <div className="glass h-48 animate-pulse rounded-[28px]" />;
  const b = data.booking as {
    id: string;
    token: number;
    reference: string;
    status: string;
    pro_name: string;
    chair_name: string;
  };

  return (
    <div className="glass mx-auto max-w-lg rounded-[28px] p-8 text-center">
      <p className="text-xs tracking-[0.25em] text-[var(--gold)] uppercase">Token</p>
      <h1 className="display mt-3 text-7xl">#{b.token}</h1>
      <p className="mt-3 text-[var(--muted)]">
        {b.pro_name} · {b.chair_name || "—"}
      </p>
      <p className="mt-1 text-2xl font-semibold">
        Ahead {String(data.ahead)} · {String(data.wait)}m
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {steps.map((s) => (
          <span
            key={s}
            className="rounded-full px-3 py-1 text-xs"
            style={{
              background: b.status === s ? "var(--gold)" : "rgba(255,255,255,.06)",
              color: b.status === s ? "#1a1408" : "var(--muted)",
            }}
          >
            {s.replace("_", " ")}
          </span>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {["waiting", "confirmed", "awaiting"].includes(b.status) && (
          <button className="btn" onClick={() => act("checkin")}>
            Check in
          </button>
        )}
        {["waiting", "confirmed", "awaiting", "checked_in"].includes(b.status) && (
          <button className="btn ghost" onClick={() => act("cancel")}>
            Cancel
          </button>
        )}
        {b.status === "completed" && (
          <Link className="btn" href={`/bill/${b.id}`}>
            Bill
          </Link>
        )}
      </div>
    </div>
  );
}
