import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/lib/providers/AuthProvider";
import { Colors } from "@/constants/theme";
import { View, StyleSheet, ActivityIndicator } from "react-native";

export default function ProtectedLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.secondary} />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/(public)/login" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerBackTitle: "" }} />
      <Stack.Screen name="tag/[id]" options={{ headerBackTitle: "" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.primary,
  },
});
