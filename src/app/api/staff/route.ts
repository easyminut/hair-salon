import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { nextToken, staffBoard } from "@/lib/schedule";
import { ensureSchema } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireRole(["STYLIST", "RECEPTION", "OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  await ensureSchema();
  const board = await staffBoard();
  if (!board) return NextResponse.json({ error: "No salon" }, { status: 400 });
  const filterPro = (rows: { professional_id?: string }[]) =>
    s.role === "STYLIST" && s.professional_id
      ? rows.filter((b) => b.professional_id === s.professional_id)
      : rows;
  const bookings = filterPro((board.bookings as unknown as { professional_id: string }[]) || []);
  const waiting_list = filterPro(
    (board.waiting_list as unknown as { professional_id: string }[]) || []
  );
  const upcoming = filterPro((board.upcoming as unknown as { professional_id: string }[]) || []);
  const next = waiting_list[0] ?? null;
  const salonRow = await sqlOne<{ remind_min: number }>(`select coalesce(remind_min,5)::int as remind_min from salons limit 1`);
  const remindMin = salonRow?.remind_min ?? 5;
  const inSvc = (bookings as { status: string; remaining_min?: number | null }[]).find((b) => b.status === "in_service");
  const due = inSvc ? Number(inSvc.remaining_min ?? 0) : 0;
  const nxt = next as { id?: string; token?: number; reminded_at?: string | null; customer_name?: string; walk_in_name?: string } | null;
  if (nxt?.id && !nxt.reminded_at && due <= remindMin) {
    const marked = await sql(
      `update bookings set reminded_at=now() where id=$1 and reminded_at is null returning id`,
      [nxt.id]
    );
    if (marked.length) {
      const who = nxt.customer_name || nxt.walk_in_name || "Guest";
      await sql(`insert into reminders (booking_id, message) values ($1,$2)`, [
        nxt.id,
        `Token #${nxt.token} ${who} is next`,
      ]);
    }
  }
  const reminders = await sql(
    `select id, message, created_at from reminders where created_at > now() - interval '1 day' order by created_at desc limit 8`
  );
  const me = await sqlOne<{ can_bill: boolean }>(`select can_bill from users where id=$1`, [s.id]);
  return NextResponse.json({
    ...board,
    bookings,
    waiting_list,
    upcoming,
    next,
    me: { ...s, can_bill: s.role === "OWNER" || me?.can_bill === true },
    reminders,
  });
}

export async function POST(req: NextRequest) {
  const s = await requireRole(["STYLIST", "RECEPTION", "OWNER"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const body = (await req.json()) as {
    action: string;
    booking_id?: string;
    remaining_min?: number;
    name?: string;
    phone?: string;
    service_ids?: string[];
    professional_id?: string;
    pay_method?: string;
    tip?: number;
    discount?: number;
    amount_paise?: number;
    chair_id?: string;
    at?: string;
  };
  const now = new Date().toISOString();
  const mayBill = async () => {
    if (s.role === "OWNER") return true;
    const u = await sqlOne<{ can_bill: boolean }>(`select can_bill from users where id=$1`, [s.id]);
    return u?.can_bill === true;
  };

  if (body.action === "walkin") {
    if (!["RECEPTION", "OWNER"].includes(s.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const salon = await sqlOne<{ id: string }>("select id from salons limit 1");
    const services = await sql<{
      id: string;
      name: string;
      price_paise: number;
      duration_min: number;
      section_id: string | null;
    }>(`select * from services where id = any($1::uuid[])`, [body.service_ids || []]);
    const duration = services.reduce((a, x) => a + x.duration_min, 0);
    const total = services.reduce((a, x) => a + x.price_paise, 0);
    const token = await nextToken(salon!.id);
    const ref = `WK${Date.now().toString(36).toUpperCase()}`;
    const b = await sqlOne<{ id: string }>(
      `insert into bookings (salon_id, walk_in_name, walk_in_phone, professional_id, section_id, mode, status, token, reference, total_paise, duration_min, remaining_min, expected_start)
       values ($1,$2,$3,$4,$5,'now','waiting',$6,$7,$8,$9,$9,now()) returning id`,
      [
        salon!.id,
        body.name || "Walk-in",
        body.phone || null,
        body.professional_id || null,
        services[0]?.section_id ?? null,
        token,
        ref,
        total,
        duration,
      ]
    );
    for (const sv of services) {
      await sql(
        `insert into booking_items (booking_id, service_id, name, price_paise, duration_min) values ($1,$2,$3,$4,$5)`,
        [b!.id, sv.id, sv.name, sv.price_paise, sv.duration_min]
      );
    }
    return NextResponse.json({ ok: true, token, reference: ref });
  }

  if (body.action === "counter") {
    if (!(await mayBill())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const salon = await sqlOne<{ id: string }>("select id from salons limit 1");
    const services = await sql<{
      id: string;
      name: string;
      price_paise: number;
      duration_min: number;
      section_id: string | null;
    }>(`select * from services where id = any($1::uuid[])`, [body.service_ids || []]);
    if (!services.length) return NextResponse.json({ error: "Service" }, { status: 400 });
    const duration = services.reduce((a, x) => a + x.duration_min, 0);
    const total = services.reduce((a, x) => a + x.price_paise, 0);
    const token = await nextToken(salon!.id);
    const ref = `BL${Date.now().toString(36).toUpperCase()}`;
    const at = body.at ? new Date(body.at).toISOString() : now;
    const b = await sqlOne<{ id: string }>(
      `insert into bookings (salon_id, walk_in_name, walk_in_phone, section_id, mode, status, token, reference, total_paise, duration_min, remaining_min, expected_start, completed_at)
       values ($1,$2,$3,$4,'now','completed',$5,$6,$7,$8,0,$9,$9) returning id`,
      [
        salon!.id,
        body.name || "Walk-in",
        body.phone || null,
        services[0]?.section_id ?? null,
        token,
        ref,
        total,
        duration,
        at,
      ]
    );
    for (const sv of services) {
      await sql(
        `insert into booking_items (booking_id, service_id, name, price_paise, duration_min) values ($1,$2,$3,$4,$5)`,
        [b!.id, sv.id, sv.name, sv.price_paise, sv.duration_min]
      );
    }
    const bill = await sqlOne<{ id: string }>(
      `insert into bills (booking_id, salon_id, total_paise, pay_status, created_at) values ($1,$2,$3,'unpaid',$4) returning id`,
      [b!.id, salon!.id, total, at]
    );
    for (const sv of services) {
      await sql(`insert into bill_items (bill_id, name, price_paise) values ($1,$2,$3)`, [
        bill!.id,
        sv.name,
        sv.price_paise,
      ]);
    }
    return NextResponse.json({ ok: true, token, reference: ref, bill_id: bill!.id });
  }

  if (!body.booking_id) return NextResponse.json({ error: "Booking" }, { status: 400 });
  const b = await sqlOne<{
    id: string;
    salon_id: string;
    professional_id: string | null;
    chair_id: string | null;
    total_paise: number;
    duration_min: number;
  }>(`select * from bookings where id=$1`, [body.booking_id]);
  if (!b) return NextResponse.json({ error: "Missing" }, { status: 404 });

  if (body.action === "start") {
    await sql(
      `update bookings set status='in_service', started_at=$2, remaining_min=duration_min where id=$1`,
      [b.id, now]
    );
    if (b.professional_id) {
      await sql(`update professionals set status='in_service' where id=$1`, [
        b.professional_id,
      ]);
    }
    if (b.chair_id) {
      await sql(`update chairs set status='in_service' where id=$1`, [b.chair_id]);
    }
  } else if (body.action === "complete") {
    const existing = await sqlOne<{ id: string }>(
      `select id from bills where booking_id=$1 limit 1`,
      [b.id]
    );
    if (existing) return NextResponse.json({ ok: true, bill_id: existing.id });
    await sql(
      `update bookings set status='completed', completed_at=$2, remaining_min=0 where id=$1`,
      [b.id, now]
    );
    if (b.professional_id) {
      await sql(`update professionals set status='available' where id=$1`, [
        b.professional_id,
      ]);
    }
    if (b.chair_id) {
      await sql(`update chairs set status='available' where id=$1`, [b.chair_id]);
    }
    const bill = await sqlOne<{ id: string }>(
      `insert into bills (booking_id, salon_id, total_paise, pay_status) values ($1,$2,$3,'unpaid') returning id`,
      [b.id, b.salon_id, b.total_paise]
    );
    const items = await sql<{ name: string; price_paise: number }>(
      `select name, price_paise from booking_items where booking_id=$1`,
      [b.id]
    );
    for (const it of items) {
      await sql(
        `insert into bill_items (bill_id, name, price_paise) values ($1,$2,$3)`,
        [bill!.id, it.name, it.price_paise]
      );
    }
    return NextResponse.json({ ok: true, bill_id: bill!.id });
  } else if (body.action === "checkin") {
    await sql(`update bookings set status='checked_in', checked_in_at=$2 where id=$1`, [
      b.id,
      now,
    ]);
  } else if (body.action === "noshow") {
    await sql(`update bookings set status='no_show' where id=$1`, [b.id]);
  } else if (body.action === "cancel") {
    const row = await sqlOne<{ status: string }>(
      `update bookings set status='cancelled'
       where id=$1 and status in ('waiting','confirmed','awaiting','checked_in','in_service')
       returning status`,
      [b.id]
    );
    if (!row) return NextResponse.json({ error: "Closed" }, { status: 400 });
    if (b.professional_id) {
      await sql(`update professionals set status='available' where id=$1 and status='in_service'`, [b.professional_id]);
    }
    if (b.chair_id) {
      await sql(`update chairs set status='available' where id=$1 and status='in_service'`, [b.chair_id]);
    }
  } else if (body.action === "remaining") {
    await sql(`update bookings set remaining_min=$2 where id=$1`, [
      b.id,
      body.remaining_min ?? 10,
    ]);
  } else if (body.action === "bill_time" && body.at) {
    if (!["RECEPTION", "OWNER", "STYLIST"].includes(s.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const at = new Date(body.at).toISOString();
    await sql(`update bookings set completed_at=$2, expected_start=$2 where id=$1`, [b.id, at]);
    await sql(`update bills set created_at=$2 where booking_id=$1`, [b.id, at]);
  } else if (body.action === "pay") {
    if (!(await mayBill())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const bill = await sqlOne<{ id: string; total_paise: number }>(
      `select id, total_paise from bills where booking_id=$1 order by created_at desc limit 1`,
      [b.id]
    );
    if (bill) {
      const discount = Math.max(0, Math.round((body.discount || 0) * 100));
      const tip = Math.max(0, Math.round((body.tip || 0) * 100));
      const taxPct = await sqlOne<{ tax_pct: number }>(`select coalesce(tax_pct,0)::int as tax_pct from salons limit 1`);
      const base = Math.max(0, b.total_paise - discount);
      const tax = Math.round((base * (taxPct?.tax_pct || 0)) / 100);
      const total = base + tax + tip;
      await sql(
        `update bills set pay_status='paid', pay_method=$2, discount_paise=$3, tip_paise=$4, tax_paise=$5, total_paise=$6 where id=$1`,
        [bill.id, body.pay_method || "cash", discount, tip, tax, total]
      );
      await sql(`insert into payments (bill_id, amount_paise, method) values ($1,$2,$3)`, [
        bill.id,
        total,
        body.pay_method || "cash",
      ]);
    }
  } else if (body.action === "refund") {
    if (!(await mayBill())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const bill = await sqlOne<{ id: string; total_paise: number }>(
      `select id, total_paise from bills where booking_id=$1 and pay_status='paid' order by created_at desc limit 1`,
      [b.id]
    );
    if (bill) {
      await sql(`update bills set pay_status='refunded' where id=$1`, [bill.id]);
      await sql(`insert into payments (bill_id, amount_paise, method) values ($1,$2,'refund')`, [
        bill.id,
        -bill.total_paise,
      ]);
    }
  } else if (body.action === "reassign") {
    await sql(`update bookings set professional_id=$2 where id=$1`, [
      b.id,
      body.professional_id,
    ]);
  } else if (body.action === "chair") {
    await sql(`update bookings set chair_id=$2 where id=$1`, [b.id, body.chair_id]);
  } else if (body.action === "break") {
    const pid = body.professional_id || s.professional_id;
    await sql(`update professionals set status='break' where id=$1`, [pid]);
    await sql(`update chairs set status='break' where professional_id=$1`, [pid]);
  } else if (body.action === "remind") {
    await sql(`update bookings set reminded_at=$2 where id=$1`, [b.id, now]);
  } else if (body.action === "hold") {
    await sql(`update bookings set hold=true, status='awaiting' where id=$1`, [b.id]);
  } else if (body.action === "end_break") {
    const pid = body.professional_id || s.professional_id;
    await sql(`update professionals set status='available' where id=$1`, [pid]);
    await sql(`update chairs set status='available' where professional_id=$1`, [pid]);
  } else {
    return NextResponse.json({ error: "Unknown" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
