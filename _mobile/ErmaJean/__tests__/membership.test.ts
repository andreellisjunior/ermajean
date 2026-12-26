import { priceParams } from "../kitchen/price-test";
import { attach, billingFor } from "../kitchen/offers";
test("a stale cleanup cannot detach the next account", () => {
  const first = attach({
    owner: "one",
    present: jest.fn(),
    restore: jest.fn(),
  });
  const current = { owner: "two", present: jest.fn(), restore: jest.fn() };
  const second = attach(current);
  first();
  expect(billingFor("one")).toBeUndefined();
  expect(billingFor("guest")).toBeUndefined();
  expect(billingFor("two")).toBe(current);
  second();
  expect(billingFor("two")).toBeUndefined();
});

test("the same account sees a consistent price group across placements", () => {
  const ids = "0123456789abcdef"
    .split("")
    .map((n) => n + "0000000-0000-4000-8000-000000000000");
  expect(ids.map((id) => priceParams(id).ej_price_v1).join("")).toBe(
    "AAAAAAAABBBBBBBB",
  );
  expect(priceParams("guest")).toEqual({});
});
