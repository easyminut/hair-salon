import { sql, sqlOne } from "./db";

export type FloorChair = {
  id: string;
  name: string;
  chair_type: string;
  pos_x: number;
  pos_z: number;
  status: string;
  section_id: string | null;
  professional_id: string | null;
  pro_name: string | null;
  pro_status: string | null;
  wait_min: number;
  ahead: number;
  next_time: string | null;
};

function todayRange() {
  const tz = "Asia/Kolkata";
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const start = new Date(`${parts}T00:00:00+05:30`);
  const end = new Date(`${parts}T23:59:59+05:30`);
  return { start, end, now, date: parts };
}

function addMin(d: Date, m: number) {
  return new Date(d.getTime() + m * 60000);
}

export async function salonState() {
  const salon = await sqlOne<{
    id: string;
    name: string;
    open_time: string;
    close_time: string;
    status: string;
    status_reason: string | null;
    booking_paused: boolean;
    cleanup_min: number;
  }>("select * from salons limit 1");
  if (!salon) return null;
  const { now } = todayRange();
  const hm = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  const clockOpen =
    salon.status === "open" &&
    !salon.booking_paused &&
    hm >= salon.open_time &&
    hm < salon.close_time;
  return { salon, now, hm, clockOpen };
}

export async function waitForPro(
  professionalId: string,
  extraMin: number
): Promise<{ wait: number; ahead: number; start: Date }> {
  const { now } = todayRange();
  const rows = await sql<{
    status: string;
    duration_min: number;
    remaining_min: number | null;
    expected_end: string | null;
    expected_start: string | null;
    started_at: string | null;
  }>(
    `select status, duration_min, remaining_min, expected_end, expected_start, started_at
     from bookings
     where professional_id = $1
       and status in ('waiting','checked_in','in_service','confirmed','awaiting')
     order by created_at`,
    [professionalId]
  );
  let cursor = now;
  let ahead = 0;
  for (const b of rows) {
    let dur = b.duration_min;
    if (b.status === "in_service") {
      dur = b.remaining_min ?? Math.max(5, b.duration_min);
    }
    if (b.expected_start && new Date(b.expected_start) > cursor) {
      cursor = new Date(b.expected_start);
    }
    cursor = addMin(cursor, dur + 5);
    ahead += 1;
  }
  const start = extraMin ? addMin(cursor, 0) : cursor;
  const wait = Math.max(0, Math.round((start.getTime() - now.getTime()) / 60000));
  return { wait, ahead, start };
}

export async function earliestForServices(serviceIds: string[]) {
  const pros = await sql<{ id: string; user_id: string }>(
    `select p.id, p.user_id
     from professionals p
     where p.status in ('available','in_service','reserved')
       and p.status <> 'break'
       and (
         select count(*) from professional_services ps
         where ps.professional_id = p.id and ps.service_id = any($1::uuid[])
       ) = $2`,
    [serviceIds, serviceIds.length]
  );
  let best: { id: string; wait: number; ahead: number; start: Date } | null =
    null;
  const durRow = await sqlOne<{ s: number }>(
    `select coalesce(sum(duration_min),0)::int as s from services where id = any($1::uuid[])`,
    [serviceIds]
  );
  const extra = durRow?.s ?? 30;
  for (const p of pros) {
    const w = await waitForPro(p.id, extra);
    if (!best || w.wait < best.wait) {
      best = { id: p.id, ...w };
    }
  }
  return { best, duration: extra, qualified: pros.length };
}

export async function slotsFor(durationMin: number) {
  const st = await salonState();
  if (!st) return [];
  const hol = await sqlOne(
    `select id from holidays where day = (now() at time zone 'Asia/Kolkata')::date limit 1`
  );
  if (hol) return [];
  const out: string[] = [];
  const [oh, om] = st.salon.open_time.split(":").map(Number);
  const [ch, cm] = st.salon.close_time.split(":").map(Number);
  const { date } = todayRange();
  let t = new Date(`${date}T${String(oh).padStart(2, "0")}:${String(om).padStart(2, "0")}:00+05:30`);
  const close = new Date(`${date}T${String(ch).padStart(2, "0")}:${String(cm).padStart(2, "0")}:00+05:30`);
  const now = st.now;
  while (t.getTime() + durationMin * 60000 <= close.getTime()) {
    if (t > now) out.push(t.toISOString());
    t = addMin(t, 30);
  }
  return out.slice(0, 24);
}

