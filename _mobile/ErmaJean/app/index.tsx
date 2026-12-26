import { Redirect, router } from "expo-router";
import { useState, useEffect } from "react";
import { View, Text, Pressable, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import Storage from "@react-native-async-storage/async-storage";
import { S, C, Action, Logo } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { chef, rice } from "@/kitchen/visual";
export default function Index() {
  const { owner } = useBox(),
    [seen, set] = useState<boolean>();
  const { width, height, fontScale } = useWindowDimensions();
  useEffect(() => {
    void Storage.getItem("ej-welcome-v2")
      .then((v) => set(!!v))
      .catch(() => set(false));
  }, []);
  if (owner !== "guest" || seen) return <Redirect href="/(tabs)" />;
  if (seen === undefined) return null;
  const size = Math.min(63, width * 0.14, height * 0.067);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.oat }}>
      <View
        style={{
          flex: 1,
          maxWidth: 580,
          width: "100%",
          alignSelf: "center",
          paddingTop: 12,
        }}
      >
        <View style={{ marginLeft: 22 }}>
          <Logo />
        </View>
        <View style={{ flex: 1, overflow: "hidden" }}>
          <Image
            source={chef}
            style={{
              position: "absolute",
              right: "-9%",
              bottom: "28%",
              width: "74%",
              height: "67%",
            }}
            contentFit="contain"
            contentPosition="bottom"
          />
          <View style={{ paddingLeft: 22, paddingTop: 14 }}>
            <Text
              maxFontSizeMultiplier={1.1}
              style={[
                S.title,
                { fontSize: size, lineHeight: size, letterSpacing: -2 },
              ]}
            >
              We got{"\n"}food at{"\n"}home.
            </Text>
            <View
              style={{
                width: "42%",
                height: 5,
                backgroundColor: C.tomato,
                borderRadius: 5,
                transform: [{ rotate: "-3deg" }],
              }}
            />
            <Text
              maxFontSizeMultiplier={1.15}
              style={[
                S.body,
                { width: "42%", fontSize: 15, lineHeight: 20, marginTop: 12 },
              ]}
            >
              Turn what’s in your fridge into dinner.
            </Text>
          </View>
          {height > 740 && fontScale <= 1.1 && (
            <Text
              style={[
                S.body,
                {
                  position: "absolute",
                  top: 22,
                  right: 16,
                  transform: [{ rotate: "-7deg" }],
                  borderRadius: 38,
                  borderWidth: 1,
                  borderColor: C.ink,
                  padding: 12,
                  textAlign: "center",
                },
              ]}
            >
              We can work{"\n"}with this.
            </Text>
          )}
          <Image
            source={rice}
            style={{
              position: "absolute",
              bottom: 0,
              left: "-10%",
              width: "120%",
              height: "34%",
              borderTopLeftRadius: 100,
              borderTopRightRadius: 100,
            }}
          />
          <Text
            style={[
              S.heading,
              {
                fontSize: 19,
                backgroundColor: "#FAE4AC",
                position: "absolute",
                alignSelf: "center",
                bottom: 8,
                paddingHorizontal: 15,
                borderRadius: 16,
              },
            ]}
          >
            Your AI kitchen helper
          </Text>
        </View>
        <View style={{ paddingHorizontal: 20, paddingTop: 14 }}>
          <Action
            label="Let’s get dinner handled  →"
            onPress={() => {
              void Storage.setItem("ej-welcome-v2", "yes").catch(() => {});
              router.replace("/(tabs)");
            }}
          />
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/(auth)/sign-in")}
          >
            <Text
              style={[
                S.body,
                {
                  textDecorationLine: "underline",
                  textAlign: "center",
                  paddingVertical: 12,
                },
              ]}
            >
              I already have an account
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
