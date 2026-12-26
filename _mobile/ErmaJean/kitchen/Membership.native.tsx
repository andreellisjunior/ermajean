import { priceParams } from "./price-test";
import { useEffect, useRef } from "react";
import { Platform, Alert } from "react-native";
import {
  SuperwallProvider,
  usePlacement,
  useUser,
  useSuperwall,
} from "expo-superwall";
import { attach } from "./offers";
import { supabase } from "@/libs/supabase";
import { request } from "./bridge";

const apiKeys = {
  ios: process.env.EXPO_PUBLIC_SUPERWALL_IOS_KEY,
  android: process.env.EXPO_PUBLIC_SUPERWALL_ANDROID_KEY,
};
export const available = Boolean(
  (Platform.OS === "ios" ? apiKeys.ios : apiKeys.android)?.startsWith("pk_"),
);
export default function Membership({ owner }: { owner: string }) {
  return available ? (
    <SuperwallProvider apiKeys={apiKeys}>
      <Identity owner={owner} />
    </SuperwallProvider>
  ) : null;
}
// Serialize sign-outs with the next identify, including quick account switches.
let queue = Promise.resolve();
function Identity({ owner }: { owner: string }) {
  const { identify, signOut } = useUser();
  const restorePurchases = useSuperwall((s) => s.restorePurchases);
  const { registerPlacement } = usePlacement({
    onError: () => Alert.alert("Plans unavailable", "Try again in a moment."),
    onSkip: () =>
      Alert.alert("No offer available", "Check your plan in Profile."),
  });
  const actions = useRef({
    identify,
    signOut,
    restorePurchases,
    registerPlacement,
  });
  useEffect(() => {
    actions.current = {
      identify,
      signOut,
      restorePurchases,
      registerPlacement,
    };
  });
  useEffect(() => {
    let live = true,
      detach: (() => void) | undefined;
    async function sameUser() {
      if (
        !live ||
        (await supabase.auth.getSession()).data.session?.user.id !== owner
      )
        throw Error("Account changed.");
    }
    queue = queue
      .then(async () => {
        if (!live) return;
        if (owner === "guest") {
          await actions.current.signOut();
          return;
        }
        await actions.current.identify(owner);
        if (!live) return;
        detach = attach({
          owner,
          async present(placement) {
            await sameUser();
            const status = await request<{ plan: string; billing: boolean }>({
              action: "usage",
            });
            if (!status.billing || status.plan !== "Free") return;
            await sameUser();
            await actions.current.registerPlacement({
              placement,
              params: priceParams(owner),
            });
          },
          async restore() {
            await sameUser();
            const result = await actions.current.restorePurchases();
            if (result.result !== "restored") throw Error("Could not restore.");
          },
        });
      })
      .catch(() => {});
    return () => {
      live = false;
      detach?.();
      if (owner !== "guest")
        queue = queue.then(() => actions.current.signOut()).catch(() => {});
    };
  }, [owner]);
  return null;
}
