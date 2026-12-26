import { PantryArt, Rays, handwritten } from "@/components/redesign/marks";
import { Text, View, Pressable, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import {
  Bookmark,
  Heart,
  Sparkles,
  Sprout,
  Check,
  Minus,
  Plus,
} from "lucide-react-native";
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
  reverse = false,
}: {
  children: React.ReactNode;
  large?: boolean;
  sage?: boolean;
  reverse?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  if (large)
    return (
      <View
        style={[
          S.row,
          {
            flexDirection: reverse ? "row-reverse" : "row",
            backgroundColor: "#F8E8B8",
            paddingHorizontal: 14,
            borderRadius: 18,
            marginTop: 9,
          },
        ]}
      >
        <View
          style={{
            flex: 1,
            transform: [{ rotate: reverse ? "2deg" : "-2deg" }],
            paddingVertical: 10,
          }}
        >
          <Text style={[handwritten, { fontSize: 22, lineHeight: 26 }]}>
            {children}
          </Text>
          <Text
            style={[
              handwritten,
              {
                fontSize: 16,
                lineHeight: 21,
                textAlign: "right",
                color: "#925128",
              },
            ]}
          >
            — ErmaJean ♡
          </Text>
        </View>
        <View style={{ alignSelf: "flex-end", marginTop: -15 }}>
          <Image
            source={chef}
            contentFit="contain"
            contentPosition="bottom"
            style={{
              width: 104,
              height: 124,
              transform: [{ scaleX: reverse ? -1 : 1 }],
            }}
          />
          <View
            style={{
              position: "absolute",
              top: 25,
              [reverse ? "right" : "left"]: -8,
            }}
          >
            <Rays flip={!reverse} size={22} color={C.green} />
          </View>
        </View>
      </View>
    );
  return (
    <View
      style={[
        S.row,
        {
          backgroundColor: sage ? C.sage : "#F9E8B9",
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: 16,
        },
      ]}
    >
      <Bust size={sage ? 58 : 49} />
      <View style={{ flex: 1 }}>
        {sage && <Text style={minor}>ErmaJean’s tip</Text>}
        <Text
          style={
            sage || fontScale > 1.3
              ? S.body
              : [handwritten, { fontSize: 19, lineHeight: 24 }]
          }
        >
          {children}
        </Text>
      </View>
    </View>
  );
}
export function Source({ meal }: { meal: Meal }) {
  const { home } = useBox(),
    pick = meal.id.startsWith("demo-"),
    ai = home.generated?.includes(meal.id),
    Icon = pick ? Sprout : ai ? Sparkles : Heart;
  return (
    <View
      style={[
        S.row,
        {
          gap: 4,
          borderRadius: 14,
          backgroundColor: pick ? "#F6EAC5" : ai ? "#FCE5B1" : C.oat,
          paddingHorizontal: 9,
          paddingVertical: 3,
        },
      ]}
    >
      <Icon
        size={13}
        strokeWidth={2.3}
        color={pick ? C.green : C.tomato}
        fill={pick ? "transparent" : C.tomato}
      />
      <Text
        style={[
          S.small,
          { fontSize: 11, fontWeight: "700", lineHeight: 16, color: C.ink },
        ]}
      >
        {pick ? "Kitchen pick" : ai ? "AI recipe" : "Your recipe"}
      </Text>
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
  hero = false,
}: {
  meal: Meal;
  height: number;
  width?: number | "100%";
  badge?: boolean;
  hero?: boolean;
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
        backgroundColor: src ? C.sage : "#F7DBAB",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {src ? (
        <Image source={src} style={{ width: "100%", height: "100%" }} />
      ) : (
        <PantryArt
          size={Math.min(
            height * 0.87,
            typeof width === "number" ? width * 0.69 : 128,
          )}
          title={meal.recipe_name}
        />
      )}
      {badge && (
        <View
          style={{
            position: "absolute",
            ...(hero ? { top: 10, right: 10 } : { bottom: 7, left: 7 }),
          }}
        >
          <Source meal={meal} />
        </View>
      )}
    </View>
  );
}
