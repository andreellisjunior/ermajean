import { View, useWindowDimensions } from "react-native";
import { Tabs } from "expo-router/js-tabs";
import {
  Home,
  BookOpen,
  CalendarDays,
  ShoppingBasket,
} from "lucide-react-native";
import { C } from "@/components/redesign/ui";
const destinations = [
  ["index", "Kitchen", Home],
  ["recipes", "Recipes", BookOpen],
  ["meal-plans", "Plan", CalendarDays],
  ["shop", "Shop", ShoppingBasket],
] as const;
export default function TabLayout() {
  const { fontScale } = useWindowDimensions();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.green,
        tabBarInactiveTintColor: C.ink,
        tabBarActiveBackgroundColor: "transparent",
        tabBarStyle: {
          backgroundColor: C.oat,
          borderTopColor: C.line,
          height: Math.max(84, 64 + fontScale * 14),
          paddingTop: 8,
          paddingBottom: 22,
        },
        tabBarItemStyle: { marginHorizontal: 4 },
        tabBarIconStyle: { marginBottom: 2 },
        tabBarLabelStyle: { fontFamily: "DMSans", fontSize: 12 },
      }}
    >
      {destinations.map(([name, title, Icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, focused }) => (
              <View
                style={{
                  width: 59,
                  height: 32,
                  borderRadius: 19,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: focused ? C.sage : "transparent",
                }}
              >
                <Icon
                  fill={focused && name === "index" ? color : "none"}
                  strokeWidth={focused ? 2.8 : 1.8}
                  color={color}
                  size={24}
                />
              </View>
            ),
          }}
        />
      ))}
      <Tabs.Screen name="generate" options={{ href: null }} />
    </Tabs>
  );
}
