import { siteUrl } from "@/lib/site-url";

type OrderEmailItem = {
  product_name: string;
  quantity: number;
  unit_price: string | number;
  line_total: string | number;
};

type OrderNotification = {
  recipients: string[];
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  country: string;
  total: string | number;
  currency: string;
  paymentStatus: string;
  createdAt: string | Date;
  items: OrderEmailItem[];
};

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    };
    return entities[character] || character;
  });
}

export async function sendOrderNotification(order: OrderNotification) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_NOTIFICATION_FROM;
  if (!apiKey || !from || order.recipients.length === 0) {
    console.warn("Beulahairs order email was not sent: email provider or recipient is not configured.");
    return false;
  }

  const money = (value: string | number) =>
    new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(Number(value));
  const itemRows = order.items.map(item =>
    `<tr><td style="padding:10px;border-bottom:1px solid #eee">${escapeHtml(item.product_name)}</td>
      <td style="padding:10px;border-bottom:1px solid #eee;text-align:center">${escapeHtml(item.quantity)}</td>
      <td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${money(item.line_total)}</td></tr>`
  ).join("");
  const date = new Date(order.createdAt).toLocaleString("en-GB", { timeZone: "Europe/Madrid" });
  const adminUrl = `${siteUrl}/admin`;

  const html = `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Arial,sans-serif;color:#24191b">
    <div style="max-width:680px;margin:30px auto;background:#fff;border:1px solid #eadfce">
      <div style="background:#542536;color:#fff;padding:24px 28px">
        <div style="font-family:Georgia,serif;font-size:23px;letter-spacing:4px">BEULAHAIRS</div>
        <p style="margin:12px 0 0;color:#f3dfc0">A new customer order has been received.</p>
      </div>
      <div style="padding:26px 28px">
        <h1 style="font-family:Georgia,serif;color:#542536;font-size:25px">New order ${escapeHtml(order.orderNumber)}</h1>
        <p style="color:#666">Placed: ${escapeHtml(date)} (Madrid time)</p>
        <h2 style="font-size:16px;color:#542536">Customer details</h2>
        <p><strong>Name:</strong> ${escapeHtml(order.customerName)}<br>
        <strong>Email:</strong> ${escapeHtml(order.customerEmail)}<br>
        <strong>Phone:</strong> ${escapeHtml(order.customerPhone)}</p>
        <h2 style="font-size:16px;color:#542536">Delivery address</h2>
        <p>${escapeHtml(order.deliveryAddress)}<br>${escapeHtml(order.country)}</p>
        <h2 style="font-size:16px;color:#542536">Items ordered</h2>
        <table style="width:100%;border-collapse:collapse">
          <thead><tr style="text-align:left;background:#faf7f2"><th style="padding:10px">Product</th><th style="padding:10px;text-align:center">Qty</th><th style="padding:10px;text-align:right">Total</th></tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
        <p style="text-align:right;font-size:20px;font-weight:bold;color:#542536">Order total: ${money(order.total)}</p>
        <p style="padding:14px;background:#fff8e8;border:1px solid #f0dfb8"><strong>Payment status:</strong> ${escapeHtml(order.paymentStatus)}. This order email does not confirm that payment has been received.</p>
        <p style="margin-top:26px"><a href="${adminUrl}" style="display:inline-block;background:#542536;color:#fff;text-decoration:none;padding:13px 20px;border-radius:5px">Open admin dashboard</a></p>
      </div>
    </div>
  </body></html>`;

  const plainText = [
    `New Beulahairs order: ${order.orderNumber}`,
    `Customer: ${order.customerName}`,
    `Email: ${order.customerEmail}`,
    `Phone: ${order.customerPhone}`,
    `Delivery: ${order.deliveryAddress}, ${order.country}`,
    ...order.items.map(item => `${item.product_name} x ${item.quantity}: ${money(item.line_total)}`),
    `Total: ${money(order.total)}`,
    `Payment status: ${order.paymentStatus} (not proof of payment)`,
    `Admin dashboard: ${adminUrl}`,
  ].join("\\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: order.recipients,
        subject: `New Beulahairs order ${order.orderNumber}`,
        html,
        text: plainText,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Beulahairs order email provider returned an error:", response.status, detail.slice(0, 500));
      return false;
    }
    return true;
  } catch (error) {
    console.error("Beulahairs order email could not be sent:", error);
    return false;
  }
}
