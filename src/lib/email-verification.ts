import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { sendGmailMessage } from "@/lib/gmail-mailer";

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
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://beulahair.vercel.app").replace(/\/$/, "");
  const verifyUrl = baseUrl + "/api/auth/verify-email?token=" + encodeURIComponent(token);
  const safeName = escapeHtml(fullName);
  const isSpanish = language === "es";
  const subject = isSpanish ? "Verifica tu dirección de correo de Beulahairs" : "Verify your Beulahairs email address";
  const html = "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#34442b;background:#f8fbf2;padding:30px'>" +
    "<div style='background:#dff0c7;padding:22px;text-align:center'><h1 style='font-family:Georgia,serif;color:#344f29;letter-spacing:3px'>BEULAHAIRS</h1></div>" +
    "<h2 style='color:#344f29'>" + (isSpanish ? "Bienvenida a Beulahairs" : "Welcome to Beulahairs") + "</h2>" +
    "<p>" + (isSpanish ? "Hola " : "Hello ") + safeName + ",</p>" +
    "<p>" + (isSpanish ? "Confirma tu dirección de correo para completar la configuración de tu cuenta de Beulahairs." : "Please confirm your email address to complete your Beulahairs account setup.") + "</p>" +
    "<p><a href='" + verifyUrl + "' style='display:inline-block;background:#a8d96a;color:#304a25;padding:14px 22px;text-decoration:none'>" + (isSpanish ? "Verificar dirección de correo" : "Verify email address") + "</a></p>" +
    "<p>" + (isSpanish ? "Este enlace caduca en 24 horas. Si no has creado esta cuenta, puedes ignorar este mensaje." : "This link expires in 24 hours. If you did not create this account, you can ignore this message.") + "</p>" +
    "<p>Beulahairs</p></div>";
  const text = (isSpanish ? "Bienvenida a Beulahairs, " : "Welcome to Beulahairs, ") + fullName + ". " +
    (isSpanish ? "Verifica tu dirección de correo: " : "Verify your email address: ") + verifyUrl + ". " +
    (isSpanish ? "Este enlace caduca en 24 horas." : "This link expires in 24 hours.");

  return sendGmailMessage({ to: email, subject, html, text });
}
