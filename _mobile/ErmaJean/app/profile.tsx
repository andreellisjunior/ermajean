import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState, useEffect } from "react";
import { Text, View, Alert, Switch, Pressable, Linking } from "react-native";
import { Sheet } from "@/components/redesign/sheet";
import { Ribbon, minor, spread } from "@/kitchen/visual";
import {
  Leaf,
  CircleHelp,
  ChevronRight,
  Bell,
  CreditCard,
  UserRound,
} from "lucide-react-native";
import { router, useLocalSearchParams } from "expo-router";
import Storage from "@react-native-async-storage/async-storage";
import { supabase, configured } from "@/libs/supabase";
import { Page, Title, S, Action, C } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { readGuest } from "@/kitchen/sync";
import { request } from "@/kitchen/bridge";
import { Chip, Row, Input } from "@/kitchen/ui";
import Subscription from "@/kitchen/Subscription";
type Usage = {
  intro?: {
    ends: string | null;
    breakfast: number;
    lunch: number;
    dinner: number;
  };
  period?: "month" | "day";
  billing?: boolean;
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
  async function refreshPlan() {
    const current = await request<Usage>({ action: "usage" });
    set(current);
    return current.plan;
  }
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
  const { section } = useLocalSearchParams<{ section: string }>();
  const [pane, open] = useState(
      section === "diet"
        ? "Dietary preferences"
        : section === "subscription"
          ? "Subscription"
          : "",
    ),
    [goal, setGoal] = useState(home.proteinGoal?.toString() ?? "");
  const [name, setName] = useState("");
  useEffect(() => {
    if (owner !== "guest")
      void supabase.auth.getSession().then(({ data }) => {
        const user = data.session?.user;
        if (user?.id === owner)
          setName(
            String(
              user.user_metadata?.full_name || user.email?.split("@")[0] || "",
            ),
          );
      });
  }, [owner]);
  const avatar = (
    <View
      style={{
        height: 46,
        width: 46,
        borderRadius: 24,
        backgroundColor: C.sage,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {name ? (
        <Text style={minor}>{name[0].toUpperCase()}</Text>
      ) : (
        <UserRound color={C.ink} />
      )}
    </View>
  );
  const links = [
    ["Dietary preferences", Leaf],
    ["Subscription", CreditCard],
    ["Notifications", Bell],
    ["Help & support", CircleHelp],
  ] as const;
  const account = "Preferences & account";
  return (
    <Page back="Kitchen" tools={avatar}>
      <Title>Your kitchen.{"\n"}Your pace.</Title>
      <Pressable
        accessibilityRole="button"
        onPress={() => open(account)}
        style={[S.card, S.row, { padding: 12 }]}
      >
        {avatar}
        <View style={{ flex: 1 }}>
          <Text style={minor}>
            {name || (owner === "guest" ? "Guest kitchen" : "My account")}
          </Text>
          <Text style={S.small}>{account}</Text>
        </View>
        <ChevronRight color={C.green} />
      </Pressable>
      {conflict && (
        <Action label="Review sync conflict" onPress={() => open(account)} />
      )}
      <Text style={S.heading}>Fuel for your day</Text>
      <View style={[S.card, { paddingVertical: 10 }]}>
        <View style={spread}>
          <Text style={[S.body, { flex: 1 }]}>Show nutrition estimates</Text>
          <Switch
            accessibilityLabel="Show nutrition estimates"
            value={home.nutrition !== false}
            onValueChange={(nutrition) => update({ nutrition })}
            trackColor={{ true: C.green }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          style={[
            spread,
            { borderTopWidth: 1, borderColor: C.line, paddingTop: 10 },
          ]}
          onPress={() => open("Protein goal")}
        >
          <View style={{ flex: 1 }}>
            <Text style={minor}>Protein goal</Text>
            <Text style={S.small}>Set what works for you.</Text>
          </View>
          <Text style={S.body}>
            {home.proteinGoal ? home.proteinGoal + " g" : "Optional"} · Edit
          </Text>
          <ChevronRight color={C.ink} size={17} />
        </Pressable>
      </View>
      <Ribbon large reverse>
        A little structure. Plenty of room for real life.
      </Ribbon>
      <View>
        {links.map(([text, Icon]) => (
          <Pressable
            key={text}
            accessibilityRole="button"
            style={[
              S.row,
              { borderBottomWidth: 1, borderColor: C.line, minHeight: 51 },
            ]}
            onPress={() => open(text)}
          >
            <Icon size={21} color={C.ink} />
            <Text style={[S.body, { flex: 1 }]}>{text}</Text>
            {text === "Subscription" && usage && (
              <Text style={S.small}>{usage.plan}</Text>
            )}
            <ChevronRight size={19} color={C.ink} />
          </Pressable>
        ))}
      </View>
      <Row>
        <Chip label="Privacy" onPress={() => open("Privacy")} />
        <Chip
          label={owner === "guest" ? "Sign in" : "Account & sign out"}
          onPress={() => open(account)}
        />
      </Row>
      <Sheet title={pane} visible={!!pane} onClose={() => open("")}>
        {pane === account && (
          <>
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
          </>
        )}
        {pane === "Dietary preferences" && (
          <>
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
                onPress={() =>
                  update({ people: Math.min(100, home.people + 1) })
                }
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
          </>
        )}
        {pane === "Subscription" && (
          <>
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
                    (usage.period === "month"
                      ? " · This month (UTC)\n"
                      : " · Today (UTC)\n") +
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
              {usage?.intro && (
                <Text style={S.body}>
                  Free planning week ·{" "}
                  {usage.intro.ends
                    ? "Ends " + new Date(usage.intro.ends).toLocaleString()
                    : "Starts with your first plan"}{" "}
                  · Sets of seven left by meal → Breakfast{" "}
                  {usage.intro.breakfast}, lunch {usage.intro.lunch}, dinner{" "}
                  {usage.intro.dinner}. No automatic renewal.
                </Text>
              )}
              <Subscription
                plan={usage?.plan}
                billing={usage?.billing}
                refresh={refreshPlan}
              />
            </View>
          </>
        )}
        {pane === "Protein goal" && (
          <>
            <Input
              number
              label="Daily protein goal in grams · leave blank to clear"
              value={goal}
              onChange={setGoal}
            />
            <Action
              label="Save goal"
              disabled={!!goal && !/^[1-9]\d{0,3}$/.test(goal)}
              onPress={() => {
                update({ proteinGoal: goal ? +goal : undefined });
                open("");
              }}
            />
          </>
        )}
        {pane === "Notifications" && (
          <>
            <Text style={S.body}>
              Open a day’s ••• menu in Plan to set or remove local dinner and
              lunch reminders. Cooking timers use the same notification
              permission.
            </Text>
            <Action
              label="Open device settings"
              onPress={() => void Linking.openSettings()}
            />
          </>
        )}
        {pane === "Privacy" && (
          <Text style={S.body}>
            Guest recipes and personal preferences live on this device. Signing
            in syncs recipes, dinner plans and shopping checks. Scans send the
            selected photo to the configured AI service. Export your kitchen
            from Preferences & account.
          </Text>
        )}
        {pane === "Help & support" && (
          <>
            <Text style={S.body}>
              Use Add recipe in Recipes to import a link, scan a photo or enter
              a recipe by hand. To schedule leftovers, choose a dinner in Plan
              and tap •••.
            </Text>
            <Text style={S.body}>Sync status · {status}</Text>
            <Action
              label="Account and sync options"
              onPress={() => open(account)}
            />
          </>
        )}
      </Sheet>
    </Page>
  );
}
