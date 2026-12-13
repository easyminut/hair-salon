"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Service = { id: string; name: string; price_paise: number; duration_min: number; section_name?: string };
type Staff = {
  id: string;
  name: string;
  role: string;
  can_bill: boolean;
  professional_id: string | null;
  shift_start: string | null;
  shift_end: string | null;
};

export default function SettingsPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");

  const load = () =>
    fetch("/api/settings")
      .then((r) => r.json())
      .then(setData);

  useEffect(() => {
    load();
  }, []);

  const post = async (body: Record<string, unknown>) => {
    setBusy(String(body.service_id || body.user_id || body.action));
    const r = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setNote(r.ok ? "Saved" : "Owner login");
    setBusy("");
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

  const salon = data.salon as { tax_pct: number; remind_min: number };
  const services = (data.services || []) as Service[];
  const staff = (data.staff || []) as Staff[];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="display text-3xl">Settings</h1>
      <p className="text-sm text-[var(--muted)]">{note}</p>
      <form
        className="glass grid gap-2 rounded-[24px] p-4 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          post({ action: "salon", tax_pct: Number(fd.get("tax")), remind_min: Number(fd.get("remind")) });
        }}
      >
        <input className="field" name="tax" type="number" min="0" defaultValue={salon.tax_pct} key={`t-${salon.tax_pct}`} />
        <input className="field" name="remind" type="number" min="0" defaultValue={salon.remind_min} key={`r-${salon.remind_min}`} />
        <button className="btn" type="submit">
          Tax · Remind min
        </button>
      </form>
      <div className="grid gap-3 lg:grid-cols-2">
        {staff.map((p) => (
          <form
            key={p.id}
            className="glass space-y-2 rounded-[24px] p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              if (p.professional_id) {
                post({
                  action: "shift",
                  professional_id: p.professional_id,
                  shift_start: String(fd.get("start")),
                  shift_end: String(fd.get("end")),
                });
              }
              post({ action: "bill_right", user_id: p.id, can_bill: fd.get("bill") === "on" });
            }}
          >
            <p>
              {p.name} · {p.role}
            </p>
            {p.professional_id && (
              <div className="grid grid-cols-2 gap-2">
                <input className="field" name="start" type="time" defaultValue={(p.shift_start || "09:00").slice(0, 5)} />
                <input className="field" name="end" type="time" defaultValue={(p.shift_end || "21:00").slice(0, 5)} />
              </div>
            )}
            {p.role !== "OWNER" && (
              <label className="flex items-center gap-2 text-sm">
                <input name="bill" type="checkbox" defaultChecked={p.can_bill} />
                May bill
              </label>
            )}
            <button className="btn w-full" type="submit">
              Save
            </button>
          </form>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {services.map((s) => (
          <form
            key={s.id}
            className="glass space-y-2 rounded-[24px] p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              post({
                action: "service",
                service_id: s.id,
                name: String(fd.get("name")),
                price: Number(fd.get("price")),
                duration: Number(fd.get("duration")),
              });
            }}
          >
            <p className="text-xs text-[var(--muted)]">{s.section_name}</p>
            <input className="field" name="name" defaultValue={s.name} key={`${s.id}${s.name}`} />
            <div className="grid grid-cols-2 gap-2">
              <input className="field" name="price" type="number" min="0" defaultValue={s.price_paise / 100} />
              <input className="field" name="duration" type="number" min="5" defaultValue={s.duration_min} />
            </div>
            <button className="btn w-full" type="submit">
              Save
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
