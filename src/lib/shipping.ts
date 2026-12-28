/**
 * Beulahairs European shipping configuration.
 * Rates intentionally remain null and zones inactive until carrier quotes,
 * packaging costs, VAT treatment and delivery promises are approved.
 * Never accept a client-provided shipping price as authoritative.
 */
export type ShippingZoneId = "spain" | "eu" | "uk" | "other-europe";
export type ShippingZone = {
  id: ShippingZoneId;
  label: string;
  countryCodes: readonly string[];
  enabled: false;
  rateEur: null;
  deliveryEstimate: null;
};
export const SHIPPING_ORIGIN = {
  countryCode: "ES",
  city: "Barcelona",
  postalCode: "08042",
} as const;
export const EUROPEAN_SHIPPING_ZONES: readonly ShippingZone[] = [
  { id: "spain", label: "Spain", countryCodes: ["ES"], enabled: false, rateEur: null, deliveryEstimate: null },
  { id: "eu", label: "European Union", countryCodes: ["AT","BE","BG","CY","CZ","DE","DK","EE","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK"], enabled: false, rateEur: null, deliveryEstimate: null },
  { id: "uk", label: "United Kingdom", countryCodes: ["GB"], enabled: false, rateEur: null, deliveryEstimate: null },
  { id: "other-europe", label: "Other European destinations", countryCodes: ["AD","AL","AM","AZ","BA","BY","CH","GE","IS","LI","MC","MD","ME","MK","NO","RS","RU","SM","TR","UA","VA","XK"], enabled: false, rateEur: null, deliveryEstimate: null },
];
export function getEuropeanShippingZone(countryCode: string): ShippingZone | null {
  const normalized = countryCode.trim().toUpperCase();
  return EUROPEAN_SHIPPING_ZONES.find((zone) => zone.countryCodes.includes(normalized)) ?? null;
}
/** Returns null until the destination has an explicitly approved live rate. */
export function getConfiguredShippingRate(countryCode: string): number | null {
  const zone = getEuropeanShippingZone(countryCode);
  if (!zone || !zone.enabled || zone.rateEur === null) return null;
  return zone.rateEur;
}
