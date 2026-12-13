"use client";

import Link from "next/link";

export default function QrPage() {
  const url = typeof window !== "undefined" ? `${window.location.origin}/book?src=qr` : "";
  return (
    <div className="mx-auto max-w-md print:max-w-none">
      <div className="glass rounded-[32px] p-10 text-center">
        <p className="display text-5xl">Lumen</p>
        <p className="mt-2 text-sm tracking-[0.3em] text-[var(--gold)] uppercase">Book your service</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt="QR"
          className="mx-auto mt-8 rounded-2xl bg-white p-4"
          width={260}
          height={260}
          src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(url)}`}
        />
        <p className="mt-6 text-lg">Scan to wait · Scan to book</p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Link className="btn ghost" href="/s/men">
            Men
          </Link>
          <Link className="btn ghost" href="/s/women">
            Women
          </Link>
        </div>
        <button className="btn mt-6" onClick={() => window.print()}>
          Print
        </button>
      </div>
    </div>
  );
}
