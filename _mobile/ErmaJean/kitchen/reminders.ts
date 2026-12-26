import { AndroidImportance } from "expo-notifications";
import * as N from "expo-notifications";
import { Platform, Alert } from "react-native";
import type { Dish } from "./sync";
if (Platform.OS !== "web")
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldSetBadge: false,
    }),
  });
export async function cancel(id: string) {
  if (Platform.OS !== "web")
    await N.cancelScheduledNotificationAsync(id).catch(() => {});
}
export async function schedule(id: string, date: Date, body: string) {
  try {
    if (date.getTime() <= Date.now()) throw Error("Choose a future time.");
    if (Platform.OS === "web")
      throw Error("Open the mobile app for notifications.");
    if (Platform.OS === "android")
      await N.setNotificationChannelAsync("kitchen", {
        name: "Kitchen",
        importance: AndroidImportance.HIGH,
      });
    if (!(await N.requestPermissionsAsync()).granted)
      throw Error("Allow notifications in Settings for background alerts.");
    await cancel(id);
    await N.scheduleNotificationAsync({
      identifier: id,
      content: { title: "ErmaJean", body, sound: "default" },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: "kitchen",
      },
    });
    return true;
  } catch (e) {
    Alert.alert(
      "No notification scheduled",
      e instanceof Error ? e.message : "Check permissions.",
    );
    return false;
  }
}
export function alarms(owner: string, plan: Dish[]) {
  return plan
    .filter((d) => !d.slot || d.slot === "dinner")
    .flatMap((d) => [
      {
        id: "dinner:" + owner + ":" + d.date + ":" + d.id,
        date: new Date(d.date + "T17:00:00"),
        body: "Time to get dinner started.",
      },
      ...(d.batch && d.batch.actual !== 0
        ? [
            {
              id:
                "lunch:" +
                owner +
                ":" +
                d.date +
                ":" +
                d.id +
                ":" +
                d.batch.lunch,
              date: new Date(d.batch.lunch + "T08:00:00"),
              body: "Remember your packed lunch.",
            },
          ]
        : []),
    ]);
}
export async function prune(owner: string, plan: Dish[]) {
  if (Platform.OS === "web") return;
  const ids = new Set(alarms(owner, plan).map((a) => a.id));
  for (const n of await N.getAllScheduledNotificationsAsync())
    if (/^(dinner|lunch):/.test(n.identifier) && !ids.has(n.identifier))
      await cancel(n.identifier);
}
