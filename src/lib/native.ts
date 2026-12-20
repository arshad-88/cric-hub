import { Capacitor } from "@capacitor/core";

/**
 * Native (Capacitor) bootstrap — no-op on the web.
 * Registers FCM push when running inside the Android app; the token is
 * stored through the same push-subscription mutation shape the web uses
 * once a Firebase project (google-services.json) is added. Until then this
 * safely does nothing beyond splash/status-bar setup.
 */
export async function initNative(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: "#0f172a" });
  } catch {
    /* status bar is cosmetic */
  }
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide();
  } catch {
    /* splash auto-hides */
  }
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive === "granted") {
      await PushNotifications.register();
      PushNotifications.addListener("registration", (token) => {
        // Persisted for the future FCM sender; see PLAY-STORE.md.
        try {
          localStorage.setItem("cricpulse-fcm-token", token.value);
        } catch {
          /* ignore */
        }
      });
    }
  } catch {
    /* push requires google-services.json — see PLAY-STORE.md */
  }
}
