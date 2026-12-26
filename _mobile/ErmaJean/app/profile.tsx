import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState, useEffect } from "react";
import { Text, View, Alert, Switch } from "react-native";
import { router } from "expo-router";
import Storage from "@react-native-async-storage/async-storage";
import { supabase, configured } from "@/libs/supabase";
import { Page, Title, S, Action } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { readGuest } from "@/kitchen/sync";
import { request } from "@/kitchen/bridge";
import { Chip, Row, Input } from "@/kitchen/ui";
import Subscription from "@/kitchen/Subscription";
type Usage = {
  plan: string;
  limits: { recipe: number; image: number };
  used: { recipe: number; image: number };
  textReady: boolean;
  photoReady: boolean;
};
export default function Profile() {
  const { home, state, owner, status, conflict, save, sync, update } = useBox();
  const [usage, set] = useState<Usage>();
  useEffect(() => {
    void request<Usage>({ action: "usage" })
      .then(set)
      .catch(() => {});
  }, []);
  async function backup() {
    const file = new File(Paths.cache, "ermajean-kitchen.json");
    try {
      const photos = Object.fromEntries(
        Object.entries(home.photos).filter(([, uri]) =>
          uri.startsWith("https://"),
        ),
      );
      file.write(
        JSON.stringify({ ...state, household: { ...home, photos } }, null, 2),
      );
      await shareAsync(file.uri, {
        mimeType: "application/json",
        UTI: "public.json",
      });
    } catch {
      Alert.alert("Could not share this kitchen.");
    } finally {
      if (file.exists) file.delete();
    }
  }
  async function copy() {
    try {
      const raw = await Storage.getItem("ej:mobile:v2:guest");
      if (!raw) return Alert.alert("No guest recipes on this device.");
      const guest = readGuest(JSON.stringify(JSON.parse(raw).state));
      const additions = guest.book.filter(
        (m) =>
          !m.id.startsWith("demo-") && !state.book.some((r) => r.id === m.id),
      );
      if (!additions.length) return Alert.alert("No new guest recipes.");
      Alert.alert(
        "Copy " + additions.length + " recipes to your account?",
        "These will sync across devices. Your guest kitchen stays here.",
        [
          { text: "Cancel" },
          {
            text: "Copy",
            onPress: () =>
              void save((k) => ({ ...k, book: [...additions, ...k.book] })),
          },
        ],
      );
    } catch {
      Alert.alert("Could not open the guest kitchen.");
    }
  }
  return (
    <Page back="Kitchen">
      <Title>My kitchen</Title>
      <View style={S.card}>
        <Text style={S.heading}>
          {owner === "guest" ? "Guest kitchen" : "My account"}
        </Text>
        <Text style={S.body}>{status}</Text>
        {owner === "guest" ? (
          <Action
            disabled={!configured}
            label={
              configured
                ? "Sign in or create account"
                : "Sign-in not configured"
            }
            onPress={() => router.push("/(auth)/sign-in")}
          />
        ) : (
          <>
            {conflict ? (
              <>
                <Text style={S.small}>
                  Choose which dinners to keep on conflicting days. Other
                  changes will be combined.
                </Text>
                <Action
                  label="Keep this device’s dinners"
                  onPress={() => sync("device")}
                />
                <Action
                  secondary
                  label="Keep cloud dinners"
                  onPress={() => sync("cloud")}
                />
              </>
            ) : (
              <Action label="Sync now" onPress={() => sync()} />
            )}
            <Action secondary label="Copy guest recipes" onPress={copy} />
            <Action
              secondary
              label="Sign out"
              onPress={async () => {
                const { error } = await supabase.auth.signOut({
                  scope: "local",
                });
                if (error) Alert.alert(error.message);
                else router.replace("/(tabs)");
              }}
            />
          </>
        )}
      </View>
      <Action
        secondary
        label="Export kitchen data"
        onPress={() =>
          Alert.alert(
            "Share kitchen data?",
            "Includes recipes, shopping checks, plans and household preferences, including allergies. Local photo files are excluded.",
            [
              { text: "Cancel" },
              { text: "Choose destination", onPress: backup },
            ],
          )
        }
      />
      <Text style={S.heading}>Around the table</Text>
      <Text style={S.small}>
        Preferences, tags, pantry and photos stay on this device. Recipes,
        dinner plans and shopping checks sync when signed in.
      </Text>
      <Row>
        <Chip
          label="−"
          onPress={() => update({ people: Math.max(1, home.people - 1) })}
        />
        <Text style={S.heading}>{home.people} servings</Text>
        <Chip
          label="+"
          onPress={() => update({ people: Math.min(100, home.people + 1) })}
        />
      </Row>
      {(["allergies", "diet", "skill", "budget", "pantry"] as const).map(
        (k) => (
          <Input
            key={k}
            label={
              k === "pantry"
                ? "Pantry · one item with quantity per line"
                : k === "allergies"
                  ? "Avoid · separate with commas"
                  : k.toUpperCase()
            }
            value={home[k]}
            lines={k === "pantry"}
            onChange={(s) => update({ [k]: s.slice(0, 1000) })}
          />
        ),
      )}
      <View style={S.card}>
        <Text style={S.heading}>Recipe studio</Text>
        <Row>
          <Switch
            accessibilityLabel="Photos on save"
            value={home.auto}
            onValueChange={(auto) => update({ auto })}
          />
          <Text style={S.small}>Photo on single draft save</Text>
        </Row>
        <Text style={S.body}>
          {usage
            ? usage.plan +
              " · Today (UTC)\n" +
              usage.used.recipe +
              "/" +
              usage.limits.recipe +
              " recipes · " +
              usage.used.image +
              "/" +
              usage.limits.image +
              " photos\nRecipes " +
              (usage.textReady ? "ready" : "offline") +
              " · Photos " +
              (usage.photoReady ? "ready" : "offline")
            : "Kitchen service offline. Manual recipes and planning still work."}
        </Text>
        <Subscription />
      </View>
    </Page>
  );
}
