"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const steps = ["confirmed", "awaiting", "checked_in", "waiting", "in_service", "completed"];

export default function TrackPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const load = () =>
      fetch(`/api/track/${token}`)
        .then((r) => r.json())
        .then(setData);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [token]);

  if (!data?.booking) return <p>…</p>;
  const b = data.booking as {
    token: number;
    reference: string;
    status: string;
    pro_name: string;
    chair_name: string;
    expected_start: string;
  };

  return (
    <div className="card3d mx-auto max-w-lg space-y-4 p-5">
      <p className="text-sm text-[var(--muted)]">{b.reference}</p>
      <h1 className="text-4xl font-semibold">#{b.token}</h1>
      <p>
        {b.pro_name} · {b.chair_name || "—"}
      </p>
      <p>
        Ahead {String(data.ahead)} · Wait {String(data.wait)}m
      </p>
      <div className="flex flex-wrap gap-1">
        {steps.map((s) => (
          <span
            key={s}
            className="pill"
            style={{
              background: b.status === s ? "var(--ink)" : "#efe2d2",
              color: b.status === s ? "#fff" : "inherit",
            }}
          >
            {s}
          </span>
        ))}
      </div>
      <p className="text-xs text-[var(--muted)]">Updated {String(data.updated)}</p>
    </div>
  );
}
