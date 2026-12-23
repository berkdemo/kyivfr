import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { useStore } from "../../src/store";
import { NAVY, useColors } from "../../src/ui";

const icon =
  (name: ComponentProps<typeof Ionicons>["name"]) =>
  ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;

export default function TabLayout() {
  const { t } = useStore();
  const c = useColors();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: NAVY },
        headerTitleStyle: { color: "#fff", fontWeight: "700" },
        headerTitleAlign: "center",
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.grey,
        tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.rule },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t("today"), headerTitle: "The Kyiv Frontline", tabBarIcon: icon("newspaper-outline") }}
      />
      <Tabs.Screen name="live" options={{ title: t("live"), tabBarIcon: icon("radio-outline") }} />
      <Tabs.Screen name="places" options={{ title: t("myPlaces"), tabBarIcon: icon("location-outline") }} />
      <Tabs.Screen name="settings" options={{ title: t("settings"), tabBarIcon: icon("settings-outline") }} />
    </Tabs>
  );
}
