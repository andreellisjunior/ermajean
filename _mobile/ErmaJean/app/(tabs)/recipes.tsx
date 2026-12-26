import { useState } from "react";
import {
  FlatList,
  View,
  Text,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { Search, Clock3, Heart } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useBox } from "@/kitchen/provider";
import { findRecipes } from "@/kitchen/household";
import { C, S, Title, Brand, Action, Field } from "@/components/redesign/ui";
import { Sheet } from "@/components/redesign/sheet";
import {
  DishImage,
  SaveStar,
  Ribbon,
  minor,
  viewRecipe,
} from "@/kitchen/visual";
export default function Library() {
  const { state, home } = useBox();
  const [q, search] = useState(""),
    [filter, set] = useState("All"),
    [add, open] = useState(false);
  const rows = findRecipes(state.book, home, q, filter === "Favorites").filter(
    (r) =>
      filter !== "Quick" ||
      (!/hour|hr|h\b/i.test(r.total_time) && parseInt(r.total_time) <= 30),
  );
  const { width, fontScale } = useWindowDimensions(),
    single = fontScale > 1.35;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: C.oat }}
    >
      <FlatList
        key={single ? "one" : "two"}
        data={rows}
        keyExtractor={(r) => r.id}
        numColumns={single ? 1 : 2}
        contentContainerStyle={{
          paddingHorizontal: 14,
          maxWidth: 640,
          width: "100%",
          alignSelf: "center",
          paddingBottom: 30,
        }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 10, padding: 6 }}>
            <Brand />
            <View>
              <Title>The keepers.</Title>
              <Text style={S.body}>Good dinners worth repeating.</Text>
            </View>
            <View>
              <Field
                value={q}
                onChangeText={search}
                placeholder="Search your recipes"
                accessibilityLabel="Search recipes"
                style={{ paddingLeft: 42 }}
              />
              <Search
                size={20}
                color={C.green}
                style={{ position: "absolute", left: 14, top: 15 }}
              />
            </View>
            <View style={[S.row, { gap: 6, flexWrap: "wrap" }]}>
              {["All", "Quick", "Favorites", "+ Add recipe"].map((t) => (
                <Pressable
                  key={t}
                  accessibilityRole="button"
                  accessibilityState={{ selected: t === filter }}
                  onPress={() => (t.startsWith("+") ? open(true) : set(t))}
                  style={{
                    borderRadius: 24,
                    backgroundColor:
                      t === filter
                        ? C.green
                        : t.startsWith("+")
                          ? C.tomato
                          : C.sage,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: width < 390 ? 7 : 9,
                    minHeight: 44,
                    justifyContent: "center",
                    flexGrow: 1,
                  }}
                >
                  {t === "Favorites" && (
                    <Heart
                      size={14}
                      color={filter === t ? C.white : C.ink}
                      fill={filter === t ? C.white : "none"}
                    />
                  )}
                  <Text
                    style={[
                      S.body,
                      {
                        textAlign: "center",
                        fontWeight: "700",
                        fontSize: 14,
                        color:
                          t === filter || t.startsWith("+") ? C.white : C.ink,
                      },
                    ]}
                  >
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={S.body}>No matches. Try a different filter.</Text>
        }
        renderItem={({ item }) => (
          <View
            style={{ flex: 1, maxWidth: single ? "100%" : "50%", padding: 6 }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => viewRecipe(item.id)}
              style={{ gap: 5 }}
            >
              <DishImage
                meal={item}
                height={single ? 190 : Math.min(170, width * 0.315)}
                badge
              />
              <Text style={[minor, { fontSize: 17, lineHeight: 20 }]}>
                {item.recipe_name}
              </Text>
              <View style={[S.row, { gap: 5 }]}>
                <Clock3 size={15} color={C.ink} />
                <Text style={S.small}>
                  {item.total_time === "Unknown"
                    ? "Time not set"
                    : item.total_time}
                </Text>
              </View>
            </Pressable>
            <View style={{ position: "absolute", right: 12, top: 12 }}>
              <SaveStar id={item.id} />
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={{ padding: 6 }}>
            <Ribbon>A good shortcut is worth keeping.</Ribbon>
          </View>
        }
      />
      <Sheet title="Add a recipe" visible={add} onClose={() => open(false)}>
        {[
          ["Find my dinner", "ingredients"],
          ["Import a recipe or scan", "import"],
          ["Type it in", "manual"],
        ].map(([label, mode]) => (
          <Action
            key={mode}
            secondary={mode !== "ingredients"}
            label={label}
            onPress={() => {
              open(false);
              router.push({ pathname: "/generate-modal", params: { mode } });
            }}
          />
        ))}
      </Sheet>
    </SafeAreaView>
  );
}
