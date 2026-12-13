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
    const next =
      q.get("next") || (j.role === "OWNER" ? "/owner" : j.role === "CUSTOMER" ? "/me" : "/staff");
    router.push(next);
  };

  return (
    <div className="glass mx-auto max-w-md rounded-[28px] p-8">
      <h1 className="display text-5xl">Login</h1>
      <div className="mt-6 space-y-3">
        <input className="field" placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="field" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p className="text-[var(--bad)]">{msg}</p>}
        <button className="btn w-full" onClick={go}>
          Enter
        </button>
        <Link className="block text-center text-sm text-[var(--gold)]" href="/register">
          Register
        </Link>
      </div>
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
