import { useState, useEffect, useCallback, useRef } from "react";
import { Text, View, Alert, AppState } from "react-native";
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
import { linesOf } from "@/kitchen/kitchen";
import { Chip, Row, Input } from "@/kitchen/ui";
import { schedule, cancel } from "@/kitchen/reminders";
export default function Cook() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, owner } = useBox();
  const dish = state.book.find((r) => r.id === id),
    steps = linesOf(dish?.instructions || "");
  const [index, go] = useState(0),
    [listening, listen] = useState(false),
    [minutes, type] = useState("5"),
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
  return (
    <Page back="Recipe">
      <Text style={S.heading}>{dish.recipe_name}</Text>
      <View style={{ backgroundColor: C.sage, height: 8, borderRadius: 5 }}>
        <View
          style={{
            backgroundColor: C.green,
            height: 8,
            borderRadius: 5,
            width: ((index + 1) / steps.length) * 100 + "%",
          }}
        />
      </View>
      <Text style={S.small}>
        STEP {index + 1} OF {steps.length} · SCREEN STAYS ON
      </Text>
      <Title>{steps[index]}</Title>
      <Action
        label={index === steps.length - 1 ? "Finish cooking" : "Next step →"}
        onPress={() =>
          index === steps.length - 1
            ? router.canGoBack()
              ? router.back()
              : router.replace("/(tabs)")
            : go(index + 1)
        }
      />
      <Row>
        {index > 0 && <Chip label="Back" onPress={() => go(index - 1)} />}
        <Chip label="Read aloud" onPress={() => read(index)} />
        <Chip
          active={listening}
          label={listening ? "Stop listening" : "Voice commands"}
          onPress={mic}
        />
      </Row>
      <Text style={S.small}>
        Say “next”, “back”, “start timer” or “repeat”. Reading aloud pauses
        listening.
      </Text>
      <View style={S.card}>
        {end ? (
          <Text style={S.heading}>
            {remaining
              ? Math.floor(remaining / 60) +
                ":" +
                String(remaining % 60).padStart(2, "0")
              : "Time’s up!"}
          </Text>
        ) : (
          <Input number label="Minutes" value={minutes} onChange={type} />
        )}
        <Action
          secondary
          label={end ? "Reset timer" : "Start timer"}
          onPress={timer}
        />
      </View>
      <Text style={S.heading}>Ingredients</Text>
      {linesOf(dish.ingredients).map((v, i) => (
        <Text style={S.body} key={i}>
          {v}
        </Text>
      ))}
    </Page>
  );
}
