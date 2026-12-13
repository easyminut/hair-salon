"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Booking = {
  id: string;
  token: number;
  reference: string;
  status: string;
  mode: string;
  duration_min: number;
  total_paise: number;
  expected_start: string | null;
  expected_end: string | null;
  professional_id: string | null;
  customer_name: string | null;
  customer_phone?: string | null;
  pay_status?: string | null;
  pay_method?: string | null;
  reminded_at?: string | null;
  pro_name: string | null;
  services: string | null;
};

function dial(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length === 10) return `91${d}`;
  return d;
}

function toLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function OwnerPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [tab, setTab] = useState<"live" | "bookings" | "done" | "hours" | "stats">("bookings");
  const [openT, setOpenT] = useState("09:00");
  const [closeT, setCloseT] = useState("21:00");
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState<Record<string, Partial<Booking>>>({});

  const load = () =>
    fetch("/api/owner")
      .then((r) => r.json())
      .then((j) => {
        setData(j);
        const salon = j.salon as { open_time?: string; close_time?: string } | undefined;
        const hm = (v?: string) => (v ? String(v).slice(0, 5) : "");
        if (salon?.open_time) setOpenT(hm(salon.open_time));
        if (salon?.close_time) setCloseT(hm(salon.close_time));
      });

  useEffect(() => {
    load();
  }, []);

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    const r = await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const j = (await r.json()) as { error?: string };
    setNote(r.ok ? "Saved" : j.error || "Failed");
    load();
  };

  const bookings = useMemo(() => (data?.bookings || []) as Booking[], [data]);
  const live = bookings.filter((b) => !["completed", "cancelled", "no_show"].includes(b.status));
  const done = bookings.filter((b) => ["completed", "cancelled", "no_show"].includes(b.status));
  const pros = (data?.professionals || []) as { id: string; name: string; status: string }[];
  const sections = (data?.sections || []) as { id: string; name: string; is_open: boolean }[];
  const salon = data?.salon as { open_time: string; close_time: string; status: string } | undefined;

  if (data && (data as { error?: string }).error) {
    return (
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-48 animate-pulse rounded-[28px]" />;

  const row = (b: Booking) => {
    const e = { ...b, ...edit[b.id] };
    return (
      <div key={b.id} className="min-w-0 space-y-3 rounded-2xl border border-[var(--line)] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold">
              #{b.token} · {b.customer_name || "—"}
            </p>
            <p className="truncate text-xs text-[var(--muted)]">{b.services}</p>
            <p className="text-xs">
              {b.customer_phone || "No mobile"} · ₹{b.total_paise / 100} · {b.pay_status || "not billed"}
              {b.pay_method ? ` · ${b.pay_method}` : ""}
            </p>
          </div>
          <p className="text-sm">₹{b.total_paise / 100}</p>
        </div>
        {b.customer_phone && (
          <div className="flex flex-wrap gap-2">
            <a className="btn ghost h-9 min-h-0 flex-1 px-3 text-center text-xs" href={`tel:+${dial(b.customer_phone)}`}>
              Call
            </a>
            <a
              className="btn ghost h-9 min-h-0 flex-1 px-3 text-center text-xs"
              href={`https://wa.me/${dial(b.customer_phone)}?text=${encodeURIComponent(`Lumen Salon: token #${b.token} is next in about 5 minutes.`)}`}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                fetch("/api/staff", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "remind", booking_id: b.id }),
                })
              }
            >
              {b.reminded_at ? "Reminded" : "Remind"}
            </a>
          </div>
        )}
        <select
          className="field"
          value={e.status}
          onChange={(ev) => setEdit((x) => ({ ...x, [b.id]: { ...x[b.id], status: ev.target.value } }))}
        >
          {["waiting", "checked_in", "in_service", "confirmed", "completed", "cancelled", "no_show"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="field"
          value={e.professional_id || ""}
          onChange={(ev) => setEdit((x) => ({ ...x, [b.id]: { ...x[b.id], professional_id: ev.target.value } }))}
        >
          <option value="">Staff</option>
          {pros.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input
            className="field"
            type="date"
            value={toLocal(e.expected_start || null).slice(0, 10)}
            onChange={(ev) => {
              const time = toLocal(e.expected_start || null).slice(11, 16) || "09:00";
              setEdit((x) => ({
                ...x,
                [b.id]: { ...x[b.id], expected_start: ev.target.value ? new Date(`${ev.target.value}T${time}`).toISOString() : null },
              }));
            }}
          />
          <input
            className="field"
            type="time"
            value={toLocal(e.expected_start || null).slice(11, 16)}
            onChange={(ev) => {
              const date = toLocal(e.expected_start || null).slice(0, 10);
              if (!date || !ev.target.value) return;
              setEdit((x) => ({
                ...x,
                [b.id]: { ...x[b.id], expected_start: new Date(`${date}T${ev.target.value}`).toISOString() },
              }));
            }}
          />
        </div>
        <input
          className="field"
          type="number"
          value={e.duration_min}
          onChange={(ev) => setEdit((x) => ({ ...x, [b.id]: { ...x[b.id], duration_min: Number(ev.target.value) } }))}
        />
        <div className="flex flex-wrap gap-2">
          <button
            className="btn h-9 min-h-0 flex-1 px-3 text-xs"
            onClick={() =>
              act("booking_update", {
                booking_id: b.id,
                status: e.status,
                professional_id: e.professional_id || undefined,
                expected_start: e.expected_start || undefined,
                duration_min: e.duration_min,
              })
            }
          >
            Save
          </button>
          <button className="btn ghost h-9 min-h-0 flex-1 px-3 text-xs" onClick={() => act("booking_delete", { booking_id: b.id })}>
            Delete
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 md:max-w-5xl">
      <h1 className="display text-3xl md:text-5xl">Owner</h1>
      <div className="grid grid-cols-3 gap-2">
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Today</p>
          <p className="text-xl font-semibold md:text-3xl">₹{Number(data.today_revenue) / 100}</p>
        </div>
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Unpaid</p>
          <p className="text-xl font-semibold md:text-3xl">₹{Number(data.unpaid) / 100}</p>
        </div>
        <div className="glass rounded-2xl p-3">
          <p className="text-[11px] text-[var(--muted)]">Status</p>
          <p className="text-xl font-semibold md:text-3xl">{salon?.status}</p>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto pb-1">
        {(
          [
            ["bookings", "Live"],
            ["done", "Done"],
            ["hours", "Hours"],
            ["live", "Shop"],
            ["stats", "Stats"],
          ] as const
        ).map(([id, l]) => (
          <button key={id} className={`btn h-9 min-h-0 shrink-0 px-3 text-xs ${tab === id ? "" : "ghost"}`} onClick={() => setTab(id)}>
            {l}
          </button>
        ))}
      </div>

      {tab === "live" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["open", "Open", salon?.status === "open"],
                ["close", "Close", salon?.status === "closed"],
                ["pause", "Pause", salon?.status === "paused"],
                ["resume", "Resume", salon?.status === "open"],
              ] as const
            ).map(([a, label, on]) => (
              <button key={a} className={`btn h-9 min-h-0 px-3 text-xs ${on ? "" : "ghost"}`} onClick={() => act(a)}>
                {label}
              </button>
            ))}
          </div>
          {sections.map((s) => (
            <div key={s.id} className="glass flex items-center justify-between rounded-2xl px-3 py-3">
              <span>{s.name}</span>
              <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("section", { section_id: s.id, open: !s.is_open })}>
                {s.is_open ? "Open" : "Closed"}
              </button>
            </div>
          ))}
          <Link className="btn ghost block text-center" href="/qr">
            QR
          </Link>
        </div>
      )}

      {tab === "hours" && (
        <div className="glass space-y-3 rounded-[24px] p-4">
          <p className="text-sm text-[var(--muted)]">Open / close</p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              act("hours", { open_time: String(fd.get("open") || ""), close_time: String(fd.get("close") || "") });
            }}
          >
            <input className="field" name="open" type="time" defaultValue={openT} key={`o-${openT}`} />
            <input className="field" name="close" type="time" defaultValue={closeT} key={`c-${closeT}`} />
            <button className="btn w-full" type="submit">
              Save hours
            </button>
          </form>
          <p className="text-sm">
            {salon?.open_time?.slice(0, 5)} – {salon?.close_time?.slice(0, 5)}
            {note ? ` · ${note}` : ""}
          </p>
        </div>
      )}

      {tab === "bookings" && <div className="grid gap-3 sm:grid-cols-2">{live.map(row)}</div>}
      {tab === "done" && <div className="grid gap-3 sm:grid-cols-2">{done.map(row)}</div>}

      {tab === "stats" && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="glass rounded-2xl p-3">
              <p className="text-[11px] text-[var(--muted)]">Month</p>
              <p className="text-xl font-semibold">₹{Number((data.month as { revenue?: number })?.revenue || 0) / 100}</p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-[11px] text-[var(--muted)]">Visits</p>
              <p className="text-xl font-semibold">{Number((data.month as { visits?: number })?.visits || 0)}</p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-[11px] text-[var(--muted)]">Bills</p>
              <p className="text-xl font-semibold">{Number((data.month as { bills?: number })?.bills || 0)}</p>
            </div>
          </div>
          <div className="glass space-y-2 rounded-[24px] p-4">
            <p className="text-sm text-[var(--muted)]">Staff this month</p>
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
            <p className="text-sm text-[var(--muted)]">Services this month</p>
            {((data.month_by_service || []) as { name: string; n: number; revenue: number }[]).map((p) => (
              <p key={p.name} className="flex justify-between text-sm">
                <span>{p.name}</span>
                <span>
                  {p.n} · ₹{p.revenue / 100}
                </span>
              </p>
            ))}
          </div>
          <div className="glass space-y-2 rounded-[24px] p-4">
            <p className="text-sm text-[var(--muted)]">30 day history</p>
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
      )}
    </div>
  );
}
