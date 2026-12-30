import { request } from "../kitchen/bridge";
import { supabase } from "@/libs/supabase";

jest.mock("@/libs/supabase", () => ({
  configured: true,
  supabase: { auth: { getSession: jest.fn() } },
}));
jest.mock("expo-crypto", () => ({ randomUUID: () => "request-id" }));
jest.mock("expo-file-system", () => ({}));
jest.mock("@react-native-async-storage/async-storage", () => ({}));
const session = supabase.auth.getSession as jest.Mock;
const originalFetch = globalThis.fetch;
const post = jest.fn();
beforeEach(() => {
  globalThis.fetch = post;
  post.mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ plan: "Free" }),
  });
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.clearAllMocks();
});
test("signed-in requests go directly to production without forwarding credentials on redirects", async () => {
  session.mockResolvedValue({
    data: { session: { access_token: "test-only", user: { id: "sample" } } },
  });
  await request({ action: "usage" });
  expect(post).toHaveBeenCalledWith(
    "https://ermajean.com/api/public/kitchen",
    expect.objectContaining({
      redirect: "error",
      headers: expect.objectContaining({
        Authorization: "Bearer test-only",
        "Idempotency-Key": "request-id",
      }),
    }),
  );
});
test("recipe import never sends session credentials", async () => {
  await request({ url: "https://example.org/recipe" }, "recipe-import");
  expect(session).not.toHaveBeenCalled();
  expect(post.mock.calls[0][0]).toBe("https://ermajean.com/api/recipe-import");
  expect(post.mock.calls[0][1].headers).not.toHaveProperty("Authorization");
});
test("guests are prompted to sign in before consuming AI credits", async () => {
  session.mockResolvedValue({ data: { session: null } });
  await expect(request({ action: "draft" })).rejects.toThrow(/Sign in/);
  expect(post).not.toHaveBeenCalled();
});
