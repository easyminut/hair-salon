"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Floor } from "@/components/Floor";

type Booking = {
  id: string;
  token: number;
  status: string;
  walk_in_name: string | null;
  customer_name: string | null;
  pro_name: string | null;
  chair_name: string | null;
  duration_min: number;
  remaining_min: number | null;
  total_paise: number;
  reference: string;
};

export default function StaffPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [walk, setWalk] = useState({ name: "", phone: "", service_ids: [] as string[] });
  const [list, setList] = useState(false);

  const load = () =>
    fetch("/api/staff")
      .then((r) => r.json())
      .then(setData);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  const act = async (action: string, booking_id?: string, extra: Record<string, unknown> = {}) => {
    await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, booking_id, ...extra }),
    });
    load();
  };

  if (data && (data as { error?: string }).error) {
    return (
      <p>
        <Link href="/login?next=/staff">Login</Link>
      </p>
    );
  }
  if (!data) return <p>…</p>;

  const next = data.next as Booking | null;
  const waiting = (data.waiting_list || []) as Booking[];
  const bookings = (data.bookings || []) as Booking[];
  const services = ((data.services || []) as { id: string; name: string }[]) || [];
  const chairs = (data.chairs || []) as Parameters<typeof Floor>[0]["chairs"];
  const salon = data.salon as { open: boolean; name: string };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="card3d p-4">
          <p className="text-xs text-[var(--muted)]">Next</p>
          <p className="text-4xl font-semibold">#{next?.token ?? "—"}</p>
          <p className="text-sm">{next?.customer_name || next?.walk_in_name || ""}</p>
        </div>
        <div className="card3d p-4">
          <p className="text-xs text-[var(--muted)]">Queue</p>
          <p className="text-4xl font-semibold">{waiting.length}</p>
          <p className="text-sm">{salon?.open ? "Open" : "Closed"}</p>
        </div>
        <div className="card3d p-4">
          <p className="text-xs text-[var(--muted)]">In service</p>
          <p className="text-4xl font-semibold">{String(data.in_service)}</p>
        </div>
      </div>

      <div className="card3d p-4">
        <h2 className="mb-2 font-semibold">Waiting</h2>
        <div className="space-y-2">
          {waiting.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
              <span>
                #{b.token} {b.customer_name || b.walk_in_name} · {b.pro_name || "Any"}
              </span>
              <span className="flex flex-wrap gap-1">
                <button className="btn" onClick={() => act("start", b.id)}>
                  Start
                </button>
                <button className="btn ghost" onClick={() => act("checkin", b.id)}>
                  Check in
                </button>
                <button className="btn ghost" onClick={() => act("noshow", b.id)}>
                  No-show
                </button>
              </span>
            </div>
          ))}
          {!waiting.length && <p className="text-sm text-[var(--muted)]">Empty</p>}
        </div>
      </div>

      <div className="card3d p-4">
        <div className="mb-2 flex justify-between">
          <h2 className="font-semibold">Floor</h2>
          <button className="text-xs underline" onClick={() => setList(!list)}>
            {list ? "3D" : "List"}
          </button>
        </div>
        {list ? (
          <ul className="text-sm">
            {chairs.map((c) => (
              <li key={c.id} className="flex justify-between py-1">
                <span>{c.name}</span>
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

      <div className="card3d space-y-2 p-4">
        <h2 className="font-semibold">Walk-in</h2>
        <input className="w-full rounded-xl border border-[var(--line)] p-2" placeholder="Name" value={walk.name} onChange={(e) => setWalk({ ...walk, name: e.target.value })} />
        <input className="w-full rounded-xl border border-[var(--line)] p-2" placeholder="Mobile" value={walk.phone} onChange={(e) => setWalk({ ...walk, phone: e.target.value })} />
        <div className="flex flex-wrap gap-2">
          {services.map((s) => (
            <label key={s.id} className="text-sm">
              <input
                type="checkbox"
                onChange={(e) =>
                  setWalk((w) => ({
                    ...w,
                    service_ids: e.target.checked
                      ? [...w.service_ids, s.id]
                      : w.service_ids.filter((id) => id !== s.id),
                  }))
                }
              />{" "}
              {s.name}
            </label>
          ))}
        </div>
        <button
          className="btn"
          onClick={() => act("walkin", undefined, walk)}
        >
          Add
        </button>
      </div>

      <div className="card3d p-4">
        <h2 className="mb-2 font-semibold">Today</h2>
        {bookings.map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] py-2 text-sm">
            <span>
              #{b.token} {b.status} ₹{b.total_paise / 100}
            </span>
            <span className="flex gap-1">
              {b.status === "in_service" && (
                <>
                  <button className="btn ghost" onClick={() => act("remaining", b.id, { remaining_min: 10 })}>
                    +10m
                  </button>
                  <button className="btn" onClick={() => act("complete", b.id)}>
                    Done
                  </button>
                </>
              )}
              {b.status === "completed" && (
                <button className="btn ghost" onClick={() => act("pay", b.id, { pay_method: "upi" })}>
                  UPI
                </button>
              )}
              <Link className="btn ghost" href={`/bill/${b.id}`}>
                Bill
              </Link>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
