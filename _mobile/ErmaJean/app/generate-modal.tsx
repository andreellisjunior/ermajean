import { useState } from "react";
import { View, Text, Alert, Switch, Keyboard } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Picker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";
import { isValid, parseISO } from "date-fns";
import { randomUUID } from "expo-crypto";
import { Page, Title, S, Action } from "@/components/redesign/ui";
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
          : 0,
  );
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
  const included = cards
    .map((_, i) => i)
    .filter(
      (i) =>
        cards.length === 1 ||
        (!skip.includes(i) && !state.plan.some((d) => d.date === days[i])),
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
      write(text);
    } else {
      put(text);
      edit([importRecipe(text)]);
    }
  }
  async function generate() {
    const week = tab === 4;
    const portion = remaining.find((v) => v.key === remnant);
    const result = await request<{
      draft: Card;
      dinners?: Card[];
      fallback?: boolean;
    }>({
      action: "draft",
      week,
      brief: briefFor(
        home,
        modes[tab],
        notes,
        portion
          ? portion.label + " " + portion.ingredients.slice(0, 900)
          : notes,
      ),
    });
    if (week && result.dinners?.length !== 7)
      throw Error("Incomplete week. No dinners saved.");
    const list = week ? result.dinners! : [result.draft];
    list.forEach(reviewed);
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
                k.plan.some((v) => v.date === days[included[i]])
                  ? []
                  : [{ id: m.id, date: days[included[i]] }],
              ),
            ]
          : k.plan,
      })))
    )
      return;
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
  return (
    <Page back="Kitchen">
      <Title>
        {cards.length
          ? "Make it yours"
          : tab === 5
            ? "Bring a recipe"
            : "Find my dinner"}
      </Title>
      {cards.length ? (
        <>
          <Text style={S.body}>
            {msg} Review ingredients, allergens and steps before cooking.{" "}
            {cards.length > 1
              ? "Choose dinners to save. Already planned nights are skipped."
              : ""}
          </Text>
          {cards.map((card, i) => (
            <View key={i} style={S.card}>
              {cards.length > 1 && (
                <Row>
                  <Switch
                    accessibilityLabel={"Include " + days[i]}
                    disabled={state.plan.some((d) => d.date === days[i])}
                    value={included.includes(i)}
                    onValueChange={(v) =>
                      omit(v ? skip.filter((j) => j !== i) : [...skip, i])
                    }
                  />
                  <Text style={S.small}>
                    {days[i]}{" "}
                    {state.plan.some((d) => d.date === days[i])
                      ? "· planned"
                      : ""}
                  </Text>
                </Row>
              )}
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
          <Row>
            {[...modes, "Import"].map((m, i) => (
              <Chip
                key={m}
                label={m}
                active={i === tab}
                onPress={() => set(i)}
              />
            ))}
          </Row>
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
              <Input
                label={
                  tab === 1
                    ? "Ingredients on hand"
                    : "Requests, ingredients or constraints"
                }
                lines
                value={notes}
                onChange={write}
              />
              <Text style={S.small}>
                For {home.people} · {home.skill} ·{" "}
                {home.allergies || "No allergies specified"}
                {tab === 4
                  ? " · Seven dinners with overlapping ingredients"
                  : ""}
              </Text>
              <Action
                label={tab === 4 ? "Draft seven dinners" : "Draft recipe"}
                disabled={busy}
                onPress={() => run(generate)}
              />
            </>
          )}
          {(tab === 1 || tab === 5) && (
            <View style={S.card}>
              <Text style={S.heading}>
                {tab === 1 ? "Scan your fridge" : "Scan a recipe"}
              </Text>
              <Text style={S.small}>
                Scanning sends the selected photo to the AI service. Review the
                results before using them.
              </Text>
              <Row>
                {shared && (
                  <Chip
                    label="Scan shared photo"
                    onPress={() => run(() => scan(false, tab === 1, true))}
                  />
                )}
                <Chip
                  label="Camera"
                  onPress={() => run(() => scan(true, tab === 1))}
                />
                <Chip
                  label="Photo library"
                  onPress={() => run(() => scan(false, tab === 1))}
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
