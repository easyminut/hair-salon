"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setMsg("");
    setBusy(true);
    try {
      const r = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", phone, password }),
      });
      const j = await r.json();
      if (!r.ok) {
        setMsg(j.error || "Bad login");
        setBusy(false);
        return;
      }
      window.location.assign(j.redirect || "/");
    } catch {
      setMsg("Network");
      setBusy(false);
    }
  };

  return (
    <div className="glass mx-auto max-w-md rounded-[28px] p-8">
      <h1 className="display text-5xl">Login</h1>
      <div className="mt-6 space-y-3">
        <input className="field" placeholder="Mobile" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="field" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p className="text-[var(--bad)]">{msg}</p>}
        <button type="button" className="btn w-full" disabled={busy} onClick={go}>
          {busy ? "…" : "Enter"}
        </button>
        <Link className="block text-center text-sm text-[var(--gold)]" href="/register">
          Register
        </Link>
      </div>
    </div>
  );
}