export async function nextToken(salonId: string) {
  const r = await sqlOne<{ m: number }>(
    `select coalesce(max(token),0)::int as m from bookings
     where salon_id = $1 and created_at::date = (now() at time zone 'Asia/Kolkata')::date`,
    [salonId]
  );
  return (r?.m ?? 0) + 1;
}

export async function publicSnapshot() {
  const st = await salonState();
  if (!st) return null;
  const { salon, clockOpen } = st;
  const waiting = await sqlOne<{ n: number }>(
    `select count(*)::int as n from bookings
     where salon_id=$1 and status in ('waiting','checked_in','confirmed','awaiting')`,
    [salon.id]
  );
  const inSvc = await sqlOne<{ n: number }>(
    `select count(*)::int as n from bookings where salon_id=$1 and status='in_service'`,
    [salon.id]
  );
  const freePros = await sqlOne<{ n: number }>(
    `select count(*)::int as n from professionals where salon_id=$1 and status='available'`,
    [salon.id]
  );
  const chairs = await sql<FloorChair>(
    `select c.id, c.name, c.chair_type, c.pos_x::float as pos_x, c.pos_z::float as pos_z,
            c.status, c.section_id, c.professional_id,
            u.name as pro_name, p.status as pro_status
     from chairs c
     left join professionals p on p.id = c.professional_id
     left join users u on u.id = p.user_id
     where c.salon_id = $1`,
    [salon.id]
  );
  const withWait: FloorChair[] = [];
  for (const c of chairs) {
    let wait_min = 0;
    let ahead = 0;
    let next_time = null as string | null;
    if (c.professional_id) {
      const w = await waitForPro(c.professional_id, 0);
      wait_min = w.wait;
      ahead = w.ahead;
      next_time = w.start.toISOString();
    }
    withWait.push({ ...c, wait_min, ahead, next_time });
  }
  const minWait = withWait
    .filter((c) => c.professional_id)
    .reduce((m, c) => Math.min(m, c.wait_min), 999);
  const sections = await sql(
    `select id, name, slug, is_open from sections where salon_id=$1 order by sort`,
    [salon.id]
  );
  const services = await sql(
    `select s.*, sec.name as section_name, sec.slug as section_slug
     from services s left join sections sec on sec.id = s.section_id
     where s.salon_id=$1 and s.active=true order by s.name`,
    [salon.id]
  );
  const pros = await sql(
    `select p.id, u.name, p.specializations, p.experience, p.status, p.shift_start, p.shift_end
     from professionals p join users u on u.id = p.user_id where p.salon_id=$1`,
    [salon.id]
  );
  return {
    salon: {
      id: salon.id,
      name: salon.name,
      open_time: salon.open_time,
      close_time: salon.close_time,
      status: salon.status,
      status_reason: salon.status_reason,
      booking_paused: salon.booking_paused,
      open: clockOpen,
    },
    waiting: waiting?.n ?? 0,
    in_service: inSvc?.n ?? 0,
    free_pros: freePros?.n ?? 0,
    min_wait: minWait === 999 ? 0 : minWait,
    chairs: withWait,
    sections,
    services,
    professionals: pros,
  };
}

export async function staffBoard() {
  const snap = await publicSnapshot();
  if (!snap) return null;
  const list = await sql(
    `select b.*, u.name as customer_name, u.phone as customer_phone,
            pr.name as pro_name, c.name as chair_name,
            bl.pay_status, bl.pay_method, bl.total_paise as bill_paise,
            (select string_agg(distinct bi.name, ', ') from booking_items bi where bi.booking_id = b.id) as services
     from bookings b
     left join users u on u.id = b.customer_id
     left join professionals p on p.id = b.professional_id
     left join users pr on pr.id = p.user_id
     left join chairs c on c.id = b.chair_id
     left join lateral (
       select pay_status, pay_method, total_paise from bills
       where booking_id = b.id order by created_at desc limit 1
     ) bl on true
     where b.salon_id = $1
       and b.created_at::date = (now() at time zone 'Asia/Kolkata')::date
     order by b.token nulls last, b.created_at`,
    [snap.salon.id]
  );
  const waiting = (list as { status: string; mode: string }[]).filter((b) =>
    ["waiting", "checked_in", "awaiting"].includes(b.status) ||
    (b.status === "confirmed" && b.mode === "now")
  );
  const upcoming = (list as { status: string; mode: string }[]).filter(
    (b) => b.mode === "later" && ["confirmed", "awaiting"].includes(b.status)
  );
  const next = waiting[0] ?? null;
  return { ...snap, bookings: list, waiting_list: waiting, upcoming, next };
}
