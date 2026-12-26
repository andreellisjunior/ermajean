import { useState } from "react";
import { Text } from "react-native";
import { Action, S } from "@/components/redesign/ui";
import { billingFor } from "./offers";
import { useBox } from "./provider";
import { available } from "./Membership.native";

export default function Subscription({
  plan,
  billing,
  refresh,
}: {
  plan?: string;
  billing?: boolean;
  refresh: () => Promise<string>;
}) {
  const { owner } = useBox();
  const [busy, set] = useState(false),
    [message, say] = useState("");
  if (owner === "guest")
    return (
      <Text style={S.small}>Sign in to use your plan across devices.</Text>
    );
  async function run(action: "upgrade" | "restore" | "refresh") {
    if (busy) return;
    set(true);
    say("");
    try {
      const checkout = billingFor(owner);
      if (action !== "refresh" && !checkout) throw Error();
      if (action === "upgrade") await checkout?.present("upgrade_settings");
      if (action === "restore") await checkout?.restore();
      const current = await refresh();
      say(
        current === "Plus"
          ? "Plus is active."
          : action === "restore"
            ? "No verified Plus subscription yet. Check your store account and refresh."
            : "Plan refreshed.",
      );
    } catch {
      say("Could not verify your plan. Refresh before retrying a purchase.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      {plan === "Plus" && (
        <Text style={S.small}>
          Plus works on all your devices. Manage renewal where you subscribed.
        </Text>
      )}
      {available && billing && plan === "Free" && (
        <Action
          disabled={busy}
          label="Explore ErmaJean Plus"
          onPress={() => void run("upgrade")}
        />
      )}
      {available && (
        <Action
          disabled={busy}
          label="Restore purchases"
          secondary
          onPress={() => void run("restore")}
        />
      )}
      <Action
        disabled={busy}
        label="Refresh plan"
        secondary
        onPress={() => void run("refresh")}
      />
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={S.small}>
          {message}
        </Text>
      )}
    </>
  );
}
