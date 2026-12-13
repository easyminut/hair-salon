"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Floor, type Chair } from "./Floor";

type Service = {
  id: string;
  name: string;
  price_paise: number;
  duration_min: number;
  section_name: string;
  section_slug: string;
};

type Pro = { id: string; name: string; specializations: string; status: string; experience: string };

export function HomeClient({
  sectionSlug,
  proId,
}: {
  sectionSlug?: string;
  proId?: string;
}) {
  const [data, setData] = useState<null | Record<string, unknown>>(null);
  const [err, setErr] = useState("");
  const [list, setList] = useState(false);
  const [pick, setPick] = useState<Chair | null>(null);
  const [sec, setSec] = useState(sectionSlug || "all");

  useEffect(() => {
    const load = () =>
      fetch("/api/public")
        .then((r) => r.json())
        .then((j) => {
          if (j.error) setErr(j.error);
          else setData(j);
        })
        .catch(() => setErr("Offline"));
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  if (err) return <p className="text-[var(--bad)]">{err}</p>;
  if (!data) {
    return <div className="glass h-72 animate-pulse rounded-[28px]" />;
  }

  const salon = data.salon as {
    name: string;
    open: boolean;
    open_time: string;
    close_time: string;
  };
  const chairs = (data.chairs || []) as Chair[];
  const sections = (data.sections || []) as { id: string; name: string; slug: string; is_open: boolean }[];
  const services = (data.services || []) as Service[];
  const pros = (data.professionals || []) as Pro[];
  const shown = sec === "all" ? services : services.filter((s) => s.section_slug === sec);

  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="text-sm tracking-[0.28em] text-[var(--gold)] uppercase">{salon.name}</p>
          <h1 className="display mt-3 text-5xl font-semibold sm:text-6xl md:text-7xl">
            {salon.open ? "Open" : "Closed"}
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            {salon.open_time} – {salon.close_time}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              ["Wait", `${data.min_wait}m`],
              ["Free", String(data.free_pros)],
              ["Queue", String(data.waiting)],
            ].map(([k, v]) => (
              <div key={k} className="glass rounded-2xl px-4 py-3">
                <p className="text-xs text-[var(--muted)]">{k}</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">{v}</p>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className="btn" href={`/book?mode=now${proId ? `&pro=${proId}` : ""}`}>
              Book your service
            </Link>
            <Link className="btn ghost" href="/book?mode=later">
              Book later
            </Link>
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Floor</span>
            <button type="button" onClick={() => setList(!list)}>
              {list ? "3D" : "List"}
            </button>
          </div>
          {list ? (
            <ul className="glass space-y-2 rounded-[28px] p-4">
              {chairs.map((c) => (
                <li key={c.id} className="flex justify-between text-sm">
                  <span>
                    {c.name} · {c.pro_name || "—"}
                  </span>
                  <span className="text-[var(--muted)]">
                    {c.status} · {c.wait_min}m
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Floor
              chairs={chairs}
              onPick={(id) => setPick(chairs.find((c) => c.id === id) || null)}
            />
          )}
          {pick && (
            <div className="glass mt-3 rounded-2xl p-4 text-sm">
              <p className="display text-2xl">{pick.pro_name || pick.name}</p>
              <p className="text-[var(--muted)]">
                {pick.name} · Wait {pick.wait_min}m · Ahead {pick.ahead}
              </p>
              <Link className="btn mt-3" href="/book?mode=now">
                Book
              </Link>
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap gap-2">
          <button className={`btn ${sec === "all" ? "" : "ghost"}`} onClick={() => setSec("all")}>
            All
          </button>
          {sections.map((s) => (
            <button
              key={s.slug}
              className={`btn ${sec === s.slug ? "" : "ghost"}`}
              onClick={() => setSec(s.slug)}
            >
              {s.name}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <Link
              key={s.id}
              href={`/book?mode=now&svc=${s.id}`}
              className="glass rounded-3xl p-5 transition hover:-translate-y-1"
            >
              <p className="text-xs tracking-widest text-[var(--gold)] uppercase">{s.section_name}</p>
              <p className="display mt-2 text-3xl">{s.name}</p>
              <p className="mt-3 text-sm text-[var(--muted)]">
                ₹{s.price_paise / 100} · {s.duration_min} min
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="display mb-4 text-3xl">Team</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {pros.map((p) => (
            <Link key={p.id} href={`/p/${p.id}`} className="glass rounded-3xl p-5">
              <p className="display text-2xl">{p.name}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{p.specializations}</p>
              <p className="mt-3 text-xs uppercase tracking-wider text-[var(--gold)]">{p.status}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
