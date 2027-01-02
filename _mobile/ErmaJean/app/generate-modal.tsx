import { RecipeCooking } from "@/components/redesign/RecipeCooking";
import { Expression } from "@/components/redesign/ErmaJean";
import { Marker, Rays } from "@/components/redesign/marks";
import { useState, useEffect } from "react";
import { View, Text, Alert, Switch, Keyboard } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Picker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";
import { isValid, parseISO } from "date-fns";
import { randomUUID } from "expo-crypto";
import { Page, Title, S, Action, Field } from "@/components/redesign/ui";
import { Sheet } from "@/components/redesign/sheet";
import { Stepper, minor, spread } from "@/kitchen/visual";
import { Chip, Row, Input, today } from "@/kitchen/ui";
import { useBox } from "@/kitchen/provider";
import { briefFor, modes, datesFrom, leftovers } from "@/kitchen/household";
import {
  blankRecipe,
  reviewed,
  importRecipe,
  type Draft,
} from "@/kitchen/recipe-import";
import { request, photoJob } from "@/kitchen/bridge";
type Card = Draft & { sourceImage?: string };
export default function Incoming() {
  const { arrival } = useLocalSearchParams();
  return <Create key={String(arrival)} />;
}
function Create() {
  const { mode, start } = useLocalSearchParams<{
    mode: string;
    arrival: string;
    start: string;
  }>();
  const { home, state, owner, update, save } = useBox();
  const [tab, set] = useState(
    mode === "leftovers"
      ? 2
      : mode === "week"
        ? 4
        : mode === "import" || mode === "share"
          ? 5
          : 1,
  );
  const [scanning, showScan] = useState(false);
  const [options, showOptions] = useState(false),
    [ingredients, change] = useState<string[]>([]),
    [time, limit] = useState(20),
    [prefs, select] = useState<string[]>([]),
    [serves, portionSize] = useState(home.people);
  function add() {
    if (notes.trim()) {
      change([...new Set([...ingredients, notes.trim()])]);
      write("");
    }
  }
  const [cards, edit] = useState<Card[]>(
    mode === "manual" ? [blankRecipe] : [],
  );
  const [skip, omit] = useState<number[]>([]);
  const [items] = useState(() =>
    mode === "share" ? Sharing.getSharedPayloads() : [],
  );
  const txt = items
    .filter((x) => ["text", "url"].includes(x.shareType))
    .map((x) => x.value)
    .join("\n");
  const [notes, write] = useState(""),
    [paste, put] = useState(txt.match(/https?:\/\/\S+/)?.[0] || txt),
    [cooking, setCooking] = useState(false),
    [busy, wait] = useState(false),
    [auto, toggle] = useState(false),
    [msg, note] = useState(""),
    [remnant, choose] = useState(""),
    shared = items.some((x) => x.shareType === "image");
  const days = datesFrom(
    /^\d{4}-\d\d-\d\d$/.test(start) && isValid(parseISO(start))
      ? start
      : today(),
  );
  const remaining = leftovers(state, today()).filter(
    (l) => !home.used.includes(l.key),
  );
  const slots = ["breakfast", "lunch", "dinner"] as const;
  const [slot, setSlot] = useState<(typeof slots)[number]>("dinner");
  const [sets, setSets] = useState<Card[][]>([]);
  const included = cards
    .map((_, i) => i)
    .filter(
      (i) =>
        cards.length === 1 ||
        (!skip.includes(i) &&
          !state.plan.some(
            (d) => (d.slot ?? "dinner") === slot && d.date === days[i],
          )),
    );
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    Keyboard.dismiss();
    wait(true);
    note("");
    try {
      await fn();
    } catch (e) {
      Alert.alert(
        "Kitchen",
        e instanceof Error ? e.message : "Please try again.",
      );
    } finally {
      setCooking(false);
      wait(false);
    }
  }
  async function scan(camera: boolean, fridge: boolean, incoming = false) {
    let image = "";
    if (incoming) {
      const item = (await Sharing.getResolvedSharedPayloadsAsync()).find(
        (v) => v.shareType === "image",
      );
      if (!item?.contentUri)
        throw Error("Try selecting this photo from your library.");
      const file = new File(item.contentUri);
      if (file.size > 3000000) throw Error("Please share a smaller photo.");
      image =
        "data:" +
        (item.contentMimeType || "image/jpeg") +
        ";base64," +
        (await file.base64());
    } else {
      if (camera && !(await Picker.requestCameraPermissionsAsync()).granted)
        throw Error("Camera permission is off. Try your library.");
      const res = await (
        camera ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync
      )({ mediaTypes: ["images"], base64: true, quality: 0.55 });
      if (res.canceled) return;
      image = "data:image/jpeg;base64," + res.assets[0].base64;
    }
    if (image.length > 4100000)
      throw Error("Please crop this photo or choose a smaller image.");
    const { text } = await request<{ text: string }>({
      action: "scan",
      image,
      fridge,
    });
    if (fridge) {
      set(1);
      change((old) => [...old, ...text.split("\n").filter(Boolean)]);
    } else {
      put(text);
      edit([importRecipe(text)]);
    }
  }
  const weekly = tab === 4;
  const [access, accessSet] = useState<{
    mealSlots?: boolean;
    intro?: unknown;
  }>();
  useEffect(() => {
    if (!weekly) return;
    let active = true;
    void request<{ mealSlots?: boolean; intro?: unknown }>({ action: "usage" })
      .then((value) => {
        if (active) {
          accessSet(value);
          if (!value.mealSlots) setSlot("dinner");
        }
      })
      .catch(() => {
        if (active) {
          accessSet(undefined);
          setSlot("dinner");
        }
      });
    return () => {
      active = false;
    };
  }, [weekly]);
  async function generate(alternate = false) {
    setCooking(true);
    const week = tab === 4;
    const portion = remaining.find((v) => v.key === remnant);
    const result = await request<{
      draft: Card;
      dinners?: Card[];
      fallback?: boolean;
    }>({
      action: "draft",
      slot: access?.mealSlots ? slot : "dinner",
      week,
      brief: briefFor(
        tab === 1 ? { ...home, people: serves } : home,
        modes[tab],
        tab === 1
          ? [...ingredients, notes, ...prefs, time + " minutes maximum"]
              .filter(Boolean)
              .join(", ")
          : alternate
            ? notes +
              " Avoid these earlier options: " +
              sets
                .flat()
                .map((r) => r.recipe_name.slice(0, 45))
                .join(", ")
            : notes,
        portion
          ? portion.label + " " + portion.ingredients.slice(0, 900)
          : notes,
      ),
    });
    if (week && result.dinners?.length !== 7)
      throw Error("Incomplete week. No meals saved.");
    const list = week ? result.dinners! : [result.draft];
    list.forEach(reviewed);
    if (week) setSets(alternate ? [...sets, list] : [list]);
    if (alternate) return;
    omit([]);
    edit(list);
    toggle(!week);
    note(result.fallback ? "Used the backup recipe model." : "");
  }
  async function keep() {
    const meals = included.map((i) => ({
      ...reviewed(cards[i]),
      id: randomUUID(),
    }));
    const first = meals[0],
      week = cards.length > 1;
    if (
      !(await save((k) => ({
        ...k,
        book: [...meals, ...k.book],
        selected: first.id,
        plan: week
          ? [
              ...k.plan,
              ...meals.flatMap((m, i) =>
                k.plan.some(
                  (v) =>
                    (v.slot ?? "dinner") === slot &&
                    v.date === days[included[i]],
                )
                  ? []
                  : [{ id: m.id, slot, date: days[included[i]] }],
              ),
            ]
          : k.plan,
      })))
    )
      return;
    if (auto || week)
      update({
        generated: [...(home.generated ?? []), ...meals.map((m) => m.id)],
      });
    if (cards[0].sourceImage)
      update({ photos: { [first.id]: cards[0].sourceImage } });
    if (mode === "share") Sharing.clearSharedPayloads();
    if (auto && home.auto && !week)
      void photoJob(first, owner, true)
        .then((uri) => {
          if (uri) update({ photos: { [first.id]: uri } });
        })
        .catch((e) => Alert.alert("Recipe saved without photo", e.message));
    router.replace(
      week
        ? "/(tabs)/meal-plans"
        : { pathname: "/recipe/[id]", params: { id: first.id } },
    );
  }
  if (cooking)
    return (
      <Page key="cooking" back="Kitchen">
        <RecipeCooking weekly={weekly} alternate={cards.length > 0} />
      </Page>
    );
  return (
    <Page
      back="Kitchen"
      tools={
        !cards.length && (
          <Text
            accessibilityRole="button"
            style={S.body}
            onPress={() => showOptions(true)}
          >
            More ways ＋
          </Text>
        )
      }
      footer={
        !cards.length && tab === 1 ? (
          <>
            <Text style={[S.small, { textAlign: "center" }]}>
              AI suggestions · Check ingredients before cooking
            </Text>
            <Action
              label={busy ? "Working…" : "Find my dinner  →"}
              disabled={busy}
              onPress={() => run(generate)}
            />
          </>
        ) : undefined
      }
    >
      <Title>
        {cards.length
          ? "Make it yours"
          : tab === 5
            ? "Bring a recipe"
            : tab === 1
              ? "What are we working with?"
              : modes[tab]}
      </Title>
      {cards.length ? (
        <>
          <Text style={S.body}>
            {msg} Review ingredients, allergens and steps before cooking.{" "}
            {cards.length > 1
              ? "Choose meals to save. Existing meals are skipped."
              : ""}
          </Text>
          {cards.length > 1 && sets.length < 3 && (
            <Action
              secondary
              disabled={busy}
              label={"Try seven more " + slot + " ideas · 7 credits"}
              onPress={() => run(() => generate(true))}
            />
          )}
          {cards.map((card, i) => (
            <View key={i} style={S.card}>
              {cards.length > 1 && (
                <Row>
                  <Switch
                    accessibilityLabel={"Include " + days[i]}
                    disabled={state.plan.some(
                      (d) =>
                        (d.slot ?? "dinner") === slot && d.date === days[i],
                    )}
                    value={included.includes(i)}
                    onValueChange={(v) =>
                      omit(v ? skip.filter((j) => j !== i) : [...skip, i])
                    }
                  />
                  <Text style={S.small}>
                    {days[i]}{" "}
                    {state.plan.some(
                      (d) =>
                        (d.slot ?? "dinner") === slot && d.date === days[i],
                    )
                      ? "· planned"
                      : ""}
                  </Text>
                </Row>
              )}
              {cards.length > 1 &&
                included.includes(i) &&
                sets.length > 1 &&
                sets.map((row, n) => (
                  <Chip
                    key={n}
                    label={row[i].recipe_name}
                    active={row[i].recipe_name === card.recipe_name}
                    onPress={() =>
                      edit(cards.map((v, j) => (i === j ? row[i] : v)))
                    }
                  />
                ))}
              {included.includes(i) ? (
                (
                  [
                    "recipe_name",
                    "servings",
                    "description",
                    "ingredients",
                    "instructions",
                    "prep_time",
                    "cook_time",
                    "total_time",
                    "course",
                    "difficulty_level",
                  ] as const
                ).map((k) => (
                  <Input
                    key={k}
                    label={k.replace("_", " ").toUpperCase()}
                    value={card[k]}
                    lines={[
                      "description",
                      "ingredients",
                      "instructions",
                    ].includes(k)}
                    onChange={(v) =>
                      edit(
                        cards.map((c, n) => (i === n ? { ...c, [k]: v } : c)),
                      )
                    }
                  />
                ))
              ) : (
                <Text style={S.body}>{card.recipe_name}</Text>
              )}
            </View>
          ))}
          {auto && (
            <Row>
              <Switch
                accessibilityLabel="Generate photo on save"
                value={home.auto}
                onValueChange={(v) => update({ auto: v })}
              />
              <Text style={S.small}>Generate a photo on save · 1 credit</Text>
            </Row>
          )}
          <Action
            label={cards.length > 1 ? "Save week" : "Save recipe"}
            disabled={busy || !included.length}
            onPress={() => run(keep)}
          />
          <Action
            secondary
            label="Start over"
            onPress={() => {
              edit([]);
              toggle(false);
            }}
          />
        </>
      ) : (
        <>
          <Sheet
            visible={options}
            title="More ways to cook"
            onClose={() => showOptions(false)}
          >
            {[...modes, "Import a recipe"].map((m, i) => (
              <Action
                key={m}
                label={m}
                secondary={i !== tab}
                onPress={() => {
                  set(i);
                  showOptions(false);
                }}
              />
            ))}
          </Sheet>
          {tab === 5 ? (
            <>
              <Input
                label="Recipe link, copied text or JSON"
                lines
                value={paste}
                onChange={put}
              />
              <Action
                label="Review recipe"
                disabled={busy}
                onPress={() =>
                  run(async () =>
                    edit([
                      /^https?:\/\/\S+$/.test(paste.trim())
                        ? await request<Card>(
                            { url: paste.trim() },
                            "recipe-import",
                          )
                        : importRecipe(paste),
                    ]),
                  )
                }
              />
              <Action
                secondary
                label="Open recipe file"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    const picked = await File.pickFileAsync();
                    if (picked.canceled) return;
                    if (picked.result.size > 2500000)
                      throw Error(
                        "Choose a text, HTML or JSON file under 2.5 MB.",
                      );
                    edit([importRecipe(await picked.result.text())]);
                  })
                }
              />
              <Action
                secondary
                label="Type it in"
                onPress={() => edit([blankRecipe])}
              />
            </>
          ) : tab === 1 ? (
            <>
              <View
                style={[
                  S.row,
                  { backgroundColor: "#F6F0E2", padding: 10, borderRadius: 18 },
                ]}
              >
                <Expression
                  pose={busy ? "thinking" : "ingredients"}
                  size={80}
                />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row" }}>
                    <Marker>
                      <Text style={minor}>ErmaJean’s tip</Text>
                    </Marker>
                    <Rays size={19} />
                  </View>
                  <Text style={S.body}>Start with what needs using.</Text>
                </View>
              </View>
              <View style={spread}>
                <Text style={minor}>Ingredients</Text>
                <Text
                  accessibilityRole="button"
                  onPress={() => showScan(true)}
                  style={S.small}
                >
                  ＋ Scan fridge
                </Text>
              </View>
              <View style={S.row}>
                <Field
                  style={{ flex: 1 }}
                  placeholder="Add an ingredient"
                  value={notes}
                  accessibilityLabel="Add an ingredient"
                  onChangeText={write}
                  returnKeyType="done"
                  onSubmitEditing={add}
                />
                <Chip label="Add" active onPress={add} />
              </View>
              {!!ingredients.length && (
                <Row>
                  {ingredients.map((v, i) => (
                    <Chip
                      key={i}
                      label={v + "  ×"}
                      onPress={() =>
                        change(ingredients.filter((_, n) => n !== i))
                      }
                    />
                  ))}
                </Row>
              )}
              <Text style={minor}>Time</Text>
              <Row>
                {[15, 20, 30, 45].map((t) => (
                  <Chip
                    key={t}
                    label={t + " min"}
                    active={time === t}
                    onPress={() => limit(t)}
                  />
                ))}
              </Row>
              <View style={spread}>
                <Text style={minor}>Servings</Text>
                <Stepper value={serves} onChange={portionSize} />
              </View>
              <View style={spread}>
                <Text style={minor}>Preferences</Text>
                <Text
                  accessibilityRole="link"
                  onPress={() => router.push("/profile?section=diet")}
                  style={[S.body, { textDecorationLine: "underline" }]}
                >
                  Edit preferences
                </Text>
              </View>
              <Row>
                {["No dairy", "Mild spice", "Vegetarian"].map((v) => (
                  <Chip
                    key={v}
                    active={prefs.includes(v)}
                    label={v}
                    onPress={() =>
                      select(
                        prefs.includes(v)
                          ? prefs.filter((p) => p !== v)
                          : [...prefs, v],
                      )
                    }
                  />
                ))}
              </Row>
              {!!(home.allergies || home.diet) && (
                <Text style={S.small}>
                  {home.diet} {home.allergies && " · Avoid " + home.allergies}
                </Text>
              )}
            </>
          ) : (
            <>
              {tab === 2 &&
                remaining.map((l) => (
                  <Chip
                    key={l.key}
                    active={l.key === remnant}
                    label={l.label}
                    onPress={() => choose(l.key)}
                  />
                ))}
              {tab === 4 && (
                <>
                  {access?.mealSlots && (
                    <Row>
                      {slots.map((s) => (
                        <Chip
                          key={s}
                          label={s}
                          active={slot === s}
                          onPress={() => setSlot(s)}
                        />
                      ))}
                    </Row>
                  )}
                  <Text style={S.body}>
                    {access?.intro
                      ? "Your free week starts with your first plan. Try up to three sets per meal type. No card or automatic renewal."
                      : "Each set uses seven recipe credits."}{" "}
                    No photos generated.
                  </Text>
                </>
              )}
              <Input
                label={"Requests, ingredients or constraints"}
                lines
                value={notes}
                onChange={write}
              />
              <Text style={S.small}>
                For {home.people} · {home.skill} ·{" "}
                {home.allergies || "No allergies specified"}
                {tab === 4 ? " · Seven meals with overlapping ingredients" : ""}
              </Text>
              <Action
                label={tab === 4 ? "Draft seven meals" : "Draft recipe"}
                disabled={busy}
                onPress={() => run(generate)}
              />
            </>
          )}
          {tab === 1 && (
            <Sheet
              title="Scan your fridge"
              visible={scanning}
              onClose={() => showScan(false)}
            >
              <Text style={S.body}>
                Scanning sends the selected photo to the AI service. Review the
                ingredients before using them.
              </Text>
              {shared && (
                <Action
                  secondary
                  label="Scan shared photo"
                  onPress={() => {
                    showScan(false);
                    void run(() => scan(false, true, true));
                  }}
                />
              )}
              <Action
                label="Camera"
                onPress={() => {
                  showScan(false);
                  void run(() => scan(true, true));
                }}
              />
              <Action
                secondary
                label="Photo library"
                onPress={() => {
                  showScan(false);
                  void run(() => scan(false, true));
                }}
              />
            </Sheet>
          )}
          {tab === 5 && (
            <View style={S.card}>
              <Text style={S.heading}>Scan a recipe</Text>
              <Text style={S.small}>
                Scanning sends the selected photo to the AI service. Review the
                results before using them.
              </Text>
              <Row>
                {shared && (
                  <Chip
                    label="Scan shared photo"
                    onPress={() => run(() => scan(false, false, true))}
                  />
                )}
                <Chip
                  label="Camera"
                  onPress={() => run(() => scan(true, false))}
                />
                <Chip
                  label="Photo library"
                  onPress={() => run(() => scan(false, false))}
                />
              </Row>
            </View>
          )}
        </>
      )}
      {busy && <Text style={S.body}>Working on it…</Text>}
    </Page>
  );
}
