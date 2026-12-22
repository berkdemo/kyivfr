import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { onReminderTap } from "../src/notify";
import { StoreProvider, useStore } from "../src/store";
import { GOLD, NAVY, useColors } from "../src/ui";

function Screens() {
  const { t } = useStore();
  const c = useColors();
  const router = useRouter();
  useEffect(
    () => onReminderTap((id) => router.push({ pathname: "/place/[id]", params: { id: String(id) } })),
    [router],
  );
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: NAVY },
          headerTintColor: GOLD,
          headerTitleStyle: { color: "#fff" },
          headerBackTitle: t("back"),
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="article/[id]" options={{ title: "" }} />
        <Stack.Screen name="place/[id]" options={{ title: "" }} />
        <Stack.Screen name="add-place" options={{ title: t("addPlace"), presentation: "modal" }} />
      </Stack>
    </>
  );
}

export default function Layout() {
  return (
    <StoreProvider>
      <Screens />
    </StoreProvider>
  );
}
