import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Keep collection disabled until a verified double-opt-in, consent record,
// confirmation email, and one-click unsubscribe workflow are implemented.
export async function POST() {
  return NextResponse.json(
    { error: "Newsletter sign-up is temporarily unavailable while email confirmation and unsubscribe controls are being completed." },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}
