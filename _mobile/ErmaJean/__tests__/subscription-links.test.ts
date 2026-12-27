import { redirectSystemPath } from "../app/+native-intent";
import { expo } from "../app.json";

test("both platforms associate ErmaJean's Superwall return links", () => {
  expect(expo.ios.associatedDomains).toContain(
    "applinks:ermajean.superwall.app",
  );
  expect(expo.android.intentFilters).toContainEqual(
    expect.objectContaining({
      autoVerify: true,
      data: [
        {
          scheme: "https",
          host: "ermajean.superwall.app",
          pathPrefix: "/app-link",
        },
      ],
    }),
  );
});
test("checkout opens subscription settings without exposing redemption codes to the router", () => {
  expect(
    redirectSystemPath({
      path: "https://ermajean.superwall.app/app-link/redeem?codes=example",
    }),
  ).toBe("/profile?section=subscription");
});
test.each([
  "https://ermajean.superwall.app.example.org/app-link",
  "https://ermajean.com/recipe/17",
  "https://ermajean.superwall.app/offer",
])("preserves unrelated URL %s", (path) =>
  expect(redirectSystemPath({ path })).toBe(path),
);
