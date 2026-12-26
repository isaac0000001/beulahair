import CheckoutResultClient from "./result-client";

export default async function CheckoutResultPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; session_id?: string }>;
}) {
  const params = await searchParams;
  return <CheckoutResultClient
    order={typeof params.order === "string" ? params.order : ""}
    sessionId={typeof params.session_id === "string" ? params.session_id : ""}
  />;
}
