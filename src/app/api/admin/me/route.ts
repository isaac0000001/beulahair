import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ authenticated: false }, { status: 200 });
    return NextResponse.json({ authenticated: true, admin });
  } catch {
    return NextResponse.json({ error: "Unable to check administrator session." }, { status: 500 });
  }
}
