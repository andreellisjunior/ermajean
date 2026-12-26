import { supabase, configured } from "@/libs/supabase";
import { randomUUID } from "expo-crypto";
import { billingFor } from "./offers";
import { Platform } from "react-native";
import type { Meal } from "./offline";
import { sourcePhoto } from "./recipe-import";
import { File, Paths, Directory } from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";
export async function request<T>(
  body: unknown,
  path = "local-kitchen",
): Promise<T> {
  const local = __DEV__ && process.env.EXPO_PUBLIC_LOCAL_KITCHEN === "enabled";
  const origin = local
    ? "http://127.0.0.1:49431"
    : "https://ermajean.lovable.app";
  const session =
    !local && configured && path === "local-kitchen"
      ? (await supabase.auth.getSession()).data.session
      : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (local) headers.Origin = origin;
  else if (path === "local-kitchen") {
    if (!session) throw Error("Sign in to use ErmaJean’s recipe tools.");
    headers.Authorization = "Bearer " + session.access_token;
    headers["Idempotency-Key"] = randomUUID();
    path = "public/kitchen";
  } else if (path !== "recipe-import") throw Error("Unknown kitchen tool.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const res = await fetch(origin + "/api/" + path, {
      method: "POST",
      headers,
      redirect: "error",
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json();
    if (
      session &&
      res.status === 429 &&
      [
        "recipe_limit_reached",
        "image_limit_reached",
        "weekly_meal_plan",
      ].includes(data.placement)
    ) {
      await billingFor(session.user.id)
        ?.present(data.placement)
        .catch(() => {});
    }
    if (!res.ok) throw Error(data.error || "Kitchen service unavailable.");
    return data;
  } catch (e) {
    if (e instanceof TypeError)
      throw Error(
        "Kitchen service unavailable. You can still enter a recipe by hand.",
      );
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
const pictures: Record<string, number> = {
  "demo-chicken": require("../assets/redesign/chicken-rice.png"),
  "demo-pasta": require("../assets/redesign/chicken-pasta.png"),
  "demo-bowl": require("../assets/redesign/chickpea-bowl.png"),
};
export function artwork(id: string, photos: Record<string, string>) {
  const uri = photos[id];
  return (
    pictures[id] ||
    sourcePhoto(uri) ||
    (uri?.startsWith("file://") || uri?.startsWith("data:image/")
      ? uri
      : undefined)
  );
}
const jobs = new Map<string, Promise<string | undefined>>();
export function photoJob(dish: Meal, owner: string, create: boolean) {
  const key = owner + ":" + dish.id;
  const existing = jobs.get(key);
  if (existing) return existing;
  const job = performJob(dish, owner, create).finally(() => jobs.delete(key));
  jobs.set(key, job);
  return job;
}
async function performJob(dish: Meal, owner: string, create: boolean) {
  const marker = "ej-photo:" + owner + ":" + dish.id;
  if (!create && owner === "guest" && !(await AsyncStorage.getItem(marker)))
    return;
  if (create) await AsyncStorage.setItem(marker, "pending");
  for (let i = 0; i < 50; i++) {
    const result = await request<{
      url?: string;
      pending?: boolean;
      retry?: boolean;
    }>({
      id: dish.id,
      name: dish.recipe_name,
      ingredients: dish.ingredients,
      action: create ? (i ? "poll" : "create") : "lookup",
    });
    if (result.url) {
      const url = result.url,
        parts = url.match(/^data:image\/(png|webp);base64,(.+)$/);
      if (!parts) throw Error("Unexpected image format");
      if (Platform.OS === "web")
        throw Error("Open the native app to store a photo.");
      const folder = new Directory(Paths.document, "kitchen", owner);
      folder.create({ idempotent: true, intermediates: true });
      const file = new File(folder, dish.id + "." + parts[1]);
      file.write(parts[2], { encoding: "base64" });
      await AsyncStorage.removeItem(marker);
      return file.uri;
    }
    if (!result.pending) {
      await AsyncStorage.removeItem(marker);
      if (result.retry) throw Error("Muse failed. Tap to try the backup.");
      return;
    }
    await new Promise((r) => setTimeout(r, 4000));
  }
  throw Error("Photo still pending. Reopen this recipe to check.");
}
