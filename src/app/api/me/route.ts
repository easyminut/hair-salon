import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const bookings = await sql(
    `select b.*, pr.name as pro_name
     from bookings b
     left join professionals p on p.id = b.professional_id
     left join users pr on pr.id = p.user_id
     where b.customer_id=$1
     order by b.created_at desc limit 50`,
    [s.id]
  );
  const bills = await sql(
    `select bl.*, b.reference, b.token
     from bills bl join bookings b on b.id = bl.booking_id
     where b.customer_id=$1 order by bl.created_at desc limit 50`,
    [s.id]
  );
  return NextResponse.json({ user: s, bookings, bills });
}

export async function POST(req: NextRequest) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const body = (await req.json()) as { action: string; booking_id: string; start?: string };
  if (body.action === "cancel") {
    const rows = await sql(
      `update bookings set status='cancelled' where id=$1 and customer_id=$2 and status in ('waiting','confirmed','awaiting','checked_in') returning id`,
      [body.booking_id, s.id]
    );
    if (!rows.length) return NextResponse.json({ error: "Closed" }, { status: 400 });
  } else if (body.action === "checkin") {
    await sql(
      `update bookings set status='checked_in', checked_in_at=now() where id=$1 and customer_id=$2`,
      [body.booking_id, s.id]
    );
  } else if (body.action === "reschedule" && body.start) {
    await sql(
      `update bookings set expected_start=$3, status='confirmed' where id=$1 and customer_id=$2`,
      [body.booking_id, s.id, body.start]
    );
  }
  return NextResponse.json({ ok: true });
}
