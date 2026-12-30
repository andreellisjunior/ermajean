import { browserLogin } from "../libs/social-login";
import { redirectSystemPath } from "../app/+native-intent";
import { supabase } from "../libs/supabase";
import * as Browser from "expo-web-browser";
jest.mock("../libs/supabase", () => ({
  supabase: { auth: { setSession: jest.fn() } },
}));
jest.mock("expo-crypto", () => ({ randomUUID: () => "expected" }));
jest.mock("expo-web-browser", () => ({ openAuthSessionAsync: jest.fn() }));
const open = Browser.openAuthSessionAsync as jest.Mock;
const session = supabase.auth.setSession as jest.Mock;
const callback = "ermajean://oauth-callback";
const success = callback + "#state=expected&access_token=a&refresh_token=r";
beforeEach(() => {
  jest.clearAllMocks();
});
test.each(["apple", "google"] as const)(
  "starts %s through ErmaJean and verifies the return",
  async (provider) => {
    open.mockResolvedValue({ type: "success", url: success });
    session.mockResolvedValue({ data: { session: {} } });
    expect(await browserLogin(provider)).toBe(true);
    expect(open).toHaveBeenCalledWith(
      "https://ermajean.com/~oauth/initiate?provider=" +
        provider +
        "&redirect_uri=ermajean%3A%2F%2Foauth-callback&state=expected",
      callback,
    );
    expect(session).toHaveBeenCalledWith({
      access_token: "a",
      refresh_token: "r",
    });
    expect(redirectSystemPath({ path: success })).toBe("/sign-in");
  },
);
test.each([
  success.replace("expected", "other"),
  success + "&state=other",
  success.replace(callback, callback + ".other"),
  success + "&error=denied",
  callback + "#state=expected",
])("rejects unexpected returns", async (url) => {
  open.mockResolvedValue({ type: "success", url });
  await expect(browserLogin("apple")).rejects.toThrow();
  expect(session).not.toHaveBeenCalled();
});
test("cancel leaves email sign-in available", async () => {
  open.mockResolvedValue({ type: "cancel" });
  expect(await browserLogin("google")).toBe(false);
  expect(session).not.toHaveBeenCalled();
});
