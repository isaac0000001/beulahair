import { NextResponse } from "next/server";
import {
  getCurrentAdmin,
  listCurrentAdminSessions,
  revokeOtherCurrentAdminSessions,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Administrator authentication is required." }, { status: 401 });
    const sessions = await listCurrentAdminSessions(admin.id);
    return NextResponse.json({ sessions });
  } catch {
    return NextResponse.json({ error: "Could not load administrator sessions." }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Administrator authentication is required." }, { status: 401 });
    const revokedCount = await revokeOtherCurrentAdminSessions(admin.id);
    return NextResponse.json({ ok: true, revokedCount });
  } catch {
    return NextResponse.json({ error: "Could not revoke other administrator sessions." }, { status: 500 });
  }
}
