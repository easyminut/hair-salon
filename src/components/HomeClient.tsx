"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Floor } from "./Floor";

export function HomeClient() {
  const [data, setData] = useState<null | Record<string, unknown>>(null);
  const [err, setErr] = useState("");
  const [list, setList] = useState(false);

  useEffect(() => {
    const load = () =>
      fetch("/api/public")
        .then((r) => r.json())
        .then(setData)
        .catch(() => setErr("Offline"));
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  if (err) return <p>{err}</p>;
  if (!data) return <p>…</p>;
  const salon = data.salon as {
    name: string;
    open: boolean;
    open_time: string;
    close_time: string;
    status: string;
  };
  const chairs = (data.chairs || []) as Parameters<typeof Floor>[0]["chairs"];

  return (
    <div className="space-y-5">
      <section className="card3d grid gap-4 p-5 md:grid-cols-2">
        <div>
          <p className="text-sm text-[var(--muted)]">{salon.name}</p>
          <h1 className="mt-1 text-3xl font-semibold">
            {salon.open ? "Open" : "Closed"}
          </h1>
          <p className="mt-2 text-sm">
            {salon.open_time} – {salon.close_time}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="pill" style={{ background: "#efe2d2" }}>
              Wait {String(data.min_wait)}m
            </span>
            <span className="pill" style={{ background: "#efe2d2" }}>
              Free {String(data.free_pros)}
            </span>
            <span className="pill" style={{ background: "#efe2d2" }}>
              Queue {String(data.waiting)}
            </span>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link className="btn" href="/book?mode=now">
              Book now
            </Link>
            <Link className="btn ghost" href="/book?mode=later">
              Book later
            </Link>
          </div>
        </div>
        <div>
          <button className="mb-2 text-xs underline" onClick={() => setList(!list)}>
            {list ? "3D floor" : "List"}
          </button>
          {list ? (
            <ul className="space-y-2 text-sm">
              {chairs.map((c) => (
                <li key={c.id} className="flex justify-between rounded-xl border border-[var(--line)] px-3 py-2">
                  <span>
                    {c.name} · {c.pro_name || "—"}
                  </span>
                  <span>
                    {c.status} · {c.wait_min}m
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Floor chairs={chairs} />
          )}
        </div>
      </section>
    </div>
  );
}
