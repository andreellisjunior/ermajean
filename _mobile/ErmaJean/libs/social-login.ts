import * as Crypto from "expo-crypto";
import * as Browser from "expo-web-browser";
import { supabase } from "./supabase";

export type Provider = "google" | "apple";
const callback = "ermajean://oauth-callback";
// Lovable's managed broker returns the session in the fragment. Only accept
// the response to this browser session, never an unsolicited router link.
export async function browserLogin(provider: Provider) {
  const state = Crypto.randomUUID();
  const query = new URLSearchParams({
    provider,
    redirect_uri: callback,
    state,
  });
  const result = await Browser.openAuthSessionAsync(
    "https://ermajean.com/~oauth/initiate?" + query.toString(),
    callback,
  );
  if (result.type !== "success") return false;
  const [target, fragment] = result.url.split("#");
  const fields = new URLSearchParams(fragment || "");
  const access_token = fields.get("access_token");
  const refresh_token = fields.get("refresh_token");
  if (
    target !== callback ||
    fields.getAll("state").length !== 1 ||
    fields.get("state") !== state ||
    fields.has("error") ||
    !access_token ||
    !refresh_token
  )
    throw Error("Invalid sign-in response");
  const { data, error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error || !data.session) throw Error("Could not start session");
  return true;
}
