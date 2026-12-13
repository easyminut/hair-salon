import { NextRequest, NextResponse } from "next/server";
import { sqlOne } from "@/lib/db";
import {
  cookieOpts,
  getSession,
  hashPassword,
  homeForRole,
  sessionToken,
  verifyPassword,
  type Session,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

function secureFrom(req: NextRequest) {
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol;
  return proto.includes("https");
}

function withSession(body: object, token: string, secure: boolean, status = 200) {
  const res = NextResponse.json(body, { status });
  res.cookies.set("salon_session", token, cookieOpts(secure));
  return res;
}

export async function GET() {
  const s = await getSession();
  return NextResponse.json({ user: s });
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("salon_session", "", { ...cookieOpts(secureFrom(req)), maxAge: 0 });
  return res;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    action: string;
    phone: string;
    password: string;
    name?: string;
  };
  const phone = (body.phone || "").replace(/\D/g, "");
  const secure = secureFrom(req);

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
    const session: Session = {
      id: u!.id,
      role: "CUSTOMER",
      name: u!.name,
      phone,
      salon_id: salon!.id,
    };
    return withSession(
      { ok: true, role: "CUSTOMER", redirect: "/me" },
      await sessionToken(session),
      secure
    );
  }

  const u = await sqlOne<{
    id: string;
    role: string;
    name: string;
    password_hash: string;
    salon_id: string | null;
  }>("select id, role, name, password_hash, salon_id from users where phone=$1", [phone]);
  if (!u || !(await verifyPassword(body.password, u.password_hash))) {
    return NextResponse.json({ error: "Bad login" }, { status: 401 });
  }
  const role = String(u.role).trim().toUpperCase();
  let professional_id: string | null = null;
  if (role === "STYLIST") {
    const p = await sqlOne<{ id: string }>(
      "select id from professionals where user_id=$1",
      [u.id]
    );
    professional_id = p?.id ?? null;
  }
  const session: Session = {
    id: u.id,
    role,
    name: u.name,
    phone,
    salon_id: u.salon_id,
    professional_id,
  };
  const redirect = homeForRole(role);
  return withSession(
    { ok: true, role, redirect },
    await sessionToken(session),
    secure
  );
}
