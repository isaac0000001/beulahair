import { createHash, randomBytes } from "node:crypto";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";
import type { SiteLanguage } from "@/components/site-language-provider";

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

const copy: Record<SiteLanguage, {
  subject: string; title: string; hello: string; intro: string; button: string;
  expiry: string; ignore: string; signoff: string; textIntro: string;
}> = {
  en: { subject:"Verify your Beulahairs email address", title:"Welcome to Beulahairs", hello:"Hello", intro:"Please confirm your email address to complete your Beulahairs account setup.", button:"Verify email address", expiry:"This link expires in 24 hours.", ignore:"If you did not create this account, you can ignore this message.", signoff:"Beulahairs", textIntro:"Verify your email address:" },
  es: { subject:"Verifica tu correo electrónico de Beulahairs", title:"Te damos la bienvenida a Beulahairs", hello:"Hola", intro:"Confirma tu correo electrónico para completar la configuración de tu cuenta Beulahairs.", button:"Verificar correo electrónico", expiry:"Este enlace caduca en 24 horas.", ignore:"Si no has creado esta cuenta, puedes ignorar este mensaje.", signoff:"Beulahairs", textIntro:"Verifica tu correo electrónico:" },
  fr: { subject:"Vérifiez votre adresse e-mail Beulahairs", title:"Bienvenue chez Beulahairs", hello:"Bonjour", intro:"Veuillez confirmer votre adresse e-mail pour terminer la création de votre compte Beulahairs.", button:"Vérifier mon adresse e-mail", expiry:"Ce lien expire dans 24 heures.", ignore:"Si vous n'avez pas créé ce compte, vous pouvez ignorer ce message.", signoff:"Beulahairs", textIntro:"Vérifiez votre adresse e-mail :" },
  de: { subject:"Bestätigen Sie Ihre Beulahairs-E-Mail-Adresse", title:"Willkommen bei Beulahairs", hello:"Hallo", intro:"Bitte bestätigen Sie Ihre E-Mail-Adresse, um die Einrichtung Ihres Beulahairs-Kontos abzuschließen.", button:"E-Mail-Adresse bestätigen", expiry:"Dieser Link ist 24 Stunden gültig.", ignore:"Wenn Sie dieses Konto nicht erstellt haben, können Sie diese Nachricht ignorieren.", signoff:"Beulahairs", textIntro:"Bestätigen Sie Ihre E-Mail-Adresse:" },
  it: { subject:"Verifica il tuo indirizzo email Beulahairs", title:"Benvenuto su Beulahairs", hello:"Ciao", intro:"Conferma il tuo indirizzo email per completare la configurazione del tuo account Beulahairs.", button:"Verifica indirizzo email", expiry:"Questo link scade tra 24 ore.", ignore:"Se non hai creato questo account, puoi ignorare il messaggio.", signoff:"Beulahairs", textIntro:"Verifica il tuo indirizzo email:" },
  pt: { subject:"Verifique o seu endereço de e-mail Beulahairs", title:"Bem-vindo à Beulahairs", hello:"Olá", intro:"Confirme o seu endereço de e-mail para concluir a configuração da sua conta Beulahairs.", button:"Verificar endereço de e-mail", expiry:"Este link expira em 24 horas.", ignore:"Se não criou esta conta, pode ignorar esta mensagem.", signoff:"Beulahairs", textIntro:"Verifique o seu endereço de e-mail:" },
  nl: { subject:"Bevestig je Beulahairs-e-mailadres", title:"Welkom bij Beulahairs", hello:"Hallo", intro:"Bevestig je e-mailadres om je Beulahairs-account te voltooien.", button:"E-mailadres bevestigen", expiry:"Deze link verloopt over 24 uur.", ignore:"Als je dit account niet hebt aangemaakt, kun je dit bericht negeren.", signoff:"Beulahairs", textIntro:"Bevestig je e-mailadres:" },
};

export async function sendVerificationEmail(email: string, fullName: string, token: string, language: SiteLanguage = "en") {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return false;

  const t = copy[language] || copy.en;
  const verifyUrl = siteUrl + "/api/auth/verify-email?token=" + encodeURIComponent(token);
  const safeName = escapeHtml(fullName);
  const html = "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#34232a'>" +
    "<h1 style='color:#405b24'>" + t.title + "</h1>" +
    "<p>" + t.hello + " " + safeName + ",</p>" +
    "<p>" + t.intro + "</p>" +
    "<p><a href='" + verifyUrl + "' style='display:inline-block;background:#405b24;color:#fff;padding:14px 22px;text-decoration:none'>" + t.button + "</a></p>" +
    "<p>" + t.expiry + " " + t.ignore + "</p><p>" + t.signoff + "</p></div>";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [email], subject: t.subject, html,
      text: t.hello + " " + fullName + ". " + t.textIntro + " " + verifyUrl + ". " + t.expiry + " " + t.ignore,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return response.ok;
}
