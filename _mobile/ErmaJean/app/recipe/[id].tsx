import { useState, useEffect, useEffectEvent } from "react";
import { Text, View, Share, Alert } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Title, S, Action } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { artwork, photoJob } from "@/kitchen/bridge";
import { datesFrom } from "@/kitchen/household";
import { linesOf } from "@/kitchen/kitchen";
import { today, Row, Chip, Input } from "@/kitchen/ui";
export default function Recipe() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, owner, home, save, update } = useBox();
  const [busy, set] = useState(false),
    [plan, show] = useState(false);
  const meal = state.book.find((r) => r.id === id),
    image = artwork(id, home.photos),
    star = home.favorites.includes(id);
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
  return (
    <Page back="Kitchen">
      {image ? (
        <Image
          source={image}
          style={{ width: "100%", height: 240, borderRadius: 22 }}
        />
      ) : (
        <Action
          secondary
          disabled={busy}
          label={busy ? "Checking photo…" : "Generate photo · 1 credit"}
          onPress={() => photo(true)}
        />
      )}
      <Title>{meal.recipe_name}</Title>
      <Text style={S.small}>
        {meal.total_time} · Serves {meal.servings} · {meal.difficulty_level}
      </Text>
      {!!meal.description && <Text style={S.body}>{meal.description}</Text>}
      <Action
        label="Start cooking"
        onPress={() => router.push({ pathname: "/cook/[id]", params: { id } })}
      />
      <Row>
        <Chip
          label={star ? "♥ Favorite" : "♡ Favorite"}
          active={star}
          onPress={() =>
            update({
              favorites: star
                ? home.favorites.filter((v) => v !== id)
                : [...home.favorites, id],
            })
          }
        />
        <Chip label="Plan dinner" active={plan} onPress={() => show(!plan)} />
        <Chip
          label="Share"
          onPress={() =>
            void Share.share({
              message: [
                meal.recipe_name,
                "Serves " + meal.servings,
                "Ingredients",
                meal.ingredients,
                "Directions",
                meal.instructions,
              ].join("\n"),
            })
          }
        />
      </Row>
      {plan && (
        <Row>
          {datesFrom(today()).map((date) => {
            const old = state.plan.find((p) => p.date === date);
            const add = async () => {
              if (
                await save((k) => ({
                  ...k,
                  plan: [
                    ...k.plan.filter((m) => m.date !== date),
                    { date, id },
                  ],
                }))
              )
                router.push("/(tabs)/meal-plans");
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
      )}
      <Input
        label="Tags & notes · on this device"
        value={home.tags[id] || ""}
        onChange={(v) =>
          update({ tags: { ...home.tags, [id]: v.slice(0, 1000) } })
        }
      />
      <View style={S.card}>
        <Text style={S.heading}>Ingredients</Text>
        {linesOf(meal.ingredients).map((v, i) => (
          <Text key={i} style={S.body}>
            • {v}
          </Text>
        ))}
      </View>
      <Text style={S.heading}>Directions</Text>
      {linesOf(meal.instructions).map((v, i) => (
        <Text key={i} style={S.body}>
          {i + 1}. {v}
        </Text>
      ))}
      {!!nutrients.length && (
        <Text style={S.small}>
          Estimates per serving ·{" "}
          {nutrients
            .map(
              ([k, v]) =>
                k +
                " " +
                v +
                (k === "sodium" ? " mg" : k === "calories" ? " kcal" : " g"),
            )
            .join(" · ")}
        </Text>
      )}
    </Page>
  );
}
