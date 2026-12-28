type TransactionalEmail = {
  to: string[];
  subject: string;
  html: string;
  text: string;
};

/**
 * Sends transactional mail through Brevo's EU-friendly SMTP API.
 * Credentials are read only on the server and must never be exposed to clients.
 */
export async function sendTransactionalEmail(message: TransactionalEmail): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_FROM_EMAIL;
  const senderName = process.env.BREVO_FROM_NAME || "Beulahairs";

  if (!apiKey || !senderEmail || message.to.length === 0) {
    console.warn("Beulahairs email was not sent: BREVO_API_KEY, BREVO_FROM_EMAIL, or recipients are missing.");
    return false;
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "accept": "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: message.to.map(email => ({ email })),
        subject: message.subject,
        htmlContent: message.html,
        textContent: message.text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Brevo transactional email failed:", response.status, detail.slice(0, 500));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Brevo transactional email request failed:", error);
    return false;
  }
}
