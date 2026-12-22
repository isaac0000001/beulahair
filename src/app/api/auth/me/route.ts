import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    return NextResponse.json({
      authenticated: true,
      customer: {
        id: customer.id,
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        country: customer.country,
        preferredLanguage: customer.preferred_language,
        emailVerified: Boolean(customer.email_verified_at),
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to check your session." }, { status: 503 });
  }
}
