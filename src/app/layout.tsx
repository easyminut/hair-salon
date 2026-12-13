import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Lumen Salon",
  description: "Live queue and booking",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_88%,white)] px-4 py-3 backdrop-blur">
          <Link href="/" className="font-semibold tracking-tight">
            Lumen
          </Link>
          <nav className="flex flex-wrap gap-3 text-sm">
            <Link href="/book">Book</Link>
            <Link href="/staff">Floor</Link>
            <Link href="/owner">Owner</Link>
            <Link href="/me">Me</Link>
            <Link href="/login">Login</Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5">{children}</main>
      </body>
    </html>
  );
}
