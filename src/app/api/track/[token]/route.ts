import { NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { waitForPro } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export async function GET(
  _: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  const b = await sqlOne<Record<string, unknown>>(
    `select b.*, u.name as customer_name, pr.name as pro_name, c.name as chair_name
     from bookings b
     left join users u on u.id = b.customer_id
     left join professionals p on p.id = b.professional_id
     left join users pr on pr.id = p.user_id
     left join chairs c on c.id = b.chair_id
     where b.reference = $1 or b.token::text = $1
     order by b.created_at desc limit 1`,
    [token]
  );
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const items = await sql(
    `select name, price_paise, duration_min from booking_items where booking_id=$1`,
    [b.id]
  );
  let ahead = 0;
  let wait = 0;
  if (b.professional_id && b.status !== "completed" && b.status !== "cancelled") {
    const w = await waitForPro(String(b.professional_id), 0);
    ahead = w.ahead;
    wait = w.wait;
  }
  return NextResponse.json({ booking: b, items, ahead, wait, updated: new Date().toISOString() });
}
