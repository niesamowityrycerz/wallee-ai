import { Tabs } from "expo-router";
import { Text, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Typography } from "@/constants/theme";
import { tabCopy } from "@/constants/copy";

type TabIconName =
  | "grid-outline"
  | "grid"
  | "bar-chart-outline"
  | "bar-chart"
  | "chatbubble-ellipses-outline"
  | "chatbubble-ellipses"
  | "person-outline"
  | "person"
  | "calendar-outline"
  | "calendar";

const tabConfig: Record<
  string,
  { title: string; icon: TabIconName; iconFocused: TabIconName }
> = {
  dashboard: {
    title: tabCopy.dashboard,
    icon: "grid-outline",
    iconFocused: "grid",
  },
  analytics: {
    title: tabCopy.analytics,
    icon: "bar-chart-outline",
    iconFocused: "bar-chart",
  },
  "ask-ai": {
    title: tabCopy.askAi,
    icon: "chatbubble-ellipses-outline",
    iconFocused: "chatbubble-ellipses",
  },
  profile: {
    title: tabCopy.profile,
    icon: "person-outline",
    iconFocused: "person",
  },
  plan: {
    title: tabCopy.plan,
    icon: "calendar-outline",
    iconFocused: "calendar",
  },
};

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={({ route }) => {
        const config = tabConfig[route.name];
        if (!config) {
          return { title: route.name };
        }
        return {
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: Colors.secondary,
          tabBarInactiveTintColor: Colors.textSecondary,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? config.iconFocused : config.icon}
              size={24}
              color={focused ? Colors.secondary : Colors.textSecondary}
            />
          ),
          tabBarLabel: ({ focused, children }) => (
            <Text
              style={[
                styles.tabLabel,
                focused && styles.tabLabelFocused,
              ]}
              numberOfLines={1}
            >
              {children}
            </Text>
          ),
          title: config.title,
        };
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: tabCopy.dashboard }} />
      <Tabs.Screen name="analytics" options={{ title: tabCopy.analytics }} />
      <Tabs.Screen name="ask-ai" options={{ title: tabCopy.askAi }} />
      <Tabs.Screen name="profile" options={{ title: tabCopy.profile }} />
      <Tabs.Screen name="plan" options={{ title: tabCopy.plan }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.primary,
    borderTopWidth: 2,
    borderTopColor: Colors.secondary,
    paddingTop: 8,
    minHeight: Platform.OS === "ios" ? 88 : 64,
  },
  tabLabel: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  tabLabelFocused: {
    fontWeight: "700",
    color: Colors.secondary,
  },
});
