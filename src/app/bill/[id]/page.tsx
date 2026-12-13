"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function BillPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    fetch(`/api/bills/${id}`)
      .then((r) => r.json())
      .then(setData);
  }, [id]);

  const bill = data?.bill as {
    token: number;
    customer_name?: string;
    walk_in_name?: string;
    pro_name: string;
    total_paise: number;
    reference: string;
    pay_status: string;
    pay_method: string | null;
  };
  const items = (data?.items || []) as { name: string; price_paise: number }[];

  if (data?.error) return <p className="text-[var(--bad)]">Login</p>;
  if (!bill) return <div className="glass h-40 animate-pulse rounded-[28px]" />;

  return (
    <div className="glass mx-auto max-w-md rounded-[28px] p-8">
      <h1 className="display text-center text-4xl">Lumen</h1>
      <p className="mt-1 text-center text-sm text-[var(--muted)]">
        #{bill.token} · {bill.reference}
      </p>
      <p className="mt-6">{bill.customer_name || bill.walk_in_name}</p>
      <p className="text-sm text-[var(--muted)]">{bill.pro_name}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {items.map((i) => (
          <li key={i.name} className="flex justify-between">
            <span>{i.name}</span>
            <span>₹{i.price_paise / 100}</span>
          </li>
        ))}
      </ul>
      <p className="display mt-6 flex justify-between text-3xl">
        <span>Total</span>
        <span>₹{bill.total_paise / 100}</span>
      </p>
      <p className="mt-2 text-sm text-[var(--gold)]">
        {bill.pay_status}
        {bill.pay_method ? ` · ${bill.pay_method}` : ""}
      </p>
      <button className="btn mt-6 w-full" onClick={() => window.print()}>
        Print
      </button>
    </div>
  );
}
