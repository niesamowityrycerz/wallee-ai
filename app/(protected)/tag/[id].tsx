import { EditTagBottomSheet } from "@/components/dashboard/EditTagBottomSheet";
import { DashboardTransactionRow } from "@/components/dashboard/DashboardTransactionRow";
import { Snackbar } from "@/components/ui/Snackbar";
import { analyticsCopy, dashboardCopy, transactionDetailCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useDeleteTag } from "@/hooks/useDeleteTag";
import { useTagTransactions } from "@/hooks/useTagTransactions";
import { useTags } from "@/hooks/useTags";
import { useTransactionStatusPolling } from "@/hooks/useTransactionStatusPolling";
import { fetchTransaction } from "@/hooks/useTransaction";
import { queryKeys } from "@/lib/api/queryKeys";
import type { AccountTag, TagTransactionsResponse, TagsListResponse } from "@/lib/api/types";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useUserSettings } from "@/lib/providers/UserSettingsProvider";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type SnackbarState = { message: string; variant: "default" | "error" } | null;

function formatTagCreatedDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTransactionCountLabel(count: number): string {
  const word =
    count === 1 ? analyticsCopy.tagDetailTransactionSingular : analyticsCopy.tagDetailTransactionPlural;
  return `${count} ${word}`;
}

function resolveAccountTagForSheet(
  payload: Pick<TagTransactionsResponse, "id" | "name" | "created_at">,
  listTag: AccountTag | undefined
): AccountTag {
  if (listTag) {
    return { ...listTag, name: payload.name };
  }
  return {
    id: payload.id,
    name: payload.name,
    created_at: payload.created_at,
    updated_at: payload.created_at,
    created_by: "account_member",
  };
}

function tagDetailHeaderOptions(
  title: string,
  headerRight: () => ReactNode | null
): {
  headerShown: boolean;
  title: string;
  headerTintColor: string;
  headerStyle: { backgroundColor: string };
  headerShadowVisible: boolean;
  headerBackTitleVisible: boolean;
  headerRight: () => ReactNode | null;
} {
  return {
    headerShown: true,
    title,
    headerTintColor: Colors.textPrimary,
    headerStyle: { backgroundColor: Colors.primary },
    headerShadowVisible: false,
    headerBackTitleVisible: false,
    headerRight,
  };
}

