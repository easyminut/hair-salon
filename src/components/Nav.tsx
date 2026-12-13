"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type User = { role: string; name: string } | null;

function panel(role?: string) {
  if (role === "OWNER") return { href: "/owner", label: "Owner" };
  if (role === "STYLIST" || role === "RECEPTION") return { href: "/staff", label: "Floor" };
  if (role === "CUSTOMER") return { href: "/me", label: "Account" };
  return { href: "/login", label: "Login" };
}

export function Nav() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User>(null);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((j) => setUser(j.user || null))
      .catch(() => setUser(null));
  }, [path]);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const corner = panel(user?.role);
  const side = [{ href: "/", label: "Live" }, { href: "/book", label: "Book" }];
  const staff = user?.role === "OWNER" || user?.role === "STYLIST" || user?.role === "RECEPTION";
  if (user?.role === "OWNER") {
    side.push(
      { href: "/owner", label: "Owner" },
      { href: "/staff", label: "Floor" },
      { href: "/billing", label: "Bill" },
      { href: "/calendar", label: "Day" },
      { href: "/clients", label: "Clients" },
      { href: "/reports", label: "Reports" },
      { href: "/settings", label: "Settings" },
      { href: "/qr", label: "QR" }
    );
  } else if (user?.role === "STYLIST" || user?.role === "RECEPTION") {
    side.push(
      { href: "/staff", label: "Floor" },
      { href: "/billing", label: "Bill" },
      { href: "/calendar", label: "Day" },
      { href: "/clients", label: "Clients" },
      { href: "/reports", label: "Reports" }
    );
  } else if (user?.role === "CUSTOMER") {
    side.push({ href: "/me", label: "Account" });
  }

  const logout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    window.location.assign("/");
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#0b0a09]">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <button
            type="button"
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--line)] ${staff ? "" : "md:hidden"}`}
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3.5 w-5">
              <span className="absolute top-0 left-0 h-0.5 w-5 bg-[var(--ink)]" />
              <span className="absolute top-[6px] left-0 h-0.5 w-5 bg-[var(--ink)]" />
              <span className="absolute bottom-0 left-0 h-0.5 w-5 bg-[var(--ink)]" />
            </span>
          </button>
          {path !== "/" && (
            <button type="button" className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => router.back()}>
              Back
            </button>
          )}
          <Link href="/" className="display flex-1 text-2xl font-semibold md:flex-none">
            Lumen
          </Link>
          <nav className="hidden flex-1 items-center gap-1 md:flex">
            <Link href="/" className={`rounded-full px-3 py-1.5 text-sm ${path === "/" ? "text-[var(--gold2)]" : "text-[var(--muted)]"}`}>
              Live
            </Link>
            <Link href="/book" className={`rounded-full px-3 py-1.5 text-sm ${path === "/book" ? "text-[var(--gold2)]" : "text-[var(--muted)]"}`}>
              Book
            </Link>
          </nav>
          <Link href={corner.href} className="btn h-9 min-h-0 shrink-0 px-4 text-xs">
            {corner.label}
          </Link>
        </div>
      </header>

      {open && (
        <button type="button" className={`fixed inset-0 z-40 bg-black/55 ${staff ? "" : "md:hidden"}`} aria-label="Close" onClick={() => setOpen(false)} />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 flex h-full w-[82%] max-w-xs flex-col bg-[#12100e] p-5 transition-transform duration-200 ${staff ? "" : "md:hidden"} ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <p className="display text-3xl">Lumen</p>
          <button type="button" className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        {side.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`block rounded-xl px-4 py-3 text-base ${path === l.href ? "bg-white/10 text-[var(--gold2)]" : ""}`}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </Link>
        ))}
        {user && (
          <button type="button" className="btn ghost mt-6" onClick={logout}>
            Logout
          </button>
        )}
      </aside>
    </>
  );
}
