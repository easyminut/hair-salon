import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {
  earliestForServices,
  nextToken,
  salonState,
  waitForPro,
} from "@/lib/schedule";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Login" }, { status: 401 });
  const body = (await req.json()) as {
    mode: "now" | "later";
    service_ids: string[];
    professional_id?: string | "any" | "fastest";
    start?: string;
  };
  const st = await salonState();
  if (!st) return NextResponse.json({ error: "No salon" }, { status: 400 });
  if (st.salon.booking_paused || st.salon.status === "emergency") {
    return NextResponse.json({ error: "Closed" }, { status: 409 });
  }
  if (body.mode === "now" && !st.clockOpen) {
    return NextResponse.json({ error: "Closed" }, { status: 409 });
  }
  const services = await sql<{
    id: string;
    name: string;
    price_paise: number;
    duration_min: number;
    section_id: string | null;
  }>(`select * from services where id = any($1::uuid[])`, [body.service_ids]);
  if (!services.length) {
    return NextResponse.json({ error: "Services" }, { status: 400 });
  }
  const duration = services.reduce((s, x) => s + x.duration_min, 0);
  const total = services.reduce((s, x) => s + x.price_paise, 0);
  let proId = body.professional_id;
  let wait = 0;
  let start = new Date();
  if (!proId || proId === "any" || proId === "fastest") {
    const e = await earliestForServices(body.service_ids);
    if (!e.best) return NextResponse.json({ error: "No staff" }, { status: 409 });
    proId = e.best.id;
    wait = e.best.wait;
    start = e.best.start;
  } else {
    const w = await waitForPro(proId, duration);
    wait = w.wait;
    start = w.start;
  }
  if (body.mode === "later" && body.start) {
    start = new Date(body.start);
    wait = Math.max(0, Math.round((start.getTime() - Date.now()) / 60000));
  }
  const end = new Date(start.getTime() + (duration + st.salon.cleanup_min) * 60000);
  const closeParts = st.salon.close_time.split(":");
  const close = new Date(start);
  close.setHours(Number(closeParts[0]), Number(closeParts[1]), 0, 0);
  if (end > close && body.mode === "now") {
    return NextResponse.json({ error: "Closes before finish" }, { status: 409 });
  }
  const token = await nextToken(st.salon.id);
  const ref = `LS${Date.now().toString(36).toUpperCase()}`;
  const chair = await sqlOne<{ id: string }>(
    `select id from chairs where professional_id=$1 limit 1`,
    [proId]
  );
  const booking = await sqlOne<{ id: string; token: number; reference: string }>(
    `insert into bookings (
       salon_id, customer_id, section_id, professional_id, chair_id, mode, status,
       token, reference, total_paise, duration_min, expected_start, expected_end, remaining_min
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     returning id, token, reference`,
    [
      st.salon.id,
      session.id,
      services[0].section_id,
      proId,
      chair?.id ?? null,
      body.mode,
      body.mode === "now" ? "waiting" : "confirmed",
      token,
      ref,
      total,
      duration,
      start.toISOString(),
      end.toISOString(),
      duration,
    ]
  );
  for (const s of services) {
    await sql(
      `insert into booking_items (booking_id, service_id, name, price_paise, duration_min)
       values ($1,$2,$3,$4,$5)`,
      [booking!.id, s.id, s.name, s.price_paise, s.duration_min]
    );
  }
  return NextResponse.json({
    id: booking!.id,
    token: booking!.token,
    reference: booking!.reference,
    wait,
    start: start.toISOString(),
    end: end.toISOString(),
    total,
    duration,
  });
}
