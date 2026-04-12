import { profileCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useAuth } from "@/lib/providers/AuthProvider";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CHEVRON_SIZE = 22;

export default function ProfileScreen() {
  const { signOut } = useAuth();

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.content}>
        <Text style={styles.screenTitle}>{profileCopy.screenTitle}</Text>

        {/* <Text style={styles.sectionTitle}>{profileCopy.settingsSectionTitle}</Text> */}
        <View style={styles.group}>
          <Pressable
            style={({ pressed }) => [
              styles.settingsRow,
              pressed && styles.settingsRowPressed,
            ]}
            onPress={() => router.push("/(protected)/settings")}
            accessibilityRole="button"
            accessibilityLabel={profileCopy.settingsRowLabel}
          >
            <Text style={styles.settingsRowLabel}>{profileCopy.settingsRowLabel}</Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={CHEVRON_SIZE}
              color={Colors.textSecondary}
            />
          </Pressable>
        </View>

        <View style={styles.spacer} />

        <Pressable
          onPress={() => signOut()}
          accessibilityRole="button"
          accessibilityLabel={profileCopy.logOut}
        >
          <Text style={styles.logOutText}>{profileCopy.logOut}</Text>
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  screenTitle: {
    fontSize: 34,
    fontWeight: "700",
    lineHeight: 40,
    color: Colors.textPrimary,
    marginBottom: Spacing.xl,
  },
  // sectionTitle: {
  //   ...Typography.heading2,
  //   color: Colors.textPrimary,
  //   marginBottom: Spacing.sm,
  // },
  group: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.textSecondary,
    borderRadius: BorderRadius.card,
    backgroundColor: Colors.primary,
    overflow: "hidden",
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  settingsRowPressed: {
    opacity: 0.7,
  },
  settingsRowLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  spacer: {
    flex: 1,
  },
  logOutText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textDecorationLine: "underline",
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
});
