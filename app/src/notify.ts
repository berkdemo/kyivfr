import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { translate } from "./i18n";
import type { Reminder } from "./schedule";
import { clock } from "./time";
import type { Lang } from "./types";

const CHANNEL = "outages";
const supported = Platform.OS !== "web";

if (supported)
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

export async function askPermission(): Promise<boolean> {
  if (!supported) return true;
  if (Platform.OS === "android")
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Power outages",
      importance: Notifications.AndroidImportance.HIGH,
    });
  return (await Notifications.requestPermissionsAsync()).granted;
}

let queue: Promise<unknown> = Promise.resolve();

/** Replaces every pending reminder. Calls run one at a time so that they cannot interleave. */
export function replaceReminders(
  list: Reminder[],
  lang: Lang,
  describe: (id: number) => { name: string; timeZone?: string } | undefined,
): Promise<unknown> {
  if (!supported) return Promise.resolve();
  const run = async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of list) {
      const place = describe(r.placeId);
      if (!place) continue;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: place.name,
          body: `${translate(lang, r.change === "off" ? "noteOff" : "noteOn")} ${clock(r.when, place.timeZone)}`,
          sound: true,
          data: { placeId: r.placeId },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: r.at,
          channelId: CHANNEL,
        },
      });
    }
  };
  queue = queue.then(run, run).catch((e) => console.warn("Reminders were not updated", e));
  return queue;
}

/** Calls `open` with the place whose reminder was tapped. */
export function onReminderTap(open: (placeId: number) => void): () => void {
  if (!supported) return () => {};
  const handle = (response: Notifications.NotificationResponse | null) => {
    const id = response?.notification.request.content.data?.placeId;
    if (typeof id === "number") open(id);
  };
  // The tap that started the app came before the listener.
  handle(Notifications.getLastNotificationResponse());
  Notifications.clearLastNotificationResponse();
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}
