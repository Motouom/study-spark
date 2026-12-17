// Accept only known routes. Nothing read here can start a payment.
type Destination = "/pricing" | "/fr/tarifs";
export function rememberPricing(path: Destination, yearly: boolean) {
  try {
    sessionStorage.setItem(
      "studyspark.pricing",
      JSON.stringify({ path, yearly, expires: Date.now() + 1800000 }),
    );
  } catch {
    /* navigation still works */
  }
}
function pending() {
  try {
    const data = JSON.parse(sessionStorage.getItem("studyspark.pricing") ?? "null");
    if (data?.expires > Date.now() && ["/pricing", "/fr/tarifs"].includes(data?.path))
      return data as { path: Destination; yearly: boolean };
  } catch {
    /* no preference */
  }
}
export function afterSignIn() {
  return pending()?.path ?? "/dashboard";
}
export function finishPricing() {
  const plan = pending();
  try {
    sessionStorage.removeItem("studyspark.pricing");
  } catch {
    /* optional */
  }
  return plan?.yearly === true;
}
