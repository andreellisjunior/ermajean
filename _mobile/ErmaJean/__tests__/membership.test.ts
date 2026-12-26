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
