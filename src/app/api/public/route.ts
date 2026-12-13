import { NextResponse } from "next/server";
import { ensureSeed } from "@/lib/seed";
import { publicSnapshot } from "@/lib/schedule";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeed();
    const data = await publicSnapshot();
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "fail" },
      { status: 500 }
    );
  }
}
