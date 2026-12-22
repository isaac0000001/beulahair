import { NextResponse } from "next/server";
import { destroyCustomerSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    await destroyCustomerSession();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to sign out. Please try again." }, { status: 500 });
  }
}
