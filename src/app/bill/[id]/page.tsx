"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function BillPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch("/api/staff")
      .then((r) => r.json())
      .then(async (board) => {
        const b = (board.bookings || []).find((x: { id: string }) => x.id === id);
        const itemsRes = await fetch(`/api/track/${b?.reference || id}`);
        const t = await itemsRes.json();
        setData({ b, t });
      });
  }, [id]);

  const b = data?.b as {
    token: number;
    customer_name?: string;
    walk_in_name?: string;
    pro_name: string;
    total_paise: number;
    reference: string;
    status: string;
  };
  const items = ((data?.t as { items?: { name: string; price_paise: number }[] })?.items || []);

  if (!b) return <p>…</p>;

  return (
    <div className="card3d mx-auto max-w-md p-6 print:shadow-none">
      <h1 className="text-center text-xl font-semibold">Lumen Salon</h1>
      <p className="text-center text-sm">#{b.token} · {b.reference}</p>
      <p className="mt-4">{b.customer_name || b.walk_in_name}</p>
      <p className="text-sm">{b.pro_name}</p>
      <ul className="mt-4 space-y-1 text-sm">
        {items.map((i) => (
          <li key={i.name} className="flex justify-between">
            <span>{i.name}</span>
            <span>₹{i.price_paise / 100}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex justify-between text-lg font-semibold">
        <span>Total</span>
        <span>₹{b.total_paise / 100}</span>
      </p>
      <button className="btn mt-4 w-full" onClick={() => window.print()}>
        Print
      </button>
    </div>
  );
}
