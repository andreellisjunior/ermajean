import { ErmaJean } from "@/components/redesign/ErmaJean";
import { Shout, Swipe, Rays } from "@/components/redesign/marks";
import { View, Text, Pressable, useWindowDimensions } from "react-native";

import { router } from "expo-router";
import { Page, Title, S, C, Action } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { today } from "@/kitchen/ui";
import { DishImage, minor, spread, viewRecipe } from "@/kitchen/visual";
export default function Kitchen() {
  const { state, status, conflict } = useBox();
  const { width, fontScale } = useWindowDimensions();
  const tonight = state.book.find(
      (r) =>
        r.id ===
        state.plan.find(
          (p) => (p.slot ?? "dinner") === "dinner" && p.date === today(),
        )?.id,
    ),
    hero = tonight ?? state.book[0];
  return (
    <Page>
      <Shout>
        <Title>Hey, what’s{"\n"}for dinner?</Title>
      </Shout>
      <View
        style={{
          backgroundColor: C.sage,
          borderRadius: 17,
          padding: 13,
          minHeight: 135,
          justifyContent: "center",
        }}
      >
        <View style={{ position: "absolute", right: "36%", top: 2 }}>
          <Rays color="#638A55" flip size={20} />
        </View>
        <View
          style={{
            position: "absolute",
            width: "42%",
            height: 182,
            right: 0,
            bottom: 0,
          }}
        >
          <ErmaJean pose="kitchen" />
        </View>
        <View style={{ width: "62%", gap: 10 }}>
          <Text style={minor}>Got a few ingredients? I’ve got ideas.</Text>
          <Action
            label="Find my dinner →"
            onPress={() => router.push("/generate-modal")}
          />
        </View>
      </View>
      {conflict && (
        <Action
          secondary
          label="Review sync conflict"
          onPress={() => router.push("/profile")}
        />
      )}
      <View style={{ alignSelf: "flex-start", marginBottom: -6 }}>
        <Text style={S.heading}>
          {tonight ? "Tonight, handled." : "One for tonight."}
        </Text>
        <View style={{ width: "64%", marginTop: -5 }}>
          <Swipe color="#EDB641" />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => viewRecipe(hero.id)}
        style={{
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 16,
          boxShadow: "0px 3px 8px rgba(60,44,17,0.065)",
          backgroundColor: C.white,
        }}
      >
        <DishImage
          meal={hero}
          height={Math.min(192, width * 0.38)}
          badge
          hero
        />
        <View style={[spread, { padding: 10, flexWrap: "wrap" }]}>
          <View style={{ flex: 1, minWidth: 150 }}>
            <Text style={minor}>{hero.recipe_name}</Text>
            <Text style={S.small}>
              {hero.total_time} · Serves {hero.servings}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: C.tomato,
              paddingVertical: 9,
              paddingHorizontal: 13,
              borderRadius: 25,
            }}
          >
            <Text
              style={[
                S.body,
                { color: C.white, fontWeight: "700", fontSize: 14 },
              ]}
            >
              See recipe →
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={spread}>
        <Text style={minor}>Your keepers</Text>
        <Text
          accessibilityRole="link"
          style={S.body}
          onPress={() => router.push("/(tabs)/recipes")}
        >
          See all →
        </Text>
      </View>
      <View
        style={{
          flexDirection: fontScale > 1.25 || width < 365 ? "column" : "row",
          gap: 9,
        }}
      >
        {state.book
          .filter((r) => r.id !== hero.id)
          .slice(0, 2)
          .map((r) => (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              onPress={() => viewRecipe(r.id)}
              style={[
                S.row,
                {
                  flexGrow: 1,
                  flexBasis: 0,
                  minHeight: 67,
                  gap: 6,
                  backgroundColor: C.white,
                  borderWidth: 1,
                  borderRadius: 14,
                  borderColor: C.line,
                  padding: 4,
                },
              ]}
            >
              <DishImage meal={r} height={58} width={56} />
              <View style={{ flex: 1 }}>
                <Text
                  style={[minor, { fontSize: 14, lineHeight: 16 }]}
                  numberOfLines={3}
                >
                  {r.recipe_name}
                </Text>
                <Text style={S.small}>
                  {r.total_time === "Unknown" ? "Saved" : r.total_time}
                </Text>
              </View>
            </Pressable>
          ))}
      </View>
      <Action
        secondary
        label="Import a recipe"
        onPress={() => router.push("/generate-modal?mode=import")}
      />
      <Text style={S.small} onPress={() => router.push("/profile")}>
        {status}
      </Text>
    </Page>
  );
}
