export type BoundedJsonResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; status: 400 | 413 };

/**
 * Read and parse a small JSON request without trusting Content-Length.
 * The byte limit is enforced against the actual UTF-8 body, including
 * requests sent with chunked transfer encoding or no length header.
 */
export async function readBoundedJson(
  request: Request,
  maximumBytes: number
): Promise<BoundedJsonResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > maximumBytes) {
    return { ok: false, status: 413 };
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return { ok: false, status: 400 };
  }

  if (Buffer.byteLength(rawBody, "utf8") > maximumBytes) {
    return { ok: false, status: 413 };
  }

  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400 };
    }
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400 };
  }
}
