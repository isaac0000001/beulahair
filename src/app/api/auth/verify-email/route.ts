import { NextRequest, NextResponse } from "next/server";
import { verifyCustomerEmail } from "@/lib/email-verification";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  try {
    const verified = await verifyCustomerEmail(token);
    const destination = new URL("/account", request.url);
    destination.searchParams.set("verification", verified ? "success" : "invalid");
    return NextResponse.redirect(destination);
  } catch {
    const destination = new URL("/account", request.url);
    destination.searchParams.set("verification", "unavailable");
    return NextResponse.redirect(destination);
  }
}
