import { signInWithApple } from "../libs/apple-login";
import * as Apple from "expo-apple-authentication";
import { supabase } from "../libs/supabase";
jest.mock("../libs/supabase", () => ({
  supabase: { auth: { signInWithIdToken: jest.fn() } },
}));
jest.mock("expo-apple-authentication", () => ({
  AppleAuthenticationScope: { EMAIL: 0 },
  signInAsync: jest.fn(),
}));
jest.mock("expo-crypto", () => ({
  randomUUID: () => "raw",
  CryptoDigestAlgorithm: { SHA256: "sha256" },
  digestStringAsync: async (alg: string, s: string) => alg + "-" + s,
}));
const exchange = supabase.auth.signInWithIdToken as jest.Mock;
const login = Apple.signInAsync as jest.Mock;
beforeEach(() => {
  jest.clearAllMocks();
});
test("only Apple receives the challenge and the backend checks the original nonce", async () => {
  login.mockResolvedValue({ identityToken: "signed" });
  exchange.mockResolvedValue({ data: { session: {} } });
  await signInWithApple();
  expect(login).toHaveBeenCalledWith({
    nonce: "sha256-raw",
    requestedScopes: [0],
  });
  expect(exchange).toHaveBeenCalledWith({
    provider: "apple",
    token: "signed",
    nonce: "raw",
  });
});
test("no backend exchange without an identity token", async () => {
  login.mockResolvedValue({});
  await expect(signInWithApple()).rejects.toThrow();
  expect(exchange).not.toHaveBeenCalled();
});
test("no success without a session", async () => {
  login.mockResolvedValue({ identityToken: "signed" });
  exchange.mockResolvedValue({ data: { session: null } });
  await expect(signInWithApple()).rejects.toThrow();
});
