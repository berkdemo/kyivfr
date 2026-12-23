import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { COUNTRIES } from "./countries";
import type { FollowedPlace, Lang } from "./types";

/** The Worker in worker/push.js. */
const SERVER = "https://kyiv-frontline-push.berkecankelleci.workers.dev";
const KEPT = "push-v1";

/** Set by `npx eas init`. Without it the app falls back to reminders kept on the phone. */
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;
export const pushAvailable = !!projectId && Platform.OS !== "web";

let checked = false;

/**
 * Tells the server which places need notifications. Returns true when the server has
 * the current list and is running, so that the phone must not schedule its own.
 */
export async function syncPush(places: FollowedPlace[], lang: Lang, nameOf: (p: FollowedPlace) => string): Promise<boolean> {
  if (!pushAvailable) return false;
  const wanted = places.flatMap((p) => {
    const region = COUNTRIES[p.country]?.outages?.region(p);
    if (!region || !p.group || (p.remind == null && !p.changes)) return [];
    return {
      id: p.id,
      area: `${p.country}:${region}`,
      group: p.group,
      name: nameOf(p),
      lead: p.remind,
      changes: !!p.changes,
    };
  });
  const list = JSON.stringify({ lang, places: wanted });
  const kept = await AsyncStorage.getItem(KEPT);
  if (!wanted.length && !kept) return false;
  // Once per start the list is sent again, in case the server lost this phone.
  if (kept === list && checked) return true;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 15000);
    const res = await fetch(SERVER + "/device", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, lang, places: wanted }),
      signal: abort.signal,
    }).finally(() => clearTimeout(timer));
    if (!res.ok) throw new Error("Push server answered " + res.status);
    const { lastRun } = (await res.json()) as { lastRun: number };
    checked = true;
    if (!wanted.length) {
      await AsyncStorage.removeItem(KEPT);
      return false;
    }
    await AsyncStorage.setItem(KEPT, list);
    // Registered, but nobody is sending: the phone has to remind on its own.
    if (Date.now() - lastRun > 600000) {
      checked = false;
      return false;
    }
    return true;
  } catch (e) {
    console.warn("Push registration failed", e);
    // Offline. The server still has this list from an earlier start.
    return kept === list;
  }
}
