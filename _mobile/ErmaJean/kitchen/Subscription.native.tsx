import { useEffect, useState } from "react";
import { Platform, Text, Alert } from "react-native";
import { useIAP, getAvailablePurchases, type Purchase } from "expo-iap";
import { S, Action } from "@/components/redesign/ui";
import { supabase } from "@/libs/supabase";
import { useBox } from "./provider";
const skus =
  (Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_APP_STORE_PRODUCTS
    : process.env.EXPO_PUBLIC_PLAY_PRODUCTS
  )
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean) || [];
export default function Subscription() {
  const { owner } = useBox();
  if (!skus.length || process.env.EXPO_PUBLIC_STORE_VERIFICATION !== "enabled")
    return (
      <Text style={S.small}>
        Store subscriptions aren’t available in this build.
      </Text>
    );
  return owner === "guest" ? (
    <Text style={S.small}>Sign in to manage subscriptions.</Text>
  ) : (
    <Store owner={owner} />
  );
}
function Store({ owner }: { owner: string }) {
  const [message, status] = useState("Connecting to store…");
  async function verify(p: Purchase) {
    if (!skus.includes(p.productId)) return;
    const { data, error } = await supabase.functions.invoke(
      "verify-store-subscription",
      {
        body: {
          platform: Platform.OS,
          transactionId: p.transactionId,
          token: p.purchaseToken,
          productId: p.productId,
        },
      },
    );
    if (
      error ||
      data?.owner !== owner ||
      data?.productId !== p.productId ||
      data?.active !== true
    )
      throw Error("Subscription pending verification. Try restore later.");
    await finishTransaction({ purchase: p, isConsumable: false });
    status("Subscription verified.");
  }
  function fail(e: Error) {
    status(e.message);
  }
  const {
    connected,
    subscriptions,
    fetchProducts,
    requestPurchase,
    restorePurchases,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: (p) => void verify(p).catch(fail),
    onPurchaseError: fail,
    onError: fail,
  });
  useEffect(() => {
    if (connected) {
      void fetchProducts({ type: "subs", skus })
        .then(() => status("Manage subscriptions"))
        .catch(fail);
    }
  }, [connected, fetchProducts]);
  async function restore() {
    try {
      await restorePurchases();
      const purchases = (await getAvailablePurchases()).filter((p) =>
        skus.includes(p.productId),
      );
      if (!purchases.length) status("No purchases found.");
      for (const p of purchases) await verify(p);
    } catch {
      status("Could not verify purchases. Please try again.");
    }
  }
  return (
    <>
      <Text style={S.small}>{message}</Text>
      {subscriptions.map((p) => {
        const sku = p.id,
          offer = p.subscriptionOffers?.find((o) => o.offerTokenAndroid);
        return (
          <Action
            key={sku}
            label={p.title + " · " + (offer?.displayPrice || p.displayPrice)}
            onPress={() => {
              if (Platform.OS === "android" && !offer?.offerTokenAndroid)
                return Alert.alert("No eligible offer");
              void requestPurchase({
                type: "subs",
                request: {
                  apple: { sku, appAccountToken: owner },
                  google: {
                    skus: [sku],
                    obfuscatedAccountId: owner,
                    subscriptionOffers: offer?.offerTokenAndroid
                      ? [{ sku, offerToken: offer.offerTokenAndroid }]
                      : [],
                  },
                },
              }).catch(fail);
            }}
          />
        );
      })}
      <Action
        secondary
        disabled={!connected}
        label="Restore purchases"
        onPress={restore}
      />
    </>
  );
}
