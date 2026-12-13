import { NextResponse } from "next/server";
import { sql, sqlOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await requireRole(["OWNER", "RECEPTION", "STYLIST"]);
  if (!s) return NextResponse.json({ error: "Auth" }, { status: 401 });
  const today = await sqlOne<{ n: number }>(
    `select coalesce(sum(total_paise),0)::int as n from bills
     where pay_status='paid' and created_at::date = (now() at time zone 'Asia/Kolkata')::date`
  );
  const unpaid = await sqlOne<{ n: number }>(
    `select coalesce(sum(total_paise),0)::int as n from bills where pay_status='unpaid'`
  );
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
    today: today?.n ?? 0,
    unpaid: unpaid?.n ?? 0,
    month,
    history,
    month_by_pro: monthByPro,
    month_by_service: monthByService,
  });
}
