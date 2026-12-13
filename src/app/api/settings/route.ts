import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ensureSchema } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  await ensureSchema();
  const salon = await sqlOne(
    `select tax_pct, remind_min, open_time, close_time from salons limit 1`
  );
  const services = await sql(
    `select s.id, s.name, s.price_paise, s.duration_min, sec.name as section_name
     from services s left join sections sec on sec.id = s.section_id
     where s.active = true order by s.name`
  );
  const staff = await sql(
    `select u.id, u.name, u.role, u.can_bill, p.id as professional_id, p.shift_start, p.shift_end
     from users u
     left join professionals p on p.user_id = u.id
     where u.role in ('STYLIST','RECEPTION','OWNER')
     order by u.role, u.name`
  );
  return NextResponse.json({ salon, services, staff });
}

export async function POST(req: NextRequest) {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  await ensureSchema();
  const body = (await req.json()) as {
    action: string;
    tax_pct?: number;
    remind_min?: number;
    service_id?: string;
    name?: string;
    price?: number;
    duration?: number;
    user_id?: string;
    can_bill?: boolean;
    professional_id?: string;
    shift_start?: string;
    shift_end?: string;
  };
  if (body.action === "salon") {
    await sql(`update salons set tax_pct=$1, remind_min=$2`, [
      Math.max(0, Math.round(body.tax_pct || 0)),
      Math.max(0, Math.round(body.remind_min || 0)),
    ]);
  } else if (body.action === "service" && body.service_id) {
    await sql(`update services set name=$2, price_paise=$3, duration_min=$4 where id=$1`, [
      body.service_id,
      body.name,
      Math.round((body.price || 0) * 100),
      body.duration || 30,
    ]);
  } else if (body.action === "bill_right" && body.user_id) {
    await sql(`update users set can_bill=$2 where id=$1 and role <> 'OWNER'`, [body.user_id, !!body.can_bill]);
  } else if (body.action === "shift" && body.professional_id) {
    await sql(`update professionals set shift_start=$2, shift_end=$3 where id=$1`, [
      body.professional_id,
      body.shift_start || "09:00",
      body.shift_end || "21:00",
    ]);
  } else {
    return NextResponse.json({ error: "Unknown" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
