"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const guest = [
  { href: "/", label: "Live" },
  { href: "/book", label: "Book your service" },
  { href: "/me", label: "Account" },
  { href: "/login", label: "Login" },
];

const staff = [
  { href: "/staff", label: "Floor" },
  { href: "/qr", label: "QR" },
  { href: "/owner", label: "Owner" },
];

export function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const item = (href: string, label: string) => (
    <Link
      key={href}
      href={href}
      className={`block rounded-xl px-4 py-3 text-base ${
        path === href ? "bg-white/10 text-[var(--gold2)]" : "text-[var(--ink)]"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#0b0a09]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="display text-2xl font-semibold">
            Lumen
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {[...guest, ...staff].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-full px-3 py-1.5 text-sm ${
                  path === l.href ? "bg-white/10 text-[var(--gold2)]" : "text-[var(--muted)]"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line)] md:hidden"
            aria-label={open ? "Close" : "Menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3.5 w-5">
              <span className="absolute top-0 left-0 h-0.5 w-5 bg-[var(--ink)]" />
              <span className="absolute top-[6px] left-0 h-0.5 w-5 bg-[var(--ink)]" />
              <span className="absolute bottom-0 left-0 h-0.5 w-5 bg-[var(--ink)]" />
            </span>
          </button>
        </div>
      </header>

      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/55 md:hidden"
          aria-label="Close"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 flex h-full w-[82%] max-w-xs flex-col bg-[#12100e] p-5 transition-transform duration-200 md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <p className="display text-3xl">Lumen</p>
          <button type="button" className="btn ghost h-9 min-h-0 px-3 text-xs" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <p className="mb-2 text-xs tracking-[0.2em] text-[var(--gold)] uppercase">Book</p>
        {guest.map((l) => item(l.href, l.label))}
        <p className="mb-2 mt-6 text-xs tracking-[0.2em] text-[var(--gold)] uppercase">Salon</p>
        {staff.map((l) => item(l.href, l.label))}
      </aside>
    </>
  );
}
