import { NextRequest, NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import {
  clearSession,
  getSession,
  hashPassword,
  setSession,
  verifyPassword,
} from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSession();
  return NextResponse.json({ user: s });
}

export async function DELETE() {
  await clearSession();
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  await ensureSeed();
  const body = (await req.json()) as {
    action: string;
    phone: string;
    password: string;
    name?: string;
  };
  const phone = (body.phone || "").replace(/\D/g, "");
  if (body.action === "register") {
    if (!body.name || phone.length < 10 || (body.password || "").length < 6) {
      return NextResponse.json({ error: "Invalid" }, { status: 400 });
    }
    const exists = await sqlOne("select id from users where phone=$1", [phone]);
    if (exists) return NextResponse.json({ error: "Exists" }, { status: 409 });
    const salon = await sqlOne<{ id: string }>("select id from salons limit 1");
    const hash = await hashPassword(body.password);
    const u = await sqlOne<{ id: string; role: string; name: string }>(
      `insert into users (salon_id, role, name, phone, password_hash)
       values ($1,'CUSTOMER',$2,$3,$4) returning id, role, name`,
      [salon!.id, body.name, phone, hash]
    );
    await setSession({
      id: u!.id,
      role: u!.role,
      name: u!.name,
      phone,
      salon_id: salon!.id,
    });
    return NextResponse.json({ ok: true });
  }
  const u = await sqlOne<{
    id: string;
    role: string;
    name: string;
    password_hash: string;
    salon_id: string | null;
  }>("select * from users where phone=$1", [phone]);
  if (!u || !(await verifyPassword(body.password, u.password_hash))) {
    return NextResponse.json({ error: "Bad login" }, { status: 401 });
  }
  let professional_id: string | null = null;
  if (u.role === "STYLIST") {
    const p = await sqlOne<{ id: string }>(
      "select id from professionals where user_id=$1",
      [u.id]
    );
    professional_id = p?.id ?? null;
  }
  await setSession({
    id: u.id,
    role: u.role,
    name: u.name,
    phone,
    salon_id: u.salon_id,
    professional_id,
  });
  return NextResponse.json({ ok: true, role: u.role });
}
