import { sql, sqlOne } from "./db";
import { hashPassword } from "./auth";

export async function ensureSchema() {
  await sql(`alter table salons add column if not exists booking_paused boolean default false`);
  await sql(`alter table salons add column if not exists tax_pct int default 0`);
  await sql(`alter table salons add column if not exists remind_min int default 5`);
  await sql(`alter table users add column if not exists can_bill boolean`);
  await sql(`update users set can_bill = true where role in ('OWNER','RECEPTION') and can_bill is null`);
  await sql(`update users set can_bill = false where role = 'STYLIST' and can_bill is null`);
  await sql(`alter table bills add column if not exists tip_paise int default 0`);
  await sql(`alter table bills add column if not exists discount_paise int default 0`);
  await sql(`alter table bills add column if not exists tax_paise int default 0`);
  await sql(`
    create table if not exists reminders (
      id uuid primary key default gen_random_uuid(),
      booking_id uuid,
      message text,
      created_at timestamptz default now()
    )`);
  await sql(`alter table bookings add column if not exists reminded_at timestamptz`);
  await sql(`alter table bookings add column if not exists notes text`);
  await sql(`alter table bookings add column if not exists hold boolean default false`);
  await sql(`
    create table if not exists holidays (
      id uuid primary key default gen_random_uuid(),
      salon_id uuid,
      day date not null,
      reason text
    )`);
}

export async function ensureSeed() {
  await ensureSchema();
  const exists = await sqlOne("select id from salons limit 1");
  if (exists) {
    const sid = (exists as { id: string }).id;
    let kids = await sqlOne<{ id: string }>("select id from sections where slug='kids' and salon_id=$1", [sid]);
    let prem = await sqlOne<{ id: string }>("select id from sections where slug='premium' and salon_id=$1", [sid]);
    if (!kids) {
      kids = await sqlOne(
        `insert into sections (salon_id, name, slug, sort) values ($1,'Kids','kids',4) returning id`,
        [sid]
      );
      await sql(
        `insert into services (salon_id, section_id, name, price_paise, duration_min, chair_type) values ($1,$2,'Kids cut',25000,25,'cut')`,
        [sid, kids!.id]
      );
    }
    if (!prem) {
      prem = await sqlOne(
        `insert into sections (salon_id, name, slug, sort) values ($1,'Premium','premium',5) returning id`,
        [sid]
      );
      await sql(
        `insert into services (salon_id, section_id, name, price_paise, duration_min, chair_type) values ($1,$2,'Keratin',250000,90,'style')`,
        [sid, prem!.id]
      );
    }
    return;
  }

  const salon = await sqlOne<{ id: string }>(
    `insert into salons (name, open_time, close_time, status)
     values ('Lumen Salon', '09:00', '21:00', 'open') returning id`
  );
  const sid = salon!.id;

  const ownerH = await hashPassword("owner123");
  const staffH = await hashPassword("staff123");
  const custH = await hashPassword("cust123");

  const owner = await sqlOne<{ id: string }>(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'OWNER','Asha Owner','9000000001',$2) returning id`,
    [sid, ownerH]
  );
  const rec = await sqlOne<{ id: string }>(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'RECEPTION','Ria Desk','9000000002',$2) returning id`,
    [sid, staffH]
  );
  const u1 = await sqlOne<{ id: string }>(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'STYLIST','Vikram Cut','9000000003',$2) returning id`,
    [sid, staffH]
  );
  const u2 = await sqlOne<{ id: string }>(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'STYLIST','Neha Style','9000000005',$2) returning id`,
    [sid, staffH]
  );
  const u3 = await sqlOne<{ id: string }>(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'STYLIST','Arun Beard','9000000006',$2) returning id`,
    [sid, staffH]
  );
  await sql(
    `insert into users (salon_id, role, name, phone, password_hash)
     values ($1,'CUSTOMER','Demo Guest','9000000004',$2)`,
    [sid, custH]
  );

  const men = await sqlOne<{ id: string }>(
    `insert into sections (salon_id, name, slug, sort) values ($1,'Men','men',1) returning id`,
    [sid]
  );
  const women = await sqlOne<{ id: string }>(
    `insert into sections (salon_id, name, slug, sort) values ($1,'Women','women',2) returning id`,
    [sid]
  );
  const uni = await sqlOne<{ id: string }>(
    `insert into sections (salon_id, name, slug, sort) values ($1,'Unisex','unisex',3) returning id`,
    [sid]
  );

  const svc = async (
    section: string,
    name: string,
    price: number,
    dur: number,
    type: string
  ) => {
    const r = await sqlOne<{ id: string }>(
      `insert into services (salon_id, section_id, name, price_paise, duration_min, chair_type)
       values ($1,$2,$3,$4,$5,$6) returning id`,
      [sid, section, name, price * 100, dur, type]
    );
    return r!.id;
  };

  const cut = await svc(men!.id, "Hair cut", 350, 35, "cut");
  const beard = await svc(men!.id, "Beard trim", 200, 20, "cut");
  const combo = await svc(men!.id, "Cut + beard", 500, 55, "cut");
  const wash = await svc(uni!.id, "Hair wash", 250, 20, "wash");
  const facial = await svc(women!.id, "Facial", 800, 45, "facial");
  const blow = await svc(women!.id, "Blow dry", 600, 40, "style");

  const p1 = await sqlOne<{ id: string }>(
    `insert into professionals (user_id, salon_id, specializations, experience, status)
     values ($1,$2,'Cut, beard','8y','available') returning id`,
    [u1!.id, sid]
  );
  const p2 = await sqlOne<{ id: string }>(
    `insert into professionals (user_id, salon_id, specializations, experience, status)
     values ($1,$2,'Color, style, facial','6y','available') returning id`,
    [u2!.id, sid]
  );
  const p3 = await sqlOne<{ id: string }>(
    `insert into professionals (user_id, salon_id, specializations, experience, status)
     values ($1,$2,'Cut, wash','4y','available') returning id`,
    [u3!.id, sid]
  );

  for (const [pid, sids] of [
    [p1!.id, [cut, beard, combo, wash]],
    [p2!.id, [facial, blow, wash]],
    [p3!.id, [cut, combo, wash]],
  ] as [string, string[]][]) {
    for (const s of sids) {
      await sql(
        `insert into professional_services (professional_id, service_id) values ($1,$2)`,
        [pid, s]
      );
    }
  }

  await sql(
    `insert into professional_sections (professional_id, section_id) values ($1,$2),($1,$3),($4,$5),($6,$2),($6,$3)`,
    [p1!.id, men!.id, uni!.id, p2!.id, women!.id, p3!.id]
  );

  await sql(
    `insert into chairs (salon_id, section_id, name, chair_type, pos_x, pos_z, professional_id, status) values
     ($1,$2,'Chair 1','cut',-2,0,$3,'available'),
     ($1,$2,'Chair 2','cut',0,0,$4,'available'),
     ($1,$5,'Chair 3','style',2,0,$6,'available'),
     ($1,$7,'Wash 1','wash',0,2,null,'available')`,
    [sid, men!.id, p1!.id, p3!.id, women!.id, p2!.id, uni!.id]
  );

  void owner;
  void rec;
}
