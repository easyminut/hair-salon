"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Booking = {
  id: string;
  token: number;
  status: string;
  walk_in_name: string | null;
  customer_name: string | null;
  services?: string;
  total_paise: number;
  pay_status?: string | null;
  pay_method?: string | null;
  completed_at?: string | null;
};

function parts(iso?: string | null) {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    time: `${p(d.getHours())}:${p(d.getMinutes())}`,
  };
}

function When({ iso, onSave }: { iso?: string | null; onSave: (iso: string) => void }) {
  const start = parts(iso);
  const [date, setDate] = useState(start.date);
  const [time, setTime] = useState(start.time);
  const save = (d: string, t: string) => {
    if (d && t) onSave(new Date(`${d}T${t}`).toISOString());
  };
  return (
    <div className="grid grid-cols-2 gap-2">
      <input className="field" type="date" value={date} onChange={(e) => { setDate(e.target.value); save(e.target.value, time); }} />
      <input className="field" type="time" value={time} onChange={(e) => { setTime(e.target.value); save(date, e.target.value); }} />
    </div>
  );
}

export default function BillingPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [bill, setBill] = useState({ name: "", phone: "", service_ids: [] as string[], date: "", time: "" });
  const [saving, setSaving] = useState(false);
  const [tip, setTip] = useState("");
  const [discount, setDiscount] = useState("");

  const load = () => fetch("/api/staff").then((r) => r.json()).then(setData);
  useEffect(() => {
    load();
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
      <div className="glass mx-auto max-w-sm rounded-[28px] p-8 text-center">
        <Link className="btn" href="/login">
          Login
        </Link>
      </div>
    );
  }
  if (!data) return <div className="glass h-40 animate-pulse rounded-[28px]" />;

  const services = (data.services || []) as { id: string; name: string }[];
  const seen = new Set<string>();
  const rows = ((data.bookings || []) as Booking[]).filter((b) => {
    if (b.status !== "completed" || seen.has(b.id)) return false;
    seen.add(b.id);
    return true;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="display text-3xl">Bill</h1>
      <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="glass space-y-3 rounded-[28px] p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <input className="field" placeholder="Name" value={bill.name} onChange={(e) => setBill({ ...bill, name: e.target.value })} />
          <input className="field" placeholder="Mobile" value={bill.phone} onChange={(e) => setBill({ ...bill, phone: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className="field" type="date" value={bill.date} onChange={(e) => setBill({ ...bill, date: e.target.value })} />
          <input className="field" type="time" value={bill.time} onChange={(e) => setBill({ ...bill, time: e.target.value })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {services.map((s) => {
            const on = bill.service_ids.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                className={`btn h-9 min-h-0 px-3 text-xs ${on ? "" : "ghost"}`}
                onClick={() =>
                  setBill((w) => ({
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
        <button
          className="btn w-full"
          disabled={saving || !bill.service_ids.length}
          onClick={async () => {
            if (saving) return;
            setSaving(true);
            await act("counter", undefined, {
              name: bill.name,
              phone: bill.phone,
              service_ids: bill.service_ids,
              at: bill.date && bill.time ? new Date(`${bill.date}T${bill.time}`).toISOString() : undefined,
            });
            setBill({ name: "", phone: "", service_ids: [], date: "", time: "" });
            setSaving(false);
          }}
        >
          {saving ? "Saving" : "Save bill"}
        </button>
      </div>
      <div className="glass space-y-3 rounded-[28px] p-4">
        <div className="grid grid-cols-2 gap-2">
          <input className="field" type="number" min="0" placeholder="Discount ₹" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          <input className="field" type="number" min="0" placeholder="Tip ₹" value={tip} onChange={(e) => setTip(e.target.value)} />
        </div>
        {rows.map((b) => (
          <div key={b.id} className="space-y-2 border-b border-[var(--line)] py-3 text-sm last:border-0">
            <p>
              #{b.token} · {b.customer_name || b.walk_in_name} · {b.services}
            </p>
            <p>
              ₹{b.total_paise / 100} · {b.pay_status || "unpaid"}
              {b.pay_method ? ` · ${b.pay_method}` : ""}
            </p>
            <When iso={b.completed_at} onSave={(at) => act("bill_time", b.id, { at })} />
            <div className="flex flex-wrap gap-1">
              <button
                className="btn ghost h-9 min-h-0 px-3 text-xs"
                onClick={() => act("pay", b.id, { pay_method: "cash", tip: Number(tip || 0), discount: Number(discount || 0) })}
              >
                Cash
              </button>
              <button
                className="btn ghost h-9 min-h-0 px-3 text-xs"
                onClick={() => act("pay", b.id, { pay_method: "upi", tip: Number(tip || 0), discount: Number(discount || 0) })}
              >
                UPI
              </button>
              <button
                className="btn ghost h-9 min-h-0 px-3 text-xs"
                onClick={() => act("pay", b.id, { pay_method: "card", tip: Number(tip || 0), discount: Number(discount || 0) })}
              >
                Card
              </button>
              {b.pay_status === "paid" && (
                <button className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => act("refund", b.id)}>
                  Refund
                </button>
              )}
              <Link className="btn ghost h-9 min-h-0 px-3 text-xs" href={`/bill/${b.id}`}>
                Bill
              </Link>
            </div>
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}
