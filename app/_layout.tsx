import { Stack } from "expo-router";
import { Colors } from "@/constants/theme";
import { AuthProvider } from "@/lib/providers/AuthProvider";
import { QueryProvider } from "@/lib/providers/QueryProvider";

export default function RootLayout() {
  return (
    <QueryProvider>
      <AuthProvider>
        <Stack
        screenOptions={{
          headerShown: false,
        }}
      />
      </AuthProvider>
    </QueryProvider>
  );
}
