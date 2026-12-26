import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] || character);
}

export async function createEmailVerificationToken(customerId: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = digest(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const sql = getDb();
  await sql`DELETE FROM email_verification_tokens WHERE customer_id = ${customerId}::uuid AND used_at IS NULL`;
  await sql`
    INSERT INTO email_verification_tokens (customer_id, token_hash, expires_at)
    VALUES (${customerId}::uuid, ${tokenHash}, ${expiresAt.toISOString()}::timestamptz)
  `;
  return token;
}

export async function verifyCustomerEmail(token: string) {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return false;
  const sql = getDb();
  const rows = await sql`
    WITH matched AS (
      UPDATE email_verification_tokens
      SET used_at = NOW()
      WHERE token_hash = ${digest(token)}
        AND used_at IS NULL
        AND expires_at > NOW()
      RETURNING customer_id
    )
    UPDATE customers c
    SET email_verified_at = NOW()
    FROM matched
    WHERE c.id = matched.customer_id
    RETURNING c.id
  `;
  return rows.length > 0;
}

export async function sendVerificationEmail(email: string, fullName: string, token: string, language: "en" | "es" = "en") {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return false;

  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://beulahair.vercel.app").replace(/\/$/, "");
  const verifyUrl = baseUrl + "/api/auth/verify-email?token=" + encodeURIComponent(token);
  const safeName = escapeHtml(fullName);
  const isSpanish = language === "es";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      subject: isSpanish ? "Verifica tu dirección de correo de Beulahairs" : "Verify your Beulahairs email address",
      html: "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#34232a'>" +
        "<h1 style='color:#542536'>" + (isSpanish ? "Bienvenida a Beulahairs" : "Welcome to Beulahairs") + "</h1>" +
        "<p>" + (isSpanish ? "Hola " : "Hello ") + safeName + ",</p>" +
        "<p>" + (isSpanish ? "Confirma tu dirección de correo para completar la configuración de tu cuenta de Beulahairs." : "Please confirm your email address to complete your Beulahairs account setup.") + "</p>" +
        "<p><a href='" + verifyUrl + "' style='display:inline-block;background:#542536;color:#fff;padding:14px 22px;text-decoration:none'>" + (isSpanish ? "Verificar dirección de correo" : "Verify email address") + "</a></p>" +
        "<p>" + (isSpanish ? "Este enlace caduca en 24 horas. Si no has creado esta cuenta, puedes ignorar este mensaje." : "This link expires in 24 hours. If you did not create this account, you can ignore this message.") + "</p>" +
        "<p>Beulahairs</p></div>",
      text: (isSpanish ? "Bienvenida a Beulahairs, " : "Welcome to Beulahairs, ") + fullName + ". " + (isSpanish ? "Verifica tu dirección de correo: " : "Verify your email address: ") + verifyUrl + ". " + (isSpanish ? "Este enlace caduca en 24 horas." : "This link expires in 24 hours."),
    }),
  });
  return response.ok;
}
