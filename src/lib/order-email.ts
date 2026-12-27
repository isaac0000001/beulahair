import { sendGmailMessage } from "@/lib/gmail-mailer";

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
  const money = (value: string | number) =>
    new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(Number(value));
  const itemRows = order.items.map(item =>
    "<tr><td style='padding:10px;border-bottom:1px solid #e6eddc'>" + escapeHtml(item.product_name) + "</td>" +
    "<td style='padding:10px;border-bottom:1px solid #e6eddc;text-align:center'>" + escapeHtml(item.quantity) + "</td>" +
    "<td style='padding:10px;border-bottom:1px solid #e6eddc;text-align:right'>" + money(item.line_total) + "</td></tr>"
  ).join("");
  const date = new Date(order.createdAt).toLocaleString("en-GB", { timeZone: "Europe/Madrid" });
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://beulahair.vercel.app").replace(/\/$/, "");
  const adminHtml = "<div style='max-width:680px;margin:30px auto;background:#fff;border:1px solid #e4ecd9;font-family:Arial,sans-serif;color:#34442b'>" +
    "<div style='background:#e5f2d5;padding:24px 28px'><div style='font-family:Georgia,serif;font-size:23px;letter-spacing:4px;color:#344f29'>BEULAHAIRS</div><p>A new customer order has been received.</p></div>" +
    "<div style='padding:26px 28px'><h1 style='font-family:Georgia,serif;color:#344f29'>New order " + escapeHtml(order.orderNumber) + "</h1>" +
    "<p>Placed: " + escapeHtml(date) + " (Madrid time)</p><h2>Customer details</h2>" +
    "<p><strong>Name:</strong> " + escapeHtml(order.customerName) + "<br><strong>Email:</strong> " + escapeHtml(order.customerEmail) + "<br><strong>Phone:</strong> " + escapeHtml(order.customerPhone) + "</p>" +
    "<h2>Delivery address</h2><p>" + escapeHtml(order.deliveryAddress) + "<br>" + escapeHtml(order.country) + "</p>" +
    "<h2>Items ordered</h2><table style='width:100%;border-collapse:collapse'><tbody>" + itemRows + "</tbody></table>" +
    "<p style='text-align:right;font-size:20px;font-weight:bold'>Order total: " + money(order.total) + "</p>" +
    "<p style='padding:14px;background:#f4f9eb;border:1px solid #dceacb'><strong>Payment status:</strong> " + escapeHtml(order.paymentStatus) + ". This notification is not proof of payment.</p>" +
    "<p><a href='" + siteUrl + "/admin' style='display:inline-block;background:#a8d96a;color:#304a25;padding:13px 20px;text-decoration:none'>Open admin dashboard</a></p></div></div>";
  const adminText = [
    "New Beulahairs order: " + order.orderNumber,
    "Customer: " + order.customerName,
    "Email: " + order.customerEmail,
    "Phone: " + order.customerPhone,
    "Delivery: " + order.deliveryAddress + ", " + order.country,
    ...order.items.map(item => item.product_name + " x " + item.quantity + ": " + money(item.line_total)),
    "Total: " + money(order.total),
    "Payment status: " + order.paymentStatus + " (not proof of payment)",
    "Admin dashboard: " + siteUrl + "/admin",
  ].join("\n");

  const customerHtml = "<div style='max-width:620px;margin:30px auto;background:#fff;border:1px solid #e4ecd9;font-family:Arial,sans-serif;color:#34442b'>" +
    "<div style='background:#e5f2d5;padding:24px;text-align:center'><div style='font-family:Georgia,serif;font-size:24px;letter-spacing:4px;color:#344f29'>BEULAHAIRS</div></div>" +
    "<div style='padding:28px'><h1 style='font-family:Georgia,serif;color:#344f29'>Thank you, " + escapeHtml(order.customerName) + ".</h1>" +
    "<p>We have received your order request <strong>" + escapeHtml(order.orderNumber) + "</strong>.</p>" +
    "<p>Order total: <strong>" + money(order.total) + "</strong></p>" +
    "<p>Current payment status: <strong>" + escapeHtml(order.paymentStatus) + "</strong>. This message confirms order creation only; it does not confirm that payment has been received.</p>" +
    "<p>We will send another update when your payment status has been verified.</p><p>Thank you for choosing Beulahairs.</p></div></div>";
  const customerText = "Thank you, " + order.customerName + ". We have received order " + order.orderNumber +
    ". Total: " + money(order.total) + ". Current payment status: " + order.paymentStatus +
    ". This confirms order creation only, not payment. We will send another update when payment has been verified.";

  const [adminSent, customerSent] = await Promise.all([
    order.recipients.length
      ? sendGmailMessage({ to: order.recipients, subject: "New Beulahairs order " + order.orderNumber, html: adminHtml, text: adminText })
      : Promise.resolve(false),
    sendGmailMessage({
      to: order.customerEmail,
      subject: "We received your Beulahairs order " + order.orderNumber,
      html: customerHtml,
      text: customerText,
    }),
  ]);

  return { adminSent, customerSent };
}
