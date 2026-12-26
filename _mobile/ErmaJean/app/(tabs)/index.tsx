import { View, Text } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Page,
  Title,
  C,
  S,
  Action,
  RecipeCard,
} from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { today, Row, Chip } from "@/kitchen/ui";
export default function Kitchen() {
  const { state, home, status, conflict, sync } = useBox();
  const recipes = state.book,
    tonight = recipes.find(
      (r) => r.id === state.plan.find((m) => m.date === today())?.id,
    );
  const featured = tonight ?? recipes[0];
  return (
    <Page>
      <Title>Hey, what’s{"\n"}for dinner?</Title>
      <View
        style={{
          backgroundColor: C.sage,
          borderRadius: 20,
          padding: 18,
          minHeight: 170,
          overflow: "hidden",
        }}
      >
        <View style={{ width: "68%", gap: 18, zIndex: 1 }}>
          <Text style={[S.heading, { fontSize: 23 }]}>
            Got a few ingredients? I’ve got ideas.
          </Text>
          <Action
            label="Find my dinner →"
            onPress={() => router.push("/generate-modal")}
          />
        </View>
        <Image
          source={require("@/assets/redesign/ermajean.png")}
          style={{
            position: "absolute",
            right: -18,
            bottom: 0,
            width: 155,
            height: 190,
          }}
          contentFit="contain"
        />
      </View>
      <Row>
        <Chip
          label="Import a recipe"
          onPress={() => router.push("/generate-modal?mode=import")}
        />
        <Chip
          label="Plan my week"
          onPress={() => router.push("/(tabs)/meal-plans")}
        />
      </Row>
      <Text style={S.small} onPress={() => sync()}>
        {status} · {home.people} at dinner
      </Text>
      {conflict && (
        <Action
          label="Review sync conflict"
          onPress={() => router.push("/profile")}
        />
      )}
      <Text style={S.heading}>
        {tonight ? "Tonight, handled." : "One for tonight"}
      </Text>

      {featured ? (
        <RecipeCard recipe={featured} photos={home.photos} />
      ) : !featured ? (
        <View style={S.card}>
          <Text style={S.body}>
            Your next good dinner starts with what you have. Find an idea or add
            a recipe you already love.
          </Text>
          <Action
            label="Add your first keeper"
            secondary
            onPress={() => router.push("/(tabs)/recipes")}
          />
        </View>
      ) : null}
      <View style={[S.row, { justifyContent: "space-between" }]}>
        <Text style={S.heading}>Your keepers</Text>
        <Text
          accessibilityRole="link"
          onPress={() => router.push("/(tabs)/recipes")}
          style={S.body}
        >
          See all →
        </Text>
      </View>
      <View style={[S.row, { alignItems: "flex-start" }]}>
        {recipes
          .filter((r) => r !== featured)
          .slice(0, 2)
          .map((recipe) => (
            <RecipeCard
              photos={home.photos}
              compact
              key={recipe.id}
              recipe={recipe}
            />
          ))}
      </View>
    </Page>
  );
}
