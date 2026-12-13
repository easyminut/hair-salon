import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const salon = await sqlOne("select * from salons limit 1");
  const revenue = await sqlOne<{ n: number }>(
    `select coalesce(sum(total_paise),0)::int as n from bills
     where pay_status='paid' and created_at::date = (now() at time zone 'Asia/Kolkata')::date`
  );
  const unpaid = await sqlOne<{ n: number }>(
    `select coalesce(sum(total_paise),0)::int as n from bills where pay_status='unpaid'`
  );
  const byPro = await sql(
    `select pr.name, coalesce(sum(b.total_paise),0)::int as revenue, count(*)::int as visits
     from bookings b
     join professionals p on p.id = b.professional_id
     join users pr on pr.id = p.user_id
     where b.status='completed' and b.completed_at::date = (now() at time zone 'Asia/Kolkata')::date
     group by pr.name`
  );
  const byService = await sql(
    `select bi.name, count(*)::int as n, sum(bi.price_paise)::int as revenue
     from bill_items bi join bills bl on bl.id = bi.bill_id
     where bl.created_at::date = (now() at time zone 'Asia/Kolkata')::date
     group by bi.name`
  );
  const bills = await sql(
    `select bl.id, bl.total_paise, bl.pay_status, bl.pay_method, b.token, b.reference, b.id as booking_id
     from bills bl join bookings b on b.id = bl.booking_id
     where bl.created_at::date = (now() at time zone 'Asia/Kolkata')::date
     order by bl.created_at desc`
  );
  return NextResponse.json({
    salon,
    today_revenue: revenue?.n ?? 0,
    unpaid: unpaid?.n ?? 0,
    by_pro: byPro,
    by_service: byService,
    bills,
  });
}

export async function POST(req: NextRequest) {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const body = (await req.json()) as {
    action: string;
    close_time?: string;
    reason?: string;
    section_id?: string;
    open?: boolean;
    name?: string;
    price?: number;
    duration?: number;
    section?: string;
    professional_id?: string;
    status?: string;
  };
  if (body.action === "open") {
    await sql(`update salons set status='open', booking_paused=false, status_reason=null`);
  } else if (body.action === "close") {
    await sql(`update salons set status='closed', status_reason=$1`, [
      body.reason || "Closed",
    ]);
  } else if (body.action === "emergency") {
    await sql(`update salons set status='emergency', booking_paused=true, status_reason=$1`, [
      body.reason || "Emergency",
    ]);
  } else if (body.action === "pause") {
    await sql(`update salons set booking_paused=true`);
  } else if (body.action === "resume") {
    await sql(`update salons set booking_paused=false, status='open'`);
  } else if (body.action === "close_early") {
    await sql(`update salons set close_time=$1`, [body.close_time || "18:00"]);
  } else if (body.action === "extend") {
    await sql(`update salons set close_time=$1, status='open'`, [
      body.close_time || "22:00",
    ]);
  } else if (body.action === "section") {
    await sql(`update sections set is_open=$2 where id=$1`, [
      body.section_id,
      body.open !== false,
    ]);
  } else if (body.action === "service") {
    const salon = await sqlOne<{ id: string }>("select id from salons limit 1");
    await sql(
      `insert into services (salon_id, section_id, name, price_paise, duration_min)
       values ($1,$2,$3,$4,$5)`,
      [
        salon!.id,
        body.section || null,
        body.name,
        Math.round((body.price || 0) * 100),
        body.duration || 30,
      ]
    );
  } else if (body.action === "holiday") {
    const salon = await sqlOne<{ id: string }>("select id from salons limit 1");
    await sql(`insert into holidays (salon_id, day, reason) values ($1, (now() at time zone 'Asia/Kolkata')::date, $2)`, [
      salon!.id,
      body.reason || "Holiday",
    ]);
  } else if (body.action === "pro_status") {
    await sql(`update professionals set status=$2 where id=$1`, [
      body.professional_id,
      body.status,
    ]);
  } else {
    return NextResponse.json({ error: "Unknown" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
