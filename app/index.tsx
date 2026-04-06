import { View, StyleSheet, ActivityIndicator } from "react-native";
import { Redirect } from "expo-router";
import { Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/lib/providers/AuthProvider";
import SignUpScreen from "./(public)/sign-up";

export default function Index() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.secondary} />
      </View>
    );
  }

  if (user) {
    return <Redirect href="/(protected)/(tabs)/dashboard" />;
  }

  return <SignUpScreen />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.primary,
    padding: Spacing.xl,
  },
  centered: {
    justifyContent: "center",
  },
});
