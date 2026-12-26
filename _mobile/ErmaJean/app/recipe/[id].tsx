import { useState, useEffect, useEffectEvent } from "react";
import { Text, View, Share, Alert, Pressable } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Page, S, C, Action } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { artwork, photoJob } from "@/kitchen/bridge";
import { datesFrom } from "@/kitchen/household";
import { Sheet } from "@/components/redesign/sheet";
import {
  Source,
  SaveStar,
  Stepper,
  CheckBox,
  spread,
  Ribbon,
} from "@/kitchen/visual";
import { Clock3, ChefHat, Share2 } from "lucide-react-native";
import { linesOf, scaledLines } from "@/kitchen/kitchen";
import { today, Row, Chip, Input } from "@/kitchen/ui";
export default function Recipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, owner, home, save, update } = useBox();
  const [busy, set] = useState(false),
    [plan, show] = useState(false);
  const meal = state.book.find((r) => r.id === id),
    image = artwork(id, home.photos),
    [tab, select] = useState("Ingredients"),
    [checked, mark] = useState<number[]>([]),
    [size, resize] = useState<number>();
  const count = size ?? parseInt(meal?.servings || "1");
  async function photo(create: boolean) {
    if (!meal || busy) return;
    set(true);
    try {
      const uri = await photoJob(meal, owner, create);
      if (uri) update({ photos: { [id]: uri } });
    } catch (e) {
      Alert.alert(
        "Photo unavailable",
        e instanceof Error ? e.message : "Try later.",
      );
    } finally {
      set(false);
    }
  }
  const resume = useEffectEvent(() => photo(false));
  useEffect(() => {
    if (meal && !image) {
      const timer = setTimeout(() => void resume(), 0);
      return () => clearTimeout(timer);
    }
  }, [meal, image]);
  if (!meal)
    return (
      <Page back="Recipes">
        <Text style={S.body}>This recipe isn’t in your kitchen.</Text>
      </Page>
    );
  const nutrients = Object.entries(meal).filter(
    ([k, v]) =>
      [
        "protein",
        "carbs",
        "fat",
        "sodium",
        "calories",
        "fiber",
        "sugar",
      ].includes(k) && typeof v === "number",
  );
  const ingredients = scaledLines(meal, count);
  return (
    <Page
      back="Back"
      tools={
        <View style={S.row}>
          <SaveStar id={id} />
          <Pressable
            accessibilityLabel="Share recipe"
            accessibilityRole="button"
            hitSlop={12}
            onPress={() =>
              void Share.share({
                message: [
                  meal.recipe_name,
                  "Serves " + count,
                  "Ingredients",
                  ...ingredients,
                  "Directions",
                  meal.instructions,
                ].join("\n"),
              })
            }
          >
            <Share2 color={C.ink} />
          </Pressable>
        </View>
      }
      footer={
        <>
          <Action
            label="Let’s cook"
            onPress={() =>
              router.push({
                pathname: "/cook/[id]",
                params: { id, serves: String(count) },
              })
            }
          />
          <Action secondary label="Add to plan" onPress={() => show(true)} />
        </>
      }
    >
      {image ? (
        <View style={{ marginHorizontal: -20 }}>
          <Image source={image} style={{ height: 192 }} />
          <View style={{ position: "absolute", left: 18, top: 12 }}>
            <Source meal={meal} />
          </View>
        </View>
      ) : (
        <Action
          secondary
          disabled={busy}
          label={busy ? "Checking photo…" : "Generate photo · 1 credit"}
          onPress={() => photo(true)}
        />
      )}
      <Text
        accessibilityRole="header"
        style={[S.title, { fontSize: 32, lineHeight: 35 }]}
      >
        {meal.recipe_name}
      </Text>
      <View style={[spread, { flexWrap: "wrap" }]}>
        <View style={[S.row, { gap: 5 }]}>
          <Clock3 size={17} color={C.ink} />
          <Text style={S.small}>{meal.total_time}</Text>
          <ChefHat color={C.ink} size={17} />
          <Text style={S.small}>{meal.difficulty_level}</Text>
        </View>
        <Stepper value={count} onChange={resize} />
      </View>
      <View style={{ flexDirection: "row" }}>
        {["Ingredients", "Steps", "Notes"].map((t) => (
          <Pressable
            key={t}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === tab }}
            onPress={() => select(t)}
            style={{
              flex: 1,
              minHeight: 44,
              justifyContent: "center",
              alignItems: "center",
              borderBottomColor: t === tab ? C.green : C.line,
              borderBottomWidth: t === tab ? 3 : 1,
            }}
          >
            <Text style={[S.body, { fontWeight: t === tab ? "700" : "400" }]}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === "Ingredients" ? (
        <View>
          {ingredients.map((v, i) => (
            <Pressable
              key={i}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: checked.includes(i) }}
              style={[S.row, { minHeight: 44 }]}
              onPress={() =>
                mark(
                  checked.includes(i)
                    ? checked.filter((n) => n !== i)
                    : [...checked, i],
                )
              }
            >
              <CheckBox checked={checked.includes(i)} />
              <Text
                style={[
                  S.body,
                  { flex: 1 },
                  checked.includes(i) && { textDecorationLine: "line-through" },
                ]}
              >
                {v}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : tab === "Steps" ? (
        linesOf(meal.instructions).map((v, i) => (
          <Text key={i} style={S.body}>
            {i + 1}. {v}
          </Text>
        ))
      ) : (
        <>
          <Text style={S.body}>{meal.description}</Text>
          <Input
            lines
            label="Tags & notes · on this device"
            value={home.tags[id] || ""}
            onChange={(v) =>
              update({ tags: { ...home.tags, [id]: v.slice(0, 1000) } })
            }
          />
        </>
      )}
      <Ribbon sage>
        {count === parseInt(meal.servings)
          ? meal.ingredients.toLowerCase().includes("spinach")
            ? "Frozen spinach works, too. Squeeze out the extra water first."
            : "Check your pantry before you shop."
          : "Scaled for " +
            count +
            ". Check quantities in the steps. Planning uses the original recipe yield."}
      </Ribbon>
      {home.nutrition !== false && !!nutrients.length && (
        <Text style={S.small}>
          Estimated per serving ·{" "}
          {nutrients
            .map(
              ([k, v]) =>
                k +
                " " +
                v +
                (k === "sodium" ? " mg" : k === "calories" ? " kcal" : " g"),
            )
            .join(" · ")}
          {home.proteinGoal && nutrients.some(([k]) => k === "protein")
            ? " · Daily protein goal " + home.proteinGoal + " g"
            : ""}
        </Text>
      )}
      <Sheet visible={plan} title="Choose a dinner" onClose={() => show(false)}>
        <Row>
          {datesFrom(today()).map((date) => {
            const old = state.plan.find(
              (p) => (p.slot ?? "dinner") === "dinner" && p.date === date,
            );
            const add = async () => {
              if (
                await save((k) => ({
                  ...k,
                  plan: [
                    ...k.plan.filter(
                      (m) =>
                        (m.slot ?? "dinner") !== "dinner" || m.date !== date,
                    ),
                    { date, id },
                  ],
                }))
              ) {
                show(false);
                router.push("/(tabs)/meal-plans");
              }
            };
            return (
              <Chip
                key={date}
                label={date.slice(5) + (old ? " · planned" : "")}
                active={old?.id === id}
                onPress={() =>
                  old
                    ? Alert.alert("Replace dinner and lunch plan?", date, [
                        { text: "Cancel" },
                        { text: "Replace", onPress: add },
                      ])
                    : add()
                }
              />
            );
          })}
        </Row>
      </Sheet>
    </Page>
  );
}
