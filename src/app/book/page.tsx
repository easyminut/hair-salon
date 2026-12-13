"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

function BookInner() {
  const q = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [mode, setMode] = useState(q.get("mode") || "now");
  const [ids, setIds] = useState<string[]>([]);
  const [pro, setPro] = useState("fastest");
  const [start, setStart] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then(setData);
  }, []);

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

  const submit = async () => {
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
      sessionStorage.setItem("draft", JSON.stringify({ mode, ids, pro, start }));
      router.push("/login?next=/book");
      return;
    }
    if (!r.ok) {
      setMsg(j.error || "Fail");
      return;
    }
    router.push(`/track/${j.reference}`);
  };

  const restored = useMemo(() => {
    if (typeof window === "undefined") return null;
    const d = sessionStorage.getItem("draft");
    return d;
  }, []);
  useEffect(() => {
    if (!restored) return;
    try {
      const d = JSON.parse(restored);
      setMode(d.mode);
      setIds(d.ids);
      setPro(d.pro);
      setStart(d.start || "");
    } catch {}
  }, [restored]);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="card3d space-y-3 p-4">
        <div className="flex gap-2">
          <button className={`btn ${mode === "now" ? "" : "ghost"}`} onClick={() => setMode("now")}>
            Now
          </button>
          <button className={`btn ${mode === "later" ? "" : "ghost"}`} onClick={() => setMode("later")}>
            Later
          </button>
        </div>
        {services.map((s) => (
          <label key={s.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] px-3 py-2">
            <span>
              <input
                type="checkbox"
                checked={ids.includes(s.id)}
                onChange={() =>
                  setIds((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))
                }
              />{" "}
              {s.name}
              <span className="ml-2 text-xs text-[var(--muted)]">{s.section_name}</span>
            </span>
            <span>
              ₹{s.price_paise / 100} · {s.duration_min}m
            </span>
          </label>
        ))}
      </div>
      <div className="card3d space-y-3 p-4">
        <select
          className="w-full rounded-xl border border-[var(--line)] bg-white p-3"
          value={pro}
          onChange={(e) => setPro(e.target.value)}
        >
          <option value="fastest">Fastest</option>
          <option value="any">Any</option>
          {pros.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {mode === "later" && (
          <input
            type="datetime-local"
            className="w-full rounded-xl border border-[var(--line)] p-3"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        )}
        <p>
          ₹{total / 100} · {dur}m
        </p>
        {msg && <p className="text-[var(--bad)]">{msg}</p>}
        <button className="btn w-full" disabled={!ids.length} onClick={submit}>
          Confirm
        </button>
      </div>
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<p>…</p>}>
      <BookInner />
    </Suspense>
  );
}
