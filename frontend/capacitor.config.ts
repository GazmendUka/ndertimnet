import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ndertimnet.app",
  appName: "Ndërtimnet",
  webDir: "build",
  backgroundColor: "#ffffff",
  loggingBehavior: "production",
  plugins: {
    NativePurchases: {
      autoFinishTransactions: false,
    },
    CapacitorHttp: {
      enabled: true,
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#ffffff",
      showSpinner: false,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#ffffff",
    },
    Keyboard: {
      resize: "body",
    },
    FirebaseMessaging: {
      presentationOptions: ["alert", "badge", "sound"],
    },
  },
  // Apple IAP only: do not add the purchase plugin to Android builds.
  android: {
    includePlugins: [
      "@capacitor-firebase/messaging", "@capacitor/app", "@capacitor/browser",
      "@capacitor/haptics", "@capacitor/keyboard", "@capacitor/network",
      "@capacitor/preferences", "@capacitor/splash-screen", "@capacitor/status-bar",
    ],
  },
  experimental: {
    ios: {
      spm: {
        packageOptions: {
          "@capacitor-firebase/messaging": { symlink: true },
        },
      },
    },
  },
};

export default config;
