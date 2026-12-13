"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const go = async () => {
    const r = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "register", name, phone, password }),
    });
    const j = await r.json();
    if (!r.ok) {
      setMsg(j.error || "Fail");
      return;
    }
    router.push("/book");
  };

  return (
    <div className="card3d mx-auto max-w-sm space-y-3 p-5">
      <h1 className="text-xl font-semibold">Register</h1>
      <input className="w-full rounded-xl border border-[var(--line)] p-3" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="w-full rounded-xl border border-[var(--line)] p-3" placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <input className="w-full rounded-xl border border-[var(--line)] p-3" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {msg && <p className="text-[var(--bad)]">{msg}</p>}
      <button className="btn w-full" onClick={go}>
        Create
      </button>
    </div>
  );
}
