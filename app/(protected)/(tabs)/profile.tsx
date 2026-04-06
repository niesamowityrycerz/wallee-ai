import { View, Text, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { useAuth } from "@/lib/providers/AuthProvider";
import { placeholderCopy } from "@/constants/copy";

export default function ProfileScreen() {
  const { signOut } = useAuth();

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.content}>
        <Text style={styles.placeholder}>{placeholderCopy.toBeImplemented}</Text>
        <Pressable
          style={styles.logOutButton}
          onPress={() => signOut()}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <Text style={styles.logOutButtonText}>Log out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholder: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  logOutButton: {
    backgroundColor: Colors.black,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  logOutButtonText: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
});
