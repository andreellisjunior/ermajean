import { Text, View, Pressable } from "react-native";
import { Image } from "expo-image";
import { Bookmark, ChefHat, Check, Minus, Plus } from "lucide-react-native";
import { router } from "expo-router";
import { S, C } from "@/components/redesign/ui";
import { useBox } from "./provider";
import { artwork } from "./bridge";
import type { Meal } from "./offline";
export const chef = require("@/assets/redesign/ermajean.png");
export const portrait = require("@/assets/redesign/ermajean-portrait.png");
export const rice = require("@/assets/redesign/chicken-rice.png");
export const viewRecipe = (id: string) =>
  router.push({ pathname: "/recipe/[id]", params: { id } });
export const spread = { ...S.row, justifyContent: "space-between" as const };
export const minor = { ...S.heading, fontSize: 19, lineHeight: 23 };
export function Bust({ size = 56 }) {
  return (
    <Image
      source={portrait}
      style={{ height: size, width: size, borderRadius: size / 2 }}
    />
  );
}
export function Ribbon({
  children,
  large = false,
  sage = false,
}: {
  children: React.ReactNode;
  large?: boolean;
  sage?: boolean;
}) {
  return (
    <View
      style={[
        S.row,
        {
          borderRadius: 16,
          backgroundColor: sage ? C.sage : "#F7E7BC",
          paddingHorizontal: 12,
          paddingVertical: large ? 0 : 7,
        },
      ]}
    >
      {!large && <Bust size={46} />}
      <Text
        style={[
          large ? S.heading : S.body,
          {
            fontSize: large ? 20 : 15,
            lineHeight: large ? 24 : 20,
            flex: 1,
            paddingVertical: 6,
          },
        ]}
      >
        {children}
      </Text>
      {large && (
        <Image
          source={chef}
          contentFit="contain"
          contentPosition="bottom"
          style={{
            alignSelf: "flex-end",
            height: 106,
            width: 98,
            marginTop: -10,
          }}
        />
      )}
    </View>
  );
}
export function Stepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <View style={[S.row, { gap: 2, alignSelf: "flex-start" }]}>
      {[-1, 1].map((n) => (
        <View key={n} style={[S.row, { gap: 2 }]}>
          {n === 1 && (
            <Text
              style={[
                S.body,
                { minWidth: 32, textAlign: "center", fontWeight: "700" },
              ]}
            >
              {value}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={n === 1 ? "More servings" : "Fewer servings"}
            onPress={() => onChange(Math.min(100, Math.max(1, value + n)))}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: C.sage,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {n === 1 ? (
              <Plus size={19} color={C.ink} />
            ) : (
              <Minus size={19} color={C.ink} />
            )}
          </Pressable>
        </View>
      ))}
    </View>
  );
}
export function CheckBox({ checked }: { checked: boolean }) {
  return (
    <View
      style={{
        height: 22,
        width: 22,
        borderRadius: 5,
        borderWidth: 1.6,
        borderColor: C.green,
        backgroundColor: checked ? C.green : "transparent",
      }}
    >
      {checked && <Check size={18} color={C.white} />}
    </View>
  );
}
export function SaveStar({ id }: { id: string }) {
  const { home, update } = useBox(),
    star = home.favorites.includes(id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={star ? "Remove favorite" : "Add favorite"}
      hitSlop={5}
      style={{
        height: 36,
        width: 36,
        borderRadius: 18,
        backgroundColor: C.white,
        justifyContent: "center",
        alignItems: "center",
      }}
      onPress={() =>
        update({
          favorites: star
            ? home.favorites.filter((v) => v !== id)
            : [...home.favorites, id],
        })
      }
    >
      <Bookmark size={22} color={C.ink} fill={star ? C.ink : "transparent"} />
    </Pressable>
  );
}
export function DishImage({
  meal,
  height,
  width = "100%",
  badge = false,
}: {
  meal: Meal;
  height: number;
  width?: number | "100%";
  badge?: boolean;
}) {
  const { home } = useBox(),
    src = artwork(meal.id, home.photos);
  return (
    <View
      style={{
        height,
        width,
        borderRadius: 14,
        overflow: "hidden",
        backgroundColor: C.sage,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {src ? (
        <Image source={src} style={{ width: "100%", height: "100%" }} />
      ) : (
        <ChefHat size={30} color={C.green} />
      )}
      {badge && (
        <Text
          style={[
            S.small,
            {
              position: "absolute",
              left: 7,
              bottom: 7,
              fontSize: 11,
              fontWeight: "700",
              color: C.ink,
              backgroundColor: C.oat,
              paddingHorizontal: 8,
              borderRadius: 12,
            },
          ]}
        >
          {meal.id.startsWith("demo-")
            ? "Kitchen pick"
            : home.generated?.includes(meal.id)
              ? "✦ AI recipe"
              : "Your recipe"}
        </Text>
      )}
    </View>
  );
}
