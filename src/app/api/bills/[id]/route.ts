import { NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  const bill = await sqlOne<Record<string, unknown>>(
    `select bl.*, b.token, b.reference, b.customer_id, b.walk_in_name,
            u.name as customer_name, pr.name as pro_name
     from bills bl
     join bookings b on b.id = bl.booking_id
     left join users u on u.id = b.customer_id
     left join professionals p on p.id = b.professional_id
     left join users pr on pr.id = p.user_id
     where bl.id::text = $1 or b.id::text = $1
     order by bl.created_at desc limit 1`,
    [id]
  );
  if (!bill) return NextResponse.json({ error: "Missing" }, { status: 404 });
  const staff = s && ["OWNER", "RECEPTION", "STYLIST"].includes(s.role);
  if (!staff && s?.id !== bill.customer_id) {
    return NextResponse.json({ error: "Auth" }, { status: 401 });
  }
  const items = await sql(
    `select name, price_paise from bill_items where bill_id=$1`,
    [bill.id]
  );
  return NextResponse.json({ bill, items });
}
