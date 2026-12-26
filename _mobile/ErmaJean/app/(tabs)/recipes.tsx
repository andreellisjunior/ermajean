import { useState } from "react";
import { FlatList, View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useBox } from "@/kitchen/provider";
import { findRecipes } from "@/kitchen/household";
import {
  C,
  S,
  Title,
  Brand,
  Action,
  RecipeCard,
  Field,
} from "@/components/redesign/ui";
import { Chip, Row } from "@/kitchen/ui";
export default function Library() {
  const { state, home } = useBox();
  const [q, search] = useState(""),
    [stars, favorite] = useState(false),
    [quick, fast] = useState(false);
  const rows = findRecipes(state.book, home, q, stars).filter(
    (r) =>
      !quick ||
      (!/hour|hr|h\b/i.test(r.total_time) && parseInt(r.total_time) <= 30),
  );
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: C.oat }}
    >
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        numColumns={2}
        contentContainerStyle={{
          padding: 16,
          maxWidth: 640,
          width: "100%",
          alignSelf: "center",
          paddingBottom: 48,
        }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 15, padding: 6, marginBottom: 10 }}>
            <Brand />
            <Title>Your keepers</Title>
            <Field
              value={q}
              onChangeText={search}
              placeholder="Name, ingredient or tag"
              accessibilityLabel="Search recipes"
            />
            <Row>
              <Chip
                label="Favorites"
                active={stars}
                onPress={() => favorite(!stars)}
              />
              <Chip
                label="30 min or less"
                active={quick}
                onPress={() => fast(!quick)}
              />
            </Row>
            <Action
              label="Create a recipe"
              onPress={() => router.push("/generate-modal")}
            />
            <Row>
              <Chip
                label="Import or scan"
                onPress={() => router.push("/generate-modal?mode=import")}
              />
              <Chip
                label="Type it in"
                onPress={() => router.push("/generate-modal?mode=manual")}
              />
            </Row>
          </View>
        }
        ListEmptyComponent={
          <Text style={S.body}>No matches. Try a different filter.</Text>
        }
        renderItem={({ item }) => (
          <View style={{ flex: 1, maxWidth: "50%", padding: 6 }}>
            <RecipeCard recipe={item} compact photos={home.photos} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}
