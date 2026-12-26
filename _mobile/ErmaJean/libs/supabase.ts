import { Platform } from "react-native";
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => {
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string) => {
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string) => {
    return SecureStore.deleteItemAsync(key);
  },
};

// Use dedicated fields so a legacy .env cannot silently target the retired project.
const supabaseUrl = process.env.EXPO_PUBLIC_KITCHEN_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_KITCHEN_PUBLISHABLE_KEY;
export const configured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = createClient(
  supabaseUrl || "https://unconfigured.invalid",
  supabaseAnonKey || "disabled",
  {
    auth: {
      storage:
        Platform.OS === "web"
          ? typeof window !== "undefined"
            ? AsyncStorage
            : undefined
          : ExpoSecureStoreAdapter,
      flowType: "pkce",
      autoRefreshToken: true,
      persistSession: Platform.OS !== "web" || typeof window !== "undefined",
      detectSessionInUrl: false,
    },
  },
);
