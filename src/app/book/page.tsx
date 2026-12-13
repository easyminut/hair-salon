"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type User = { id: string; name: string; role: string } | null | "load";

function BookInner() {
  const q = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [user, setUser] = useState<User>("load");
  const [mode, setMode] = useState(q.get("mode") || "now");
  const [ids, setIds] = useState<string[]>(q.get("svc") ? [q.get("svc") as string] : []);
  const [pro, setPro] = useState(q.get("pro") || "fastest");
  const [start, setStart] = useState("");
  const [msg, setMsg] = useState("");
  const [gate, setGate] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [preview, setPreview] = useState<{ wait: number; slots: string[] }>({ wait: 0, slots: [] });

  useEffect(() => {
    fetch("/api/public").then((r) => r.json()).then(setData);
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => setUser(j.user || null));
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams({ services: ids.join(","), pro });
    fetch(`/api/book?${qs}`)
      .then((r) => r.json())
      .then((j) => setPreview({ wait: j.wait || 0, slots: j.slots || [] }))
      .catch(() => {});
  }, [ids, pro]);

  const services = (data?.services || []) as {
    id: string;
    name: string;
    price_paise: number;
    duration_min: number;
    section_name: string;
  }[];
  const pros = (data?.professionals || []) as { id: string; name: string }[];
  const picked = services.filter((s) => ids.includes(s.id));
  const total = picked.reduce((a, s) => a + s.price_paise, 0);
  const dur = picked.reduce((a, s) => a + s.duration_min, 0);

  const place = async () => {
    setMsg("");
    const r = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        service_ids: ids,
        professional_id: pro,
        start: start || undefined,
      }),
    });
    const j = await r.json();
    if (r.status === 401) {
      setGate(true);
      return;
    }
    if (!r.ok) {
      setMsg(j.error || "Unavailable");
      return;
    }
    router.push(`/track/${j.reference}`);
  };

  const confirm = async () => {
    if (user === "load") return;
    if (user) {
      await place();
      return;
    }
    setGate(true);
  };

  const authThenBook = async () => {
    setMsg("");
    const r = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        authTab === "login"
          ? { action: "login", phone, password }
          : { action: "register", phone, password, name }
      ),
    });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error || "Fail");
      return;
    }
    setUser({ id: "ok", name: name || phone, role: j.role || "CUSTOMER" });
    setGate(false);
    await place();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <div>
        <h1 className="display text-5xl">Book your service</h1>
        <div className="mt-5 flex gap-2">
          <button className={`btn ${mode === "now" ? "" : "ghost"}`} onClick={() => setMode("now")}>
            Now
          </button>
          <button className={`btn ${mode === "later" ? "" : "ghost"}`} onClick={() => setMode("later")}>
            Later
          </button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {services.map((s) => {
            const on = ids.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setIds((p) => (on ? p.filter((x) => x !== s.id) : [...p, s.id]))}
                className={`glass rounded-3xl p-4 text-left ${on ? "ring-1 ring-[var(--gold)]" : ""}`}
              >
                <p className="text-xs text-[var(--gold)]">{s.section_name}</p>
                <p className="display text-2xl">{s.name}</p>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  ₹{s.price_paise / 100} · {s.duration_min}m
                </p>
              </button>
            );
          })}
        </div>
      </div>
      <aside className="glass h-fit space-y-4 rounded-[28px] p-5">
        <select className="field" value={pro} onChange={(e) => setPro(e.target.value)}>
          <option value="fastest">Fastest</option>
          <option value="any">Any</option>
          {pros.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {mode === "later" && (
          <select className="field" value={start} onChange={(e) => setStart(e.target.value)}>
            <option value="">Slot</option>
            {preview.slots.map((s) => (
              <option key={s} value={s}>
                {new Date(s).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "short",
                })}
              </option>
            ))}
          </select>
        )}
        <p className="display text-4xl">₹{total / 100}</p>
        <p className="text-sm text-[var(--muted)]">
          {dur} min · wait {preview.wait}m
        </p>
        {user && user !== "load" && <p className="text-xs text-[var(--gold)]">{user.name}</p>}
        {msg && <p className="text-[var(--bad)]">{msg}</p>}

        {!gate && (
          <button className="btn w-full" disabled={!ids.length || user === "load"} onClick={confirm}>
            {user && user !== "load" ? "Confirm" : "Continue"}
          </button>
        )}

        {gate && !user && (
          <div className="space-y-3 border-t border-[var(--line)] pt-4">
            <p className="text-sm">Login to confirm</p>
            <div className="flex gap-2">
              <button className={`btn ${authTab === "login" ? "" : "ghost"}`} onClick={() => setAuthTab("login")}>
                Login
              </button>
              <button className={`btn ${authTab === "register" ? "" : "ghost"}`} onClick={() => setAuthTab("register")}>
                Register
              </button>
            </div>
            {authTab === "register" && (
              <input className="field" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            )}
            <input className="field" placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className="field" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button className="btn w-full" onClick={authThenBook}>
              Confirm
            </button>
            <button className="btn ghost w-full" onClick={() => setGate(false)}>
              Back
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="glass h-40 animate-pulse rounded-[28px]" />}>
      <BookInner />
    </Suspense>
  );
}
