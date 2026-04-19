import Constants from "expo-constants";

const extra = Constants.expoConfig?.extra as { apiUrl?: string } | undefined;

/**
 * API base URL for auth. Defaults to localhost:3000 (works in iOS Simulator).
 * For Android emulator use EXPO_PUBLIC_API_URL=http://10.0.2.2:3000
 * For a physical device use your computer's LAN IP, e.g. EXPO_PUBLIC_API_URL=http://192.168.1.x:3000
 */
export function getAuthBaseUrl(): string {
  return extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL ?? "http://172.20.10.6:3000";
}
