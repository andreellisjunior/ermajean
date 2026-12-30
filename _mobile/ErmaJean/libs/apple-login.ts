import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { supabase } from "./supabase";

export async function signInWithApple() {
  const nonce = Crypto.randomUUID();
  const challenge = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    nonce,
  );
  const credential = await Apple.signInAsync({
    nonce: challenge,
    requestedScopes: [Apple.AppleAuthenticationScope.EMAIL],
  });
  if (!credential.identityToken) throw Error("Missing Apple identity token");
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce,
  });
  if (error || !data.session)
    throw Error("Apple sign-in could not be verified");
}
