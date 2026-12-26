import { FoodIcon, Rays, Marker } from "@/components/redesign/marks";
import { stepFoods } from "@/kitchen/ingredients";
import { useState, useEffect, useCallback, useRef } from "react";
import { Text, View, Alert, AppState, Switch, Pressable } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule as Voice,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import Storage from "@react-native-async-storage/async-storage";
import { Page, Title, S, Action, C } from "@/components/redesign/ui";
import { useBox } from "@/kitchen/provider";
import { Image } from "expo-image";
import { Sheet } from "@/components/redesign/sheet";
import { chef, spread } from "@/kitchen/visual";
import { linesOf, scaledLines } from "@/kitchen/kitchen";
import { Chip, Row, Input } from "@/kitchen/ui";
import { schedule, cancel } from "@/kitchen/reminders";
function Awake() {
  useKeepAwake();
  return null;
}
export default function Cook() {
  const [awake, keep] = useState(true),
    [show, open] = useState(false),
    [edit, adjust] = useState(false);
  const { id, serves } = useLocalSearchParams<{ id: string; serves: string }>();
  const { state, owner } = useBox();
  const dish = state.book.find((r) => r.id === id),
    steps = linesOf(dish?.instructions || "");
  const [index, go] = useState(0),
    [listening, listen] = useState(false),
    [minutes, type] = useState("6"),
    [end, set] = useState(0),
    [now, tick] = useState(Date.now);
  const key = "timer:" + owner + ":" + id,
    remaining = Math.max(0, Math.ceil((end - now) / 1000));
  const active = useRef(false);
  useEffect(() => {
    let mounted = true;
    void Storage.getItem(key).then((v) => {
      if (mounted && v) set(Number(v));
    });
    return () => {
      mounted = false;
    };
  }, [key]);
  useEffect(() => {
    if (!end || now >= end) return;
    const timer = setTimeout(() => tick(new Date().getTime()), 500);
    return () => clearTimeout(timer);
  }, [end, now]);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      function stop() {
        active.current = false;
        Voice.abort();
        listen(false);
        void Speech.stop();
      }
      const listener = AppState.addEventListener("change", (v) => {
        if (v === "active") active.current = true;
        else stop();
      });
      return () => {
        listener.remove();
        stop();
      };
    }, []),
  );
  async function timer() {
    if (end) {
      set(0);
      await Storage.removeItem(key);
      await cancel(key);
      return;
    }
    if (!/^\d+$/.test(minutes) || +minutes < 1 || +minutes > 600)
      return Alert.alert("Choose 1–600 minutes");
    const deadline = new Date().getTime() + 60000 * Number(minutes);
    tick(new Date().getTime());
    set(deadline);
    await Storage.setItem(key, String(deadline));
    await schedule(key, new Date(deadline), "Your cooking timer is up.");
  }
  function read(i: number) {
    Voice.abort();
    listen(false);
    void Speech.stop().then(() => {
      if (active.current) Speech.speak(steps[i], { rate: 0.92 });
    });
  }
  async function mic() {
    if (listening) {
      Voice.stop();
      return;
    }
    if (!(await Voice.requestPermissionsAsync()).granted)
      return Alert.alert(
        "Allow microphone and speech recognition to use commands.",
      );
    await Speech.stop();
    if (active.current)
      Voice.start({
        lang: "en-US",
        requiresOnDeviceRecognition: true,
        continuous: true,
        interimResults: false,
      });
  }
  useSpeechRecognitionEvent("start", () => listen(true));
  useSpeechRecognitionEvent("end", () => listen(false));
  useSpeechRecognitionEvent("error", (e) => {
    listen(false);
    if (active.current && !["aborted", "no-speech"].includes(e.error))
      Alert.alert(
        "Voice commands unavailable",
        "Check your on-device English speech settings. You can still tap through each step.",
      );
  });
  useSpeechRecognitionEvent("result", (e) => {
    if (!e.isFinal || !active.current) return;
    const text = e.results[0]?.transcript.toLowerCase() || "";
    if (/\bnext\b/.test(text)) go((i) => Math.min(i + 1, steps.length - 1));
    else if (/\b(back|previous)\b/.test(text)) go((i) => Math.max(0, i - 1));
    else if (/\b(read|repeat)\b/.test(text)) read(index);
    else if (/start timer/.test(text) && !end) void timer();
    else if (/stop listening/.test(text)) Voice.stop();
  });
  if (!dish)
    return (
      <Page back="Kitchen">
        <Text style={S.body}>Recipe unavailable</Text>
      </Page>
    );
  const count =
    Number.isInteger(+serves) && +serves > 0 && +serves <= 100
      ? +serves
      : parseInt(dish.servings);
  const items = scaledLines(dish, count),
    seconds = end ? remaining : Number(minutes || 0) * 60;
  const [first, ...rest] = steps[index].split(/(?<=[.!?])\s+/);
  const foods = stepFoods(items, steps[index]);
  const headings: Record<string, string[]> = {
    "demo-chicken": [
      "Get some color on that chicken.",
      "Bring it to a simmer.",
      "Cover and cook.",
      "Fold in the greens.",
    ],
    "demo-pasta": ["Start with the pasta.", "Bring it together."],
    "demo-bowl": ["Get the spinach ready.", "Time to toss."],
  };
  const headline = headings[id]?.[index];
  const done = index === steps.length - 1;
  return (
    <Page
      back="Recipe"
      footer={
        <View style={S.row}>
          <View style={{ flex: 1 }}>
            <Action
              secondary
              label="Previous"
              disabled={!index}
              onPress={() => go(index - 1)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Action
              label={done ? "Finish" : "Next step →"}
              onPress={() =>
                done
                  ? router.canGoBack()
                    ? router.back()
                    : router.replace("/(tabs)")
                  : go(index + 1)
              }
            />
          </View>
        </View>
      }
    >
      {awake && <Awake />}
      <View style={[S.row, { borderBottomWidth: 1, borderColor: C.line }]}>
        <View style={{ flex: 1, gap: 8, paddingBottom: 14 }}>
          <Title>Alright,{"\n"}let’s cook.</Title>
          <Text style={S.body}>
            Step {index + 1} of {steps.length}
          </Text>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: steps.length, now: index + 1 }}
            style={{ flexDirection: "row", alignItems: "center" }}
          >
            {steps.length > 10 ? (
              <View
                style={{
                  backgroundColor: C.sage,
                  borderRadius: 6,
                  height: 9,
                  flex: 1,
                }}
              >
                <View
                  style={{
                    backgroundColor: C.tomato,
                    height: 9,
                    width: ((index + 1) / steps.length) * 100 + "%",
                    borderRadius: 6,
                  }}
                />
              </View>
            ) : (
              steps.map((_, i) => (
                <View
                  key={i}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flex: i === steps.length - 1 ? 0 : 1,
                  }}
                >
                  <View
                    style={{
                      height: 16,
                      width: 16,
                      borderWidth: 1.6,
                      borderRadius: 9,
                      borderColor: i <= index ? C.tomato : "#BDBAA4",
                      backgroundColor: i <= index ? C.tomato : C.oat,
                    }}
                  />
                  {i !== steps.length - 1 && (
                    <View
                      style={{
                        height: 2,
                        flex: 1,
                        backgroundColor: i < index ? C.tomato : "#C8C4AD",
                      }}
                    />
                  )}
                </View>
              ))
            )}
          </View>
        </View>
        <View style={{ position: "absolute", right: "32%", top: 20 }}>
          <Rays flip color={C.green} size={23} />
        </View>
        <Image
          source={chef}
          style={{ width: "34%", height: 167, alignSelf: "flex-end" }}
          contentFit="contain"
          contentPosition="bottom"
        />
      </View>
      <Text
        style={[
          S.title,
          {
            fontSize: first.length > 65 ? 26 : 32,
            lineHeight: first.length > 65 ? 31 : 36,
          },
        ]}
      >
        {headline ?? first}
      </Text>
      {(headline || !!rest.length) && (
        <Text style={S.body}>{headline ? steps[index] : rest.join(" ")}</Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => open(true)}
        style={[
          spread,
          { backgroundColor: C.sage, padding: 12, borderRadius: 15 },
        ]}
      >
        <View style={[S.row, { flex: 1, gap: 10, flexWrap: "wrap" }]}>
          {foods.length ? (
            foods.map((name) => (
              <View key={name} style={[S.row, { gap: 4 }]}>
                <FoodIcon name={name} />
                <Text style={[S.body, { fontSize: 14 }]}>{name}</Text>
              </View>
            ))
          ) : (
            <Text style={S.body}>Ingredients · serves {count}</Text>
          )}
        </View>
        <Text style={S.small}>All {items.length} ›</Text>
      </Pressable>
      <View style={[S.card, { gap: 6, padding: 12 }]}>
        <Pressable
          disabled={!!end}
          accessibilityLabel="Set timer length"
          accessibilityRole="button"
          onPress={() => adjust(!edit)}
        >
          <Text
            style={[
              S.title,
              {
                textAlign: "center",
                fontSize: 48,
                lineHeight: 52,
                fontVariant: ["tabular-nums"],
              },
            ]}
          >
            {end && !remaining
              ? "Time’s up!"
              : String(Math.floor(seconds / 60)).padStart(2, "0") +
                ":" +
                String(seconds % 60).padStart(2, "0")}
          </Text>
        </Pressable>
        {!end && edit && (
          <Input
            label="Minutes"
            number
            value={minutes}
            onChange={(v) => type(v.replace(/[^0-9]/g, "").slice(0, 3))}
          />
        )}
        <Action
          label={end ? "Reset timer" : "▶︎  Start timer"}
          onPress={timer}
        />
        <View style={spread}>
          <Text style={S.body}>Keep screen awake</Text>
          <Switch
            accessibilityLabel="Keep screen awake"
            value={awake}
            onValueChange={keep}
            trackColor={{ true: C.green }}
          />
        </View>
      </View>
      <Row>
        <Chip label="Read aloud" onPress={() => read(index)} />
        <Chip
          active={listening}
          label={listening ? "Stop listening" : "Voice commands"}
          onPress={mic}
        />
      </Row>
      <View
        style={{
          gap: 6,
          padding: 12,
          backgroundColor: "#FBEDC7",
          borderRadius: 14,
        }}
      >
        <Marker>
          <Text style={[S.heading, { fontSize: 18 }]}>ErmaJean’s tip</Text>
        </Marker>
        <Text style={S.body}>
          Say “next”, “back”, “start timer” or “repeat”. Reading aloud pauses
          listening.
        </Text>
      </View>
      <Sheet
        title={"Ingredients · serves " + count}
        visible={show}
        onClose={() => open(false)}
      >
        {items.map((v, i) => (
          <Text key={i} style={S.body}>
            {v}
          </Text>
        ))}
      </Sheet>
    </Page>
  );
}
