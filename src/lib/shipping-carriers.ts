import { getDhlQuote, type DhlPackage } from "@/lib/dhl";
import { getUpsQuote } from "@/lib/ups";

export type CarrierQuote = {
  provider: "DHL Express" | "UPS";
  service: string;
  amount: number;
  currency: "EUR";
  quoteId: string;
  validUntil: string;
  deliveryDate?: string;
};

export async function getShippingQuote(input: {
  destinationCountryCode: string;
  destinationPostalCode: string;
  destinationCity: string;
  packages: DhlPackage[];
}): Promise<CarrierQuote> {
  try {
    const quote = await getDhlQuote(input);
    return quote;
  } catch (dhlError) {
    console.warn("Primary DHL carrier could not quote; trying UPS fallback.", {
      reason: dhlError instanceof Error ? dhlError.message : "Unknown DHL error",
    });
  }

  try {
    return await getUpsQuote(input);
  } catch (upsError) {
    console.warn("Secondary UPS carrier could not quote.", {
      reason: upsError instanceof Error ? upsError.message : "Unknown UPS error",
    });
    throw new Error("Neither DHL nor UPS returned a usable delivery quotation. You can still submit your order; our team will confirm delivery on WhatsApp.");
  }
}
