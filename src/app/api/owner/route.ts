import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ensureSchema } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  await ensureSchema();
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
  const bookings = await sql(
    `select b.id, b.token, b.reference, b.status, b.mode, b.duration_min, b.total_paise,
            b.expected_start, b.expected_end, b.professional_id, b.created_at,
            coalesce(u.name, b.walk_in_name) as customer_name,
            coalesce(u.phone, b.walk_in_phone) as customer_phone,
            b.reminded_at,
            bl.pay_status, bl.pay_method,
            pr.name as pro_name,
            (select string_agg(distinct bi.name, ', ') from booking_items bi where bi.booking_id = b.id) as services
     from bookings b
     left join users u on u.id = b.customer_id
     left join professionals p on p.id = b.professional_id
     left join users pr on pr.id = p.user_id
     left join lateral (
       select pay_status, pay_method, total_paise from bills
       where booking_id = b.id order by created_at desc limit 1
     ) bl on true
     order by b.created_at desc
     limit 120`
  );
  const professionals = await sql(
    `select p.id, u.name, p.status from professionals p join users u on u.id = p.user_id order by u.name`
  );
  const sections = await sql(`select id, name, slug, is_open from sections order by sort`);
  const month = await sqlOne<{ revenue: number; visits: number; bills: number }>(
    `select coalesce(sum(total_paise) filter (where pay_status='paid'),0)::int as revenue,
            count(*)::int as bills,
            (select count(*)::int from bookings
              where status='completed'
                and completed_at >= date_trunc('month', now() at time zone 'Asia/Kolkata')
                and completed_at < date_trunc('month', now() at time zone 'Asia/Kolkata') + interval '1 month') as visits
     from bills
     where created_at >= date_trunc('month', now() at time zone 'Asia/Kolkata')
       and created_at < date_trunc('month', now() at time zone 'Asia/Kolkata') + interval '1 month'`
  );
  const history = await sql(
    `select (created_at at time zone 'Asia/Kolkata')::date as day,
            coalesce(sum(total_paise) filter (where pay_status='paid'),0)::int as revenue,
            count(*)::int as bills
     from bills
     where created_at >= (now() at time zone 'Asia/Kolkata')::date - 30
     group by 1
     order by 1 desc`
  );
  const monthByPro = await sql(
    `select pr.name, coalesce(sum(b.total_paise),0)::int as revenue, count(*)::int as visits
     from bookings b
     join professionals p on p.id = b.professional_id
     join users pr on pr.id = p.user_id
     where b.status='completed'
       and b.completed_at >= date_trunc('month', now() at time zone 'Asia/Kolkata')
     group by pr.name
     order by revenue desc`
  );
  const monthByService = await sql(
    `select bi.name, count(*)::int as n, coalesce(sum(bi.price_paise),0)::int as revenue
     from bill_items bi join bills bl on bl.id = bi.bill_id
     where bl.created_at >= date_trunc('month', now() at time zone 'Asia/Kolkata')
     group by bi.name
     order by revenue desc`
  );
  return NextResponse.json({
    salon,
    today_revenue: revenue?.n ?? 0,
    unpaid: unpaid?.n ?? 0,
    by_pro: byPro,
    by_service: byService,
    bills,
    bookings,
    professionals,
    sections,
    month,
    history,
    month_by_pro: monthByPro,
    month_by_service: monthByService,
  });
}

export async function POST(req: NextRequest) {
  const s = await requireRole(["OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  await ensureSchema();
  const body = (await req.json()) as {
    action: string;
    close_time?: string;
    reason?: string;
    section_id?: string;
    open?: boolean;
    name?: string;
    price?: number;
    duration?: number;
    service_id?: string;
    section?: string;
    professional_id?: string;
    status?: string;
    open_time?: string;
    booking_id?: string;
    expected_start?: string;
    expected_end?: string;
    duration_min?: number;
  };
  try {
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
    await sql(`update salons set status='paused', booking_paused=true, status_reason='Paused'`);
  } else if (body.action === "resume") {
    await sql(`update salons set status='open', booking_paused=false, status_reason=null`);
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
  } else if (body.action === "service_update" && body.service_id) {
    await sql(`update services set name=$2, price_paise=$3, duration_min=$4 where id=$1`, [
      body.service_id,
      body.name,
      Math.round((body.price || 0) * 100),
      body.duration || 30,
    ]);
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
  } else if (body.action === "hours") {
    const hm = (v?: string) => {
      const m = String(v || "").match(/^(\d{1,2}):(\d{2})/);
      if (!m) return null;
      const h = Number(m[1]);
      const min = Number(m[2]);
      if (h > 23 || min > 59) return null;
      return `${String(h).padStart(2, "0")}:${m[2]}`;
    };
    const open = hm(body.open_time);
    const close = hm(body.close_time);
    if (!open || !close || open >= close) {
      return NextResponse.json({ error: "Hours" }, { status: 400 });
    }
    await sql(`update salons set open_time=$1, close_time=$2`, [open, close]);
  } else if (body.action === "booking_update" && body.booking_id) {
    await sql(
      `update bookings set
         status = coalesce($2, status),
         professional_id = coalesce($3::uuid, professional_id),
         expected_start = coalesce($4::timestamptz, expected_start),
         expected_end = coalesce($5::timestamptz, expected_end),
         duration_min = coalesce($6, duration_min)
       where id=$1`,
      [
        body.booking_id,
        body.status || null,
        body.professional_id || null,
        body.expected_start || null,
        body.expected_end || null,
        body.duration_min ?? null,
      ]
    );
  } else if (body.action === "booking_delete" && body.booking_id) {
    await sql(`delete from payments where bill_id in (select id from bills where booking_id=$1)`, [
      body.booking_id,
    ]);
    await sql(`delete from bill_items where bill_id in (select id from bills where booking_id=$1)`, [
      body.booking_id,
    ]);
    await sql(`delete from bills where booking_id=$1`, [body.booking_id]);
    await sql(`delete from booking_items where booking_id=$1`, [body.booking_id]);
    await sql(`delete from bookings where id=$1`, [body.booking_id]);
  } else {
    return NextResponse.json({ error: "Unknown" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
