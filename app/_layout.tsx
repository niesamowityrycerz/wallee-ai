import { Stack } from "expo-router";
import { AuthProvider } from "@/lib/providers/AuthProvider";
import { QueryProvider } from "@/lib/providers/QueryProvider";
import { UserSettingsProvider } from "@/lib/providers/UserSettingsProvider";

export default function RootLayout() {
  return (
    <QueryProvider>
      <AuthProvider>
        <UserSettingsProvider>
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          />
        </UserSettingsProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
