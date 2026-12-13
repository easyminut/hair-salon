"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Floor, type Chair } from "@/components/Floor";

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
  services?: string;
  customer_phone?: string | null;
  walk_in_phone?: string | null;
  pay_status?: string | null;
  pay_method?: string | null;
  reminded_at?: string | null;
  completed_at?: string | null;
};

function toLocal(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function phoneOf(b: Booking) {
  return (b.customer_phone || b.walk_in_phone || "").replace(/\D/g, "");
}

function dial(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `91${d}`;
  return d;
}

function remindText(b: Booking) {
  return `Lumen Salon: token #${b.token} is next in about 5 minutes.`;
}

export default function StaffPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [walk, setWalk] = useState({ name: "", phone: "", service_ids: [] as string[] });
  const [list, setList] = useState(false);
  const [q, setQ] = useState("");

  const load = () => fetch("/api/staff").then((r) => r.json()).then(setData);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  const act = async (action: string, booking_id?: string, extra: Record<string, unknown> = {}) => {
    const r = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, booking_id, ...extra }),
    });
    const j = await r.json();
    load();
    void j;
  };

  if (data && (data as { error?: string }).error) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <p className="display text-3xl">Staff floor</p>
        <Link className="btn mt-5" href="/login">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-64 animate-pulse rounded-[28px]" />;

  const next = data.next as Booking | null;
  const inService = (data.bookings as Booking[] | undefined)?.find((b) => b.status === "in_service");
  const dueMin = inService ? Number(inService.remaining_min ?? inService.duration_min ?? 0) : 0;
  const showRemind = !!next && dueMin <= 5;
  const waiting = ((data.waiting_list || []) as Booking[]).filter(
    (b) =>
      !q ||
      String(b.token).includes(q) ||
      (b.customer_name || b.walk_in_name || "").toLowerCase().includes(q.toLowerCase())
  );
  const bookings = (data.bookings || []) as Booking[];
  const services = ((data.services || []) as { id: string; name: string }[]) || [];
  const chairs = (data.chairs || []) as Chair[];
  const salon = data.salon as { open: boolean; name: string };

  return (
    <div className="grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
      <div className="space-y-4">
        {((data.reminders || []) as { id: string; message: string }[]).slice(0, 3).map((n) => (
          <p key={n.id} className="glass rounded-2xl px-4 py-3 text-sm text-[var(--gold)]">
            {n.message}
          </p>
        ))}
        <div className="glass rounded-[28px] p-6">
          <p className="text-xs tracking-[0.2em] text-[var(--gold)] uppercase">Next</p>
          <p className="display mt-1 text-7xl">#{next?.token ?? "—"}</p>
          <p className="mt-2 text-[var(--muted)]">
            {next?.customer_name || next?.walk_in_name || "—"} · {next?.pro_name || ""}
          </p>
          <p className="text-xs text-[var(--gold)]">{next?.services}</p>
          {next && (
            <div className="mt-3 space-y-2 text-sm">
              <p>{phoneOf(next) || "No mobile"}</p>
              <p>
                ₹{next.total_paise / 100} · {next.pay_status || "not billed"}
                {next.pay_method ? ` · ${next.pay_method}` : ""}
              </p>
              <p className="text-[var(--muted)]">{dueMin <= 5 ? `Due in ${dueMin}m` : `${dueMin}m`}</p>
              <div className="flex flex-wrap gap-2">
                {phoneOf(next) && (
                  <a className="btn h-9 min-h-0 px-3 text-xs" href={`tel:+${dial(phoneOf(next))}`}>
                    Call
                  </a>
                )}
                {showRemind && phoneOf(next) && (
                  <a
                    className="btn ghost h-9 min-h-0 px-3 text-xs"
                    href={`https://wa.me/${dial(phoneOf(next))}?text=${encodeURIComponent(remindText(next))}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => act("remind", next.id)}
                  >
                    {next.reminded_at ? "Reminded" : "Remind"}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-[var(--muted)]">Queue</p>
            <p className="display text-4xl">{waiting.length}</p>
          </div>
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-[var(--muted)]">{salon?.open ? "Open" : "Closed"}</p>
            <p className="display text-4xl">{String(data.in_service)}</p>
          </div>
        </div>
        <div className="glass rounded-[28px] p-4">
          <p className="mb-3 text-sm text-[var(--muted)]">Waiting</p>
          <input className="field mb-3" placeholder="Token / name" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="space-y-2">
            {waiting.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-black/25 px-3 py-3">
                <div>
                  <p className="font-semibold">#{b.token}</p>
                  <p className="text-xs text-[var(--muted)]">
                    {b.customer_name || b.walk_in_name} · {b.pro_name || "Any"} · {b.services}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button className="btn h-9 min-h-0 px-3 text-xs" onClick={() => act("start", b.id)}>
                    Start
                  </button>
                  <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("checkin", b.id)}>
                    In
                  </button>
                  <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("hold", b.id)}>
                    Hold
                  </button>
                  <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("noshow", b.id)}>
                    No-show
                  </button>
                  <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("cancel", b.id)}>
                    Cancel
                  </button>
                </div>
              </div>
            ))}
            {!waiting.length && <p className="text-sm text-[var(--muted)]">—</p>}
          </div>
        </div>
        <div className="glass rounded-[28px] p-4">
          <p className="mb-3 text-sm text-[var(--muted)]">Later</p>
          {((data.upcoming || []) as Booking[]).map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-2 py-1 text-sm">
              <span>
                #{b.token} {b.customer_name || b.walk_in_name}
              </span>
              <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("cancel", b.id)}>
                Cancel
              </button>
            </div>
          ))}
        </div>
        <button className="btn ghost w-full" onClick={() => act("break")}>
          Break
        </button>
        <button className="btn ghost w-full" onClick={() => act("end_break")}>
          End break
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex justify-end">
          <button className="text-xs text-[var(--muted)]" onClick={() => setList(!list)}>
            {list ? "3D" : "List"}
          </button>
        </div>
        {list ? (
          <ul className="glass rounded-[28px] p-4 text-sm">
            {chairs.map((c) => (
              <li key={c.id} className="flex justify-between py-2">
                <span>{c.name}</span>
                <span className="text-[var(--muted)]">
                  {c.status} · {c.wait_min}m
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Floor chairs={chairs} />
        )}

        <div className="glass space-y-3 rounded-[28px] p-4">
          <p className="text-sm text-[var(--muted)]">Walk-in</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input className="field" placeholder="Name" value={walk.name} onChange={(e) => setWalk({ ...walk, name: e.target.value })} />
            <input className="field" placeholder="Mobile" value={walk.phone} onChange={(e) => setWalk({ ...walk, phone: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            {services.map((s) => {
              const on = walk.service_ids.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`btn h-9 min-h-0 px-3 text-xs ${on ? "" : "ghost"}`}
                  onClick={() =>
                    setWalk((w) => ({
                      ...w,
                      service_ids: on ? w.service_ids.filter((id) => id !== s.id) : [...w.service_ids, s.id],
                    }))
                  }
                >
                  {s.name}
                </button>
              );
            })}
          </div>
          <button className="btn" onClick={() => act("walkin", undefined, walk)}>
            Add
          </button>
        </div>

        <div className="glass rounded-[28px] p-4">
          <p className="mb-2 text-sm text-[var(--muted)]">Today</p>
          {bookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] py-3 text-sm last:border-0">
              <span>
                #{b.token} · {b.customer_name || b.walk_in_name || "—"} · {b.services} · ₹{b.total_paise / 100} ·{" "}
                {b.pay_status || "not billed"}
                {b.pay_method ? ` · ${b.pay_method}` : ""}
              </span>
              <span className="flex gap-1">
                {b.status === "in_service" && (
                  <>
                    <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("remaining", b.id, { remaining_min: 10 })}>
                      +10m
                    </button>
                    <button className="btn h-9 min-h-0 px-3 text-xs" onClick={() => act("complete", b.id)}>
                      Done
                    </button>
                  </>
                )}
                {b.status === "completed" && (
                  <>
                    <span className="grid w-full min-w-0 grid-cols-2 gap-2">
                      <input
                        className="field h-9 min-h-0 px-2 text-xs"
                        type="date"
                        defaultValue={toLocal(b.completed_at).slice(0, 10)}
                        onBlur={(e) => {
                          const time = toLocal(b.completed_at).slice(11, 16) || "09:00";
                          if (e.target.value) act("bill_time", b.id, { at: new Date(`${e.target.value}T${time}`).toISOString() });
                        }}
                      />
                      <input
                        className="field h-9 min-h-0 px-2 text-xs"
                        type="time"
                        defaultValue={toLocal(b.completed_at).slice(11, 16)}
                        onBlur={(e) => {
                          const date = toLocal(b.completed_at).slice(0, 10);
                          if (date && e.target.value) act("bill_time", b.id, { at: new Date(`${date}T${e.target.value}`).toISOString() });
                        }}
                      />
                    </span>
                    <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("pay", b.id, { pay_method: "cash" })}>
                      Cash
                    </button>
                    <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("pay", b.id, { pay_method: "upi" })}>
                      UPI
                    </button>
                    <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("pay", b.id, { pay_method: "card" })}>
                      Card
                    </button>
                  </>
                )}
                <Link className="btn ghost h-9 min-h-0 px-3 text-xs" href={`/bill/${b.id}`}>
                  Bill
                </Link>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
