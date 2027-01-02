import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
  cancelAnimation,
  useReducedMotion,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { ErmaJean } from "./ErmaJean";
import { S } from "./ui";

function Steam({ index }: { index: number }) {
  const reduced = useReducedMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    phase.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.linear }),
      -1,
    );
    return () => cancelAnimation(phase);
  }, [phase, reduced]);
  const motion = useAnimatedStyle(() => {
    if (reduced) return {};
    const t = (phase.value + index / 3) % 1;
    return {
      opacity: interpolate(t, [0, 0.35, 1], [0, 1, 0]),
      transform: [{ translateY: 3 - 18 * t }, { translateX: t * 3 }],
    };
  });
  return (
    <Animated.View
      style={[{ position: "absolute", left: 39 + 14 * index, top: 16 }, motion]}
    >
      <Svg width={14} height={25}>
        <Path
          d="M7 22 q-6 -5 0 -10 t0 -10"
          fill="none"
          stroke="#98501e"
          strokeWidth={4}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

export function RecipeCooking({
  weekly,
  alternate,
}: {
  weekly: boolean;
  alternate: boolean;
}) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLiveRegion="polite"
      style={{ alignItems: "center", paddingVertical: 36, gap: 14 }}
    >
      <View style={{ width: 212, height: 212, marginBottom: 12 }}>
        <View
          style={{
            flex: 1,
            borderRadius: 106,
            overflow: "hidden",
            backgroundColor: "#f8dfab",
          }}
        >
          <ErmaJean pose="cook" />
        </View>
        <View
          style={{
            position: "absolute",
            right: -12,
            bottom: -10,
            width: 120,
            height: 100,
          }}
        >
          {[0, 1, 2].map((i) => (
            <Steam key={i} index={i} />
          ))}
          <Svg
            width={120}
            height={100}
            stroke="#173e35"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <Path d="M22 65H9V58H22M98 65H111V58H98" />
            <Path
              fill="#ce4931"
              d="M20 53H100V74Q100 91 83 91H37Q20 91 20 74Z"
            />
            <Path fill="#f9ac45" d="M20 53Q28 41 60 41Q92 41 100 53Z" />
            <Path d="M54 36H66M60 36V41" />
            <Path stroke="#ffe1aa" d="M30 64V74Q30 81 37 81" />
          </Svg>
        </View>
      </View>
      <Text style={[S.heading, { textAlign: "center" }]}>
        {alternate
          ? "Cooking up seven more ideas…"
          : weekly
            ? "Cooking up your week…"
            : "Cooking up your recipe…"}
      </Text>
      <Text style={[S.body, { textAlign: "center", maxWidth: 292 }]}>
        {slow
          ? "Still cooking. Keep this open and I’ll show you as soon as it’s ready."
          : weekly
            ? "You’ll get seven meals to mix and match."
            : "I’ll put the ingredients and steps together for you."}
      </Text>
    </View>
  );
}
