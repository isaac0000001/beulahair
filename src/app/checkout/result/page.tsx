import CheckoutResultClient from "./result-client";

export default async function CheckoutResultPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; status?: string }>;
}) {
  const params = await searchParams;
  return <CheckoutResultClient order={typeof params.order === "string" ? params.order : ""} />;
}