export default function TagDetailScreen() {
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const tagId = typeof idParam === "string" ? Number(idParam) : Number.NaN;
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const { showVatDetails } = useUserSettings();
  const { data: tagsData } = useTags(userId);

  const { data, isLoading, isError } = useTagTransactions(userId, Number.isFinite(tagId) ? tagId : undefined);

  const [headerTitle, setHeaderTitle] = useState("");
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<SnackbarState>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const deleteTag = useDeleteTag();
  const transactions = data?.transactions ?? [];

  const accountTagForEdit = useMemo(() => {
    if (!data) {
      return null;
    }
    const fromList = tagsData?.tags?.find((t) => t.id === data.id);
    return resolveAccountTagForSheet(data, fromList);
  }, [data, tagsData?.tags]);

  useTransactionStatusPolling({
    userId,
    transactions,
    syncTagTransactionDetailForTagId: Number.isFinite(tagId) ? tagId : undefined,
  });

  useEffect(() => {
    if (data?.name) {
      setHeaderTitle(data.name);
    }
  }, [data?.name]);

  const showSnackbar = useCallback((message: string, variant: "default" | "error" = "default") => {
    setSnackbar({ message, variant });
  }, []);

  const dismissSnackbar = useCallback(() => {
    setSnackbar(null);
  }, []);

  const handleTagUpdated = useCallback(
    (updated: AccountTag) => {
      if (typeof userId !== "number" || !Number.isFinite(tagId)) return;
      setHeaderTitle(updated.name);
      queryClient.setQueryData(queryKeys.tags.list(userId), (old: TagsListResponse | undefined) => ({
        tags: (old?.tags ?? []).map((t) => (t.id === updated.id ? updated : t)),
      }));
      queryClient.setQueryData(queryKeys.tags.tagTransactions(userId, tagId), (old: TagTransactionsResponse | undefined) =>
        old ? { ...old, name: updated.name } : old
      );
      showSnackbar(analyticsCopy.editTagSuccess);
    },
    [queryClient, showSnackbar, tagId, userId]
  );

  const confirmDeleteTag = useCallback(() => {
    if (typeof userId !== "number" || !Number.isFinite(tagId)) return;
    Alert.alert(analyticsCopy.deleteTagConfirmTitle, analyticsCopy.deleteTagConfirmMessage, [
      { text: analyticsCopy.deleteTagCancel, style: "cancel" },
      {
        text: analyticsCopy.deleteTagConfirm,
        style: "destructive",
        onPress: () => {
          deleteTag.mutate(
            { userId, tagId },
            {
              onSuccess: () => {
                queryClient.setQueryData(queryKeys.tags.list(userId), (old: TagsListResponse | undefined) => ({
                  tags: (old?.tags ?? []).filter((t) => t.id !== tagId),
                }));
                queryClient.removeQueries({ queryKey: queryKeys.tags.tagTransactions(userId, tagId) });
                void queryClient.invalidateQueries({
                  queryKey: queryKeys.transactions.spendingByTagPrefix(userId),
                });
                router.replace({
                  pathname: "/(protected)/(tabs)/analytics",
                  params: { tagDeleted: "1" },
                });
              },
              onError: () => {
                showSnackbar(analyticsCopy.deleteTagError, "error");
              },
            }
          );
        },
      },
    ]);
  }, [deleteTag, queryClient, showSnackbar, tagId, userId]);

  const goToDashboard = useCallback(() => {
    router.replace("/(protected)/(tabs)/dashboard");
  }, []);

  const handleTransactionPress = useCallback(
    async (item: (typeof transactions)[number]) => {
      if (isNavigating || typeof userId !== "number") return;
      setIsNavigating(true);
      try {
        await queryClient.fetchQuery({
          queryKey: queryKeys.transactions.detail(userId, item.id),
          queryFn: () => fetchTransaction(userId, item.id),
          staleTime: Number.POSITIVE_INFINITY,
        });
        router.push(`/(protected)/transaction/${item.id}`);
      } catch {
        showSnackbar(transactionDetailCopy.fetchError, "error");
      } finally {
        setIsNavigating(false);
      }
    },
    [isNavigating, queryClient, showSnackbar, userId]
  );

  const headerActionsDisabled = deleteTag.isPending;
  const canShowActions = data != null && accountTagForEdit != null;

  const headerRight = useCallback(() => {
    if (!canShowActions) {
      return null;
    }
    return (
      <View style={styles.headerActions}>
        <Pressable
          onPress={() => setEditSheetOpen(true)}
          disabled={headerActionsDisabled}
          accessibilityRole="button"
          accessibilityLabel={analyticsCopy.editTagIconAccessibilityLabel}
          hitSlop={12}
          style={styles.headerIconButton}
        >
          <MaterialCommunityIcons
            name="pencil-outline"
            size={22}
            color={headerActionsDisabled ? Colors.textSecondary : Colors.textPrimary}
          />
        </Pressable>
        <Pressable
          onPress={confirmDeleteTag}
          disabled={headerActionsDisabled}
          accessibilityRole="button"
          accessibilityLabel={analyticsCopy.deleteTagIconAccessibilityLabel}
          hitSlop={12}
          style={styles.headerIconButton}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={22}
            color={headerActionsDisabled ? Colors.textSecondary : Colors.error}
          />
        </Pressable>
      </View>
    );
  }, [canShowActions, confirmDeleteTag, headerActionsDisabled]);

  if (!Number.isFinite(tagId)) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <Stack.Screen options={tagDetailHeaderOptions(analyticsCopy.tagsHeading, () => null)} />
        <View style={styles.centered}>
          <Text style={styles.message}>{analyticsCopy.tagDetailLoadError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <Stack.Screen options={tagDetailHeaderOptions(headerTitle || analyticsCopy.tagsHeading, headerRight)} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.secondary} />
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !data) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
        <Stack.Screen options={tagDetailHeaderOptions(headerTitle || analyticsCopy.tagsHeading, headerRight)} />
        <View style={styles.centered}>
          <Text style={styles.message}>{analyticsCopy.tagDetailLoadError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen options={tagDetailHeaderOptions(headerTitle, headerRight)} />
      <FlatList
        data={transactions}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <DashboardTransactionRow
            item={item}
            showVatDetails={showVatDetails}
            onPress={item.status === "ready" ? () => { void handleTransactionPress(item); } : undefined}
          />
        )}
        ListHeaderComponent={
          <View style={styles.metaSection}>
            <Text style={styles.metaLine}>{formatTransactionCountLabel(transactions.length)}</Text>
            <Text style={styles.metaLine}>
              {analyticsCopy.tagDetailCreatedLabel} {formatTagCreatedDate(data.created_at)}
            </Text>
            <Text style={styles.sectionTitle}>{dashboardCopy.transactions}</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Pressable
              style={styles.emptyCtaButton}
              onPress={goToDashboard}
              accessibilityRole="button"
              accessibilityLabel={analyticsCopy.tagDetailEmptyGoToDashboardAccessibilityLabel}
            >
              <Text style={styles.emptyCtaButtonLabel}>{analyticsCopy.tagDetailEmptyGoToDashboard}</Text>
            </Pressable>
          </View>
        }
        contentContainerStyle={styles.listContent}
        style={styles.list}
      />
      {typeof userId === "number" && accountTagForEdit ? (
        <EditTagBottomSheet
          visible={editSheetOpen}
          onClose={() => setEditSheetOpen(false)}
          userId={userId}
          tag={accountTagForEdit}
          onUpdated={handleTagUpdated}
          onUpdateFailed={() => showSnackbar(analyticsCopy.editTagError, "error")}
        />
      ) : null}
      <Snackbar
        message={snackbar?.message ?? ""}
        visible={snackbar != null}
        onDismiss={dismissSnackbar}
        variant={snackbar?.variant ?? "default"}
      />
      {isNavigating ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.secondary} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginRight: Spacing.sm,
  },
  headerIconButton: {
    padding: Spacing.xs,
  },
  metaSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  metaLine: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
    flexGrow: 1,
  },
  emptyWrap: {
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
    alignItems: "center",
  },
  emptyCtaButton: {
    alignSelf: "center",
    backgroundColor: Colors.secondary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.button,
  },
  emptyCtaButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
    textAlign: "center",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  message: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 999,
  },
});
