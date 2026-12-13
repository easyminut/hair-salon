"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
    <div className="glass mx-auto max-w-md rounded-[28px] p-8">
      <h1 className="display text-5xl">Register</h1>
      <div className="mt-6 space-y-3">
        <input className="field" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field" placeholder="Mobile" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="field" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p className="text-[var(--bad)]">{msg}</p>}
        <button className="btn w-full" onClick={go}>
          Create
        </button>
        <Link className="block text-center text-sm text-[var(--gold)]" href="/login">
          Login
        </Link>
      </div>
    </div>
  );
}
