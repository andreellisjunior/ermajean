// Supabase issues random account UUIDs. Use the same split across devices.
// Presentation only. No price, entitlement or quota is accepted from the client.
export function priceParams(owner: string) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      owner,
    )
  )
    return {};
  return { ej_price_v1: parseInt(owner.charAt(0), 16) < 8 ? "A" : "B" };
}
