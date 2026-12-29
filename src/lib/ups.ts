import { Buffer } from "node:buffer";
import type { DhlPackage } from "@/lib/dhl";

export type UpsQuote = {
  provider: "UPS";
  service: string;
  amount: number;
  currency: "EUR";
  quoteId: string;
  validUntil: string;
};

export async function getUpsQuote(input: {
  destinationCountryCode: string;
  destinationPostalCode: string;
  destinationCity: string;
  packages: DhlPackage[];
}): Promise<UpsQuote> {
  const clientId = process.env.UPS_CLIENT_ID;
  const clientSecret = process.env.UPS_CLIENT_SECRET;
  const accountNumber = process.env.UPS_ACCOUNT_NUMBER;
  const environment = process.env.UPS_ENVIRONMENT || "test";
  if (!clientId || !clientSecret || !accountNumber) {
    throw new Error("UPS fallback is not configured.");
  }
  if (!/^[A-Z]{2}$/.test(input.destinationCountryCode) || !input.destinationPostalCode.trim() ||
      !input.destinationCity.trim() || !Array.isArray(input.packages) || input.packages.length < 1 || input.packages.length > 30 ||
      input.packages.some((pkg) => !Number.isFinite(pkg.weightKg) || pkg.weightKg <= 0 || pkg.weightKg > 30 ||
        !Number.isFinite(pkg.lengthCm) || pkg.lengthCm < 1 || pkg.lengthCm > 120 ||
        !Number.isFinite(pkg.widthCm) || pkg.widthCm < 1 || pkg.widthCm > 120 ||
        !Number.isFinite(pkg.heightCm) || pkg.heightCm < 1 || pkg.heightCm > 120)) {
    throw new Error("A valid destination and measured parcel profiles are required for UPS rating.");
  }

  const test = environment !== "production";
  const apiBase = test ? "https://wwwcie.ups.com" : "https://onlinetools.ups.com";
  const authBase = test ? "https://wwwcie.ups.com" : "https://onlinetools.ups.com";
  const tokenResponse = await fetch(`${authBase}/security/v1/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const tokenData: any = await tokenResponse.json().catch(() => ({}));
  if (!tokenResponse.ok || typeof tokenData.access_token !== "string") {
    console.error("UPS OAuth failed", { status: tokenResponse.status, error: tokenData.error || tokenData.response?.errors?.[0]?.code });
    throw new Error("UPS authentication is unavailable.");
  }

  const requestId = `beu-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`.slice(0, 32);
  const payload = {
    RateRequest: {
      Request: { RequestOption: "Shop", TransactionReference: { CustomerContext: "Beulahairs secondary carrier quote" } },
      Shipment: {
        Shipper: {
          Name: "Beulahairs",
          ShipperNumber: accountNumber,
          Address: { AddressLine: ["Barcelona"], City: "Barcelona", PostalCode: "08042", CountryCode: "ES" },
        },
        ShipTo: {
          Name: "Customer",
          Address: { AddressLine: ["Customer delivery address"], City: input.destinationCity.trim(),
            PostalCode: input.destinationPostalCode.trim(), CountryCode: input.destinationCountryCode },
      },
        ShipFrom: {
          Name: "Beulahairs",
          Address: { AddressLine: ["Barcelona"], City: "Barcelona", PostalCode: "08042", CountryCode: "ES" },
        },
        PaymentDetails: { ShipmentCharge: [{ Type: "01", BillShipper: { AccountNumber: accountNumber } }] },
        NumOfPieces: String(input.packages.length),
        Package: input.packages.map((pkg) => ({
          PackagingType: { Code: "02", Description: "Customer supplied packaging" },
          Dimensions: {
            UnitOfMeasurement: { Code: "CM", Description: "Centimeters" },
            Length: String(pkg.lengthCm), Width: String(pkg.widthCm), Height: String(pkg.heightCm),
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: "KGS", Description: "Kilograms" },
            Weight: String(Math.round(pkg.weightKg * 1000) / 1000),
          },
        })),
      },
    },
  };
  const ratingResponse = await fetch(`${apiBase}/api/rating/v2409/Shop`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      transId: requestId,
      transactionSrc: "Beulahairs",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const ratingData: any = await ratingResponse.json().catch(() => ({}));
  if (!ratingResponse.ok) {
    console.error("UPS rating failed", { status: ratingResponse.status, errors: ratingData.response?.errors?.map((e: any) => e.code) });
    throw new Error("UPS could not quote this destination.");
  }

  const rated = ratingData.RateResponse?.RatedShipment;
  const choices = (Array.isArray(rated) ? rated : rated ? [rated] : []).map((item: any) => {
    const charge = item.NegotiatedRateCharges?.NetSummaryCharges || item.TotalCharges;
    return {
      service: String(item.Service?.Description || item.Service?.Code || "UPS service"),
      amount: Number(charge?.MonetaryValue),
      currency: String(charge?.CurrencyCode || ""),
    };
  }).filter((choice: any) => Number.isFinite(choice.amount) && choice.amount >= 0 && choice.currency === "EUR")
    .sort((a: any, b: any) => a.amount - b.amount);
  if (!choices.length) throw new Error("UPS returned no usable EUR rate for this destination.");
  const best = choices[0];
  const now = new Date();
  return {
    provider: "UPS",
    service: best.service,
    amount: Math.round(best.amount * 100) / 100,
    currency: "EUR",
    quoteId: `UPS-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    validUntil: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
  };
}
