/** ISO 3166-1 alpha-2 country codes offered for European customer accounts. */
export const EUROPEAN_COUNTRY_CODES = ["AD","AL","AM","AT","AZ","BA","BE","BG","BY","CH","CY","CZ","DE","DK","EE","ES","FI","FR","GB","GE","GR","HR","HU","IE","IS","IT","KZ","LI","LT","LU","LV","MC","MD","ME","MK","MT","NL","NO","PL","PT","RO","RS","RU","SE","SI","SK","SM","TR","UA","VA","XK"] as const;
export type EuropeanCountryCode = (typeof EUROPEAN_COUNTRY_CODES)[number];

export function isEuropeanCountryCode(value: unknown): value is EuropeanCountryCode {
  return typeof value === "string" && (EUROPEAN_COUNTRY_CODES as readonly string[]).includes(value);
}
