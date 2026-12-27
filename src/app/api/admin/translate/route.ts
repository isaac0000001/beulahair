import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/admin-auth";
import { getAuthorizedAdmin } from "@/lib/admin-route-authorization.mjs";
import { isRateLimited } from "@/lib/rate-limit";
import { readBoundedJson } from "@/lib/request-body";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function translate(value: string): Promise<string> {
  if (!value.trim()) return "";
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", value.slice(0, 4500));
  url.searchParams.set("langpair", "en|es");
  const response = await fetch(url, { headers: { "Accept": "application/json" }, cache: "no-store" });
  if (!response.ok) throw new Error("Translation service is temporarily unavailable.");
  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (typeof translated !== "string" || !translated.trim()) throw new Error("No Spanish translation was returned.");
  return translated;
}

export async function POST(request: NextRequest) {
  const admin = await getAuthorizedAdmin({ getCurrentAdmin });
  if (!admin) return NextResponse.json({ error: "Administrator sign-in required." }, { status: 401 });

  if (await isRateLimited(`admin-translate:${admin.id}`, 30, 60 * 60)) {
    return NextResponse.json({ error: "Translation limit reached. Please try again later." }, { status: 429 });
  }

  try {
    const parsed = await readBoundedJson(request, 16_384);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Translation request is invalid or too large." }, { status: parsed.status });
    }
    const body = parsed.body;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    if ((!name && !description) || name.length > 180 || description.length > 4500) {
      return NextResponse.json({ error: "Enter an English product name or description (maximum 4,500 characters)." }, { status: 400 });
    }
    const [translatedName, translatedDescription] = await Promise.all([translate(name), translate(description)]);
    return NextResponse.json({ name: translatedName, description: translatedDescription });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Translation failed." }, { status: 502 });
  }
}
