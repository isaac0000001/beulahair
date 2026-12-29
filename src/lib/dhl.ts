import { Buffer } from "node:buffer";

export type DhlPackage = { weightKg: number; lengthCm: number; widthCm: number; heightCm: number };
export type DhlQuoteInput = {
  destinationCountryCode: string;
  destinationPostalCode: string;
  destinationCity: string;
  packages: DhlPackage[];
};
export type DhlQuote = {
  provider: "DHL Express";
  service: string;
  amount: number;
  currency: "EUR";
  deliveryDate?: string;
  quoteId: string;
  validUntil: string;
};

const EU_COUNTRIES = new Set(["AT","BE","BG","CY","CZ","DE","DK","EE","ES","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK"]);

export async function getDhlQuote(input: DhlQuoteInput): Promise<DhlQuote> {
  const apiKey = process.env.DHL_API_KEY;
  const apiSecret = process.env.DHL_API_SECRET;
  const accountNumber = process.env.DHL_ACCOUNT_NUMBER;
  const environment = process.env.DHL_ENVIRONMENT || "test";
  if (!apiKey || !apiSecret || !accountNumber) {
    throw new Error("DHL rate quotation is not connected yet. Shipping will be confirmed by our team on WhatsApp.");
  }
  if (!/^[A-Z]{2}$/.test(input.destinationCountryCode) || !input.destinationPostalCode.trim() ||
      !input.destinationCity.trim() || !Array.isArray(input.packages) || input.packages.length < 1 || input.packages.length > 30 ||
      input.packages.some((pkg) => !Number.isFinite(pkg.weightKg) || pkg.weightKg <= 0 || pkg.weightKg > 30 ||
        !Number.isInteger(pkg.lengthCm) || pkg.lengthCm < 1 || pkg.lengthCm > 120 ||
        !Number.isInteger(pkg.widthCm) || pkg.widthCm < 1 || pkg.widthCm > 120 ||
        !Number.isInteger(pkg.heightCm) || pkg.heightCm < 1 || pkg.heightCm > 120)) {
    throw new Error("A valid destination and measured package weight and dimensions are required for DHL quotation.");
  }
  const baseUrl = process.env.DHL_API_BASE_URL ||
    (environment === "production" ? "https://express.api.dhl.com/mydhlapi" : "https://express.api.dhl.com/mydhlapi/test");
  const endpoint = new URL(`${baseUrl.replace(/\/$/, "")}/rates`);
  const planned = new Date(Date.now() + 24 * 60 * 60 * 1000);
  planned.setUTCHours(10, 0, 0, 0);
  const payload = {
    accounts: [{ typeCode: "shipper", number: accountNumber }],
    customerDetails: {
      shipperDetails: { postalCode: "08042", cityName: "Barcelona", countryCode: "ES" },
      receiverDetails: {
        postalCode: input.destinationPostalCode.trim(),
        cityName: input.destinationCity.trim(),
        countryCode: input.destinationCountryCode,
      },
    },
    plannedShippingDateAndTime: planned.toISOString().replace(/\.\d{3}Z$/, " GMT+00:00"),
    unitOfMeasurement: "metric",
    isCustomsDeclarable: !EU_COUNTRIES.has(input.destinationCountryCode),
    packages: input.packages.map((pkg) => ({
      weight: Math.round(pkg.weightKg * 1000) / 1000,
      dimensions: { length: pkg.lengthCm, width: pkg.widthCm, height: pkg.heightCm },
    })),
  };
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`,
      "Content-Type": "application/json", Accept: "application/json",
    },
    body: JSON.stringify(payload), cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const responseText = await response.text();
  let data: any;
  try { data = responseText ? JSON.parse(responseText) : {}; } catch { data = {}; }
  if (!response.ok) {
    console.error("DHL rate request failed", { status: response.status, detail: data?.detail || data?.title || "No detail" });
    throw new Error("DHL could not return a delivery quotation for this address. Please continue on WhatsApp for a manual shipping quote.");
  }
  const products = Array.isArray(data.products) ? data.products : [];
  const choices = products.flatMap((product: any) => {
    const prices = Array.isArray(product.totalPrice) ? product.totalPrice : [];
    return prices.map((price: any) => ({
      service: String(product.productName || product.productCode || "DHL Express"),
      amount: Number(price.price),
      currency: String(price.priceCurrency || ""),
      currencyType: String(price.currencyType || ""),
      deliveryDate: product.deliveryCapabilities?.estimatedDeliveryDateAndTime,
    }));
  }).filter((choice: any) => Number.isFinite(choice.amount) && choice.amount >= 0 &&
    choice.currency === "EUR" && (!choice.currencyType || choice.currencyType === "BILLC"))
    .sort((a: any, b: any) => a.amount - b.amount);
  if (!choices.length) {
    throw new Error("DHL returned no usable EUR billing rate for this destination. Please continue on WhatsApp for a manual shipping quote.");
  }
  const best = choices[0];
  const now = new Date();
  return {
    provider: "DHL Express", service: best.service,
    amount: Math.round(best.amount * 100) / 100, currency: "EUR",
    ...(best.deliveryDate ? { deliveryDate: String(best.deliveryDate) } : {}),
    quoteId: `DHL-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    validUntil: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
  };
}
