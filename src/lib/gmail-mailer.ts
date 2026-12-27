import { randomUUID } from "node:crypto";

type GmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
};

let cachedAccessToken: { value: string; expiresAt: number } | null = null;

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}

function encodeHeader(value: string) {
  const safe = value.replace(/[\r\n]/g, " ").trim();
  return "=?UTF-8?B?" + Buffer.from(safe, "utf8").toString("base64") + "?=";
}

function encodeMimeBody(value: string) {
  return Buffer.from(value, "utf8").toString("base64").replace(/.{1,76}/g, "function encodeHeader(value: string) {
  const safe = value.replace(/[\r\n]/g, " ").trim();
  return "=?UTF-8?B?" + Buffer.from(safe, "utf8").toString("base64") + "?=";
}\r\n").trimEnd();
}

async function getGmailAccessToken() {
  const clientId = process.env.GMAIL_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_REFRESH_TOKEN;
  if (!clientId || !clientSecret || !refreshToken) return null;

  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.value;
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });

  if (!response.ok) {
    console.error("Beulahairs Gmail OAuth token refresh failed:", response.status);
    return null;
  }

  const payload = await response.json() as { access_token?: string; expires_in?: number };
  if (!payload.access_token) return null;
  cachedAccessToken = {
    value: payload.access_token,
    expiresAt: Date.now() + Math.max(60, Number(payload.expires_in) || 3600) * 1000,
  };
  return cachedAccessToken.value;
}

/** Sends transactional mail through Gmail. OAuth credentials are server-only. */
export async function sendGmailMessage(message: GmailMessage) {
  const sender = (process.env.GMAIL_USER || "").trim().toLowerCase();
  const recipients = (Array.isArray(message.to) ? message.to : [message.to])
    .map((value) => String(value).trim().toLowerCase())
    .filter(validEmail);

  if (!sender || !validEmail(sender) || recipients.length === 0) {
    console.warn("Beulahairs email was not sent: sender or recipient is not configured.");
    return false;
  }

  let accessToken: string | null = null;
  try {
    accessToken = await getGmailAccessToken();
  } catch (error) {
    console.error("Beulahairs Gmail OAuth request failed:", error);
    return false;
  }
  if (!accessToken) {
    console.warn("Beulahairs email was not sent: Gmail OAuth is not configured or token refresh failed.");
    return false;
  }

  const fromName = (process.env.GMAIL_FROM_NAME || "Beulahairs").replace(/[\r\n<>]/g, "").trim() || "Beulahairs";
  const boundary = "beulahairs_" + randomUUID().replace(/-/g, "");
  const mime = [
    "From: " + encodeHeader(fromName) + " <" + sender + ">",
    "To: " + recipients.join(", "),
    "Subject: " + encodeHeader(message.subject),
    "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    encodeMimeBody(message.text),
    "",
    "--" + boundary,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    encodeMimeBody(message.html),
    "",
    "--" + boundary + "--",
    "",
  ].join("\r\n");

  try {
    const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: Buffer.from(mime, "utf8").toString("base64url") }),
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("Beulahairs Gmail API send failed:", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Beulahairs Gmail API request failed:", error);
    return false;
  }
}
