export type MutationOriginRejection =
  | "cross-site"
  | "origin-required"
  | "origin-invalid";

export function getMutationOriginRejection(input: {
  method: string;
  path: string;
  fetchSite: string | null | undefined;
  origin: string | null | undefined;
  requestOrigin: string;
}): MutationOriginRejection | null;
