"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginInner() {
  const q = useSearchParams();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const go = async () => {
    const r = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", phone, password }),
    });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error || "Fail");
      return;
    }
    const next = q.get("next") || (j.role === "OWNER" ? "/owner" : j.role === "CUSTOMER" ? "/me" : "/staff");
    router.push(next);
  };

  return (
    <div className="card3d mx-auto max-w-sm space-y-3 p-5">
      <h1 className="text-xl font-semibold">Login</h1>
      <input className="w-full rounded-xl border border-[var(--line)] p-3" placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <input className="w-full rounded-xl border border-[var(--line)] p-3" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className="text-[var(--bad)]">{msg}</p>}
      <button className="btn w-full" onClick={go}>
        Enter
      </button>
      <Link className="block text-sm underline" href="/register">
        Register
      </Link>
      <p className="text-xs text-[var(--muted)]">9000000001 owner123 · 9000000002 staff123 · 9000000004 cust123</p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
