import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const s = await requireRole(["OWNER", "RECEPTION", "STYLIST"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const rows = await sql(
    `select b.id, b.token, b.status, b.created_at, b.total_paise,
            coalesce(u.name, b.walk_in_name) as name,
            coalesce(u.phone, b.walk_in_phone) as phone,
            (select string_agg(distinct bi.name, ', ') from booking_items bi where bi.booking_id = b.id) as services,
            bl.pay_status
     from bookings b
     left join users u on u.id = b.customer_id
     left join lateral (
       select pay_status from bills where booking_id = b.id order by created_at desc limit 1
     ) bl on true
     where ($1 = '' or coalesce(u.name, b.walk_in_name, '') ilike '%' || $1 || '%'
            or coalesce(u.phone, b.walk_in_phone, '') ilike '%' || $1 || '%')
     order by b.created_at desc
     limit 40`,
    [q]
  );
  return NextResponse.json({ visits: rows });
}
