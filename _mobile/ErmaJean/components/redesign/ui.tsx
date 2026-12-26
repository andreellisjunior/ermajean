import { artwork } from "@/kitchen/bridge";
import Svg, { Path, Circle } from "react-native-svg";
import React from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  TextInputProps,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, ChefHat, UserRound } from "lucide-react-native";
import { Haptic } from "@/utils/haptics";
import type { Meal } from "@/kitchen/offline";
export const C = {
  oat: "#FCF9F0",
  green: "#244638",
  ink: "#123B33",
  tomato: "#BB432D",
  sage: "#DEE6D8",
  butter: "#EADBA7",
  muted: "#62716A",
  line: "#DDDCCF",
  white: "#FFFEF9",
};
export const S = StyleSheet.create({
  body: { fontFamily: "DMSans", fontSize: 16, lineHeight: 24, color: C.ink },
  title: {
    fontFamily: "Fraunces",
    fontWeight: "900",
    fontSize: 39,
    lineHeight: 40,
    letterSpacing: -1.7,
    color: C.ink,
  },
  heading: {
    fontFamily: "Fraunces",
    fontWeight: "800",
    fontSize: 25,
    lineHeight: 29,
    letterSpacing: -0.6,
    color: C.ink,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  card: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    backgroundColor: C.white,
    padding: 16,
    gap: 10,
  },
  input: {
    fontFamily: "DMSans",
    fontSize: 16,
    color: C.ink,
    borderColor: C.line,
    borderWidth: 1,
    borderRadius: 24,
    minHeight: 50,
    paddingHorizontal: 18,
    backgroundColor: C.white,
  },
  small: { fontFamily: "DMSans", fontSize: 13, color: C.muted, lineHeight: 19 },
});
export function Page({
  children,
  back,
  header = true,
  footer,
  tools,
}: {
  children: React.ReactNode;
  back?: string;
  header?: boolean;
  footer?: React.ReactNode;
  tools?: React.ReactNode;
}) {
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: C.oat }}
      edges={
        header && !back
          ? ["top", "left", "right"]
          : ["top", "left", "right", "bottom"]
      }
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 6,
            paddingBottom: 36,
            gap: 12,
            maxWidth: 620,
            width: "100%",
            alignSelf: "center",
          }}
        >
          {back ? (
            <View style={[S.row, { justifyContent: "space-between" }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/(tabs)")
                }
                style={[S.row, { minHeight: 48 }]}
              >
                <ArrowLeft color={C.ink} />
                <Text style={S.body}>{back}</Text>
              </Pressable>
              {tools}
            </View>
          ) : header ? (
            <Brand tools={tools} />
          ) : null}
          {children}
        </ScrollView>
        {footer && (
          <View
            style={{
              paddingHorizontal: 20,
              paddingVertical: 8,
              borderTopWidth: 1,
              borderColor: C.line,
              gap: 6,
            }}
          >
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Logo() {
  return (
    <View style={{ alignSelf: "flex-start" }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Text
          style={[
            S.heading,
            { fontSize: 30, lineHeight: 34, letterSpacing: -1.5 },
          ]}
        >
          ermajean
        </Text>
        <Svg width={25} height={27} viewBox="0 0 26 28">
          <Circle cx={13} cy={16} r={10} fill={C.tomato} />
          <Path
            d="M13 10 Q10 7 5 7 L10 11 7 14 14 12 20 14 17 10 21 6 15 8 14 2 12 3Z"
            fill={C.green}
          />
          <Path
            d="M7 16L8 14"
            stroke="white"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </View>
      <Svg
        height={6}
        width={84}
        style={{ alignSelf: "flex-end", marginTop: -4 }}
      >
        <Path
          d="M2 5 Q36 0 81 2"
          stroke={C.tomato}
          strokeWidth={2.6}
          fill="none"
        />
      </Svg>
      <Text
        style={[
          S.small,
          {
            fontSize: 8,
            lineHeight: 12,
            fontWeight: "800",
            letterSpacing: 1.65,
            color: C.ink,
          },
        ]}
      >
        GOOD FOOD. REAL LIFE.
      </Text>
    </View>
  );
}
export function Brand({ tools }: { tools?: React.ReactNode }) {
  return (
    <View style={[S.row, { justifyContent: "space-between" }]}>
      <Logo />
      {tools}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Your profile"
        onPress={() => router.push("/profile")}
        style={{
          height: 48,
          width: 48,
          borderRadius: 25,
          backgroundColor: C.sage,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <UserRound color={C.ink} size={22} />
      </Pressable>
    </View>
  );
}
export function Title({ children }: { children: React.ReactNode }) {
  return (
    <Text accessibilityRole="header" style={S.title}>
      {children}
    </Text>
  );
}
export function Action({
  label,
  onPress,
  secondary = false,
  green = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  green?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        Haptic.buttonPress();
        onPress();
      }}
      style={{
        minHeight: 48,
        borderRadius: 28,
        backgroundColor: secondary ? "transparent" : green ? C.green : C.tomato,
        borderWidth: 1,
        borderColor: secondary || green ? C.green : C.tomato,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 20,
        paddingVertical: 10,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text
        style={[
          S.body,
          { fontWeight: "700", color: secondary ? C.ink : C.white },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Field(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={C.muted}
      {...props}
      style={[
        S.input,
        props.multiline
          ? { minHeight: 100, paddingTop: 14, textAlignVertical: "top" }
          : null,
        props.style,
      ]}
    />
  );
}
export function Tip({ children }: { children: React.ReactNode }) {
  return (
    <View
      style={[
        S.row,
        { backgroundColor: C.butter, borderRadius: 18, padding: 12 },
      ]}
    >
      <Image
        source={require("@/assets/redesign/ermajean-portrait.png")}
        style={{ height: 59, width: 59, borderRadius: 30 }}
        contentFit="contain"
      />
      <View style={{ flex: 1 }}>
        <Text style={[S.heading, { fontSize: 18 }]}>ErmaJean’s tip</Text>
        <Text style={S.body}>{children}</Text>
      </View>
    </View>
  );
}
export function Status({
  loading,
  error,
  onRetry,
}: {
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading)
    return (
      <ActivityIndicator
        accessibilityLabel="Loading your kitchen"
        color={C.green}
        style={{ padding: 24 }}
      />
    );
  if (error)
    return (
      <View style={S.card}>
        <Text accessibilityRole="alert" style={S.body}>
          {error}
        </Text>
        <Action label="Try again" secondary onPress={onRetry} />
      </View>
    );
  return null;
}
export function RecipeCard({
  recipe,
  compact = false,
  photos = {},
}: {
  recipe: Meal;
  photos?: Record<string, string>;
  compact?: boolean;
}) {
  const image = artwork(recipe.id, photos);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/recipe/${recipe.id}`)}
      style={{ flex: 1, gap: 7 }}
    >
      {image ? (
        <Image
          source={typeof image === "string" ? { uri: image } : image}
          style={{ height: compact ? 112 : 210, borderRadius: 16 }}
          contentFit="cover"
        />
      ) : (
        <View
          style={{
            height: compact ? 112 : 180,
            borderRadius: 16,
            backgroundColor: C.sage,
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <ChefHat size={42} color={C.green} />
          <Text style={S.small}>Your recipe</Text>
        </View>
      )}
      <Text style={[S.heading, { fontSize: compact ? 19 : 25 }]}>
        {recipe.recipe_name}
      </Text>
      <Text style={S.small}>
        {recipe.total_time} · Serves {recipe.servings}
      </Text>
      {!compact && (
        <View style={S.row}>
          <Text style={[S.body, { color: C.tomato, fontWeight: "700" }]}>
            See recipe
          </Text>
          <ArrowRight color={C.tomato} size={18} />
        </View>
      )}
    </Pressable>
  );
}
