import { EditPositionBottomSheet } from "@/components/dashboard/EditPositionBottomSheet";
import { EditTransactionBottomSheet } from "@/components/dashboard/EditTransactionBottomSheet";
import { EditTransactionTagsBottomSheet } from "@/components/dashboard/EditTransactionTagsBottomSheet";
import { VatDetailsBottomSheet } from "@/components/dashboard/VatDetailsBottomSheet";
import { Snackbar } from "@/components/ui/Snackbar";
import { ZoomableImageLightbox } from "@/components/ui/ZoomableImageLightbox";
import { editTransactionCopy, transactionDetailCopy } from "@/constants/copy";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { useDeleteTransaction } from "@/hooks/useDeleteTransaction";
import { useDeleteTransactionPosition } from "@/hooks/useDeleteTransactionPosition";
import { useTransaction } from "@/hooks/useTransaction";
import type { TransactionProduct, TransactionTag } from "@/lib/api/types";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useUserSettings } from "@/lib/providers/UserSettingsProvider";
import { formatTransactionVatDetailLine } from "@/lib/transactions/transactionVatDisplay";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  InteractionManager,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const IMAGE_TILE_SIZE = 120;

function formatDate(isoString: string): string {
 return new Date(isoString).toLocaleDateString("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
 });
}

function formatAmount(amount: number | null, currency: string | null): string {
 if (amount === null) return "—";
 const formatted = amount.toFixed(2);
 return currency ? `${formatted} ${currency}` : formatted;
}

function formatCategory(category: string): string {
 return category
  .split("_")
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(" ");
}

function headerOptions(title: string) {
 return {
  headerShown: true,
  title,
  headerTintColor: Colors.textPrimary,
  headerStyle: { backgroundColor: Colors.primary },
  headerShadowVisible: false,
  headerBackTitleVisible: false,
 } as const;
}

function CategoryChip({ category }: { category: string }) {
 return (
  <View style={styles.chip}>
   <Text style={styles.chipLabel} numberOfLines={1}>
    {formatCategory(category)}
   </Text>
  </View>
 );
}

function TransactionTagChip({ tag }: { tag: TransactionTag }) {
 const accessibilityLabel =
  tag.source === "llm"
   ? `${tag.name}, ${transactionDetailCopy.tagLlmAccessibilitySuffix}`
   : `${tag.name}, ${transactionDetailCopy.tagUserAccessibilitySuffix}`;

 const showSourceBadge = tag.source === "llm" || tag.source === "user";

 return (
  <View
   style={styles.transactionTagChipWrap}
   accessibilityRole="text"
   accessibilityLabel={accessibilityLabel}
  >
   <View
    style={[styles.transactionTagChip, showSourceBadge && styles.transactionTagChipWithSourceBadge]}
   >
    <Text style={styles.transactionTagChipLabel} numberOfLines={1}>
     {tag.name}
    </Text>
   </View>
   {tag.source === "llm" ? (
    <View
     style={styles.transactionTagSourceBadge}
     pointerEvents="none"
     importantForAccessibility="no-hide-descendants"
    >
     <MaterialCommunityIcons name="robot-outline" size={11} color={Colors.textInverse} />
    </View>
   ) : tag.source === "user" ? (
    <View
     style={styles.transactionTagSourceBadge}
     pointerEvents="none"
     importantForAccessibility="no-hide-descendants"
    >
     <MaterialCommunityIcons name="account-outline" size={11} color={Colors.textInverse} />
    </View>
   ) : null}
  </View>
 );
}

function ProductRow({
 product,
 editable,
 onEditPress,
 onDeletePress,
 deleteDisabled,
}: {
 product: TransactionProduct;
 editable?: boolean;
 onEditPress?: () => void;
 onDeletePress?: () => void;
 deleteDisabled?: boolean;
}) {
 const lineTotal = Number(product.total_price).toFixed(2);
 const hasDiscount = product.total_discount !== null && Number(product.total_discount) > 0;

 return (
  <View style={styles.productRow}>
   <View style={styles.productHeader}>
    <Text style={styles.productName} numberOfLines={2}>
     {product.name}
    </Text>
    {editable && (onEditPress || onDeletePress) ? (
     <View style={styles.productActions}>
      {onEditPress ? (
       <Pressable
        onPress={onEditPress}
        hitSlop={10}
        disabled={deleteDisabled}
        style={({ pressed }) => [styles.productActionButton, pressed && styles.productActionButtonPressed]}
        accessibilityRole="button"
        accessibilityLabel={transactionDetailCopy.editPositionAccessibilityLabel}
       >
        <MaterialCommunityIcons name="pencil-outline" size={20} color={Colors.secondary} />
       </Pressable>
      ) : null}
      {onDeletePress ? (
       <Pressable
        onPress={onDeletePress}
        hitSlop={10}
        disabled={deleteDisabled}
        style={({ pressed }) => [styles.productActionButton, pressed && styles.productActionButtonPressed]}
        accessibilityRole="button"
        accessibilityLabel={transactionDetailCopy.deletePositionAccessibilityLabel}
       >
        <MaterialCommunityIcons name="trash-can-outline" size={20} color={Colors.error} />
       </Pressable>
      ) : null}
     </View>
    ) : null}
   </View>
   <View style={styles.productMeta}>
    <Text style={styles.productMetaText}>
     {transactionDetailCopy.quantityLabel}: {product.quantity}
    </Text>
    <Text style={styles.productMetaDot}>·</Text>
    <Text style={styles.productMetaText}>
     {transactionDetailCopy.unitPriceLabel}: {Number(product.unit_price).toFixed(2)}
    </Text>
    <Text style={styles.productMetaDot}>·</Text>
    <Text style={styles.productMetaText}>
     {transactionDetailCopy.lineTotalLabel}: {lineTotal}
    </Text>
   </View>
   {hasDiscount ? (
    <Text style={styles.productDiscount}>
     {transactionDetailCopy.discountLabel}: -{Number(product.total_discount).toFixed(2)}
    </Text>
   ) : null}
   <View style={styles.productCategoryRow}>
    <CategoryChip category={product.category} />
   </View>
  </View>
 );
}

export default function TransactionDetailScreen() {
 const { id } = useLocalSearchParams<{ id: string }>();
 const { user } = useAuth();
 const { showVatDetails: showVatDetailsSetting } = useUserSettings();
 const { data, isLoading, isError } = useTransaction(user?.id, id);
 const deleteTransaction = useDeleteTransaction();
 const deletePosition = useDeleteTransactionPosition();
 const [lightboxUri, setLightboxUri] = useState<string | null>(null);
 const [editingProduct, setEditingProduct] = useState<TransactionProduct | null>(null);
 const [editTransactionVisible, setEditTransactionVisible] = useState(false);
 const [editTransactionErrorVisible, setEditTransactionErrorVisible] = useState(false);
 const [deleteErrorVisible, setDeleteErrorVisible] = useState(false);
 const [deletePositionErrorVisible, setDeletePositionErrorVisible] = useState(false);
 const [vatDetailsVisible, setVatDetailsVisible] = useState(false);
 const [tagsSheetVisible, setTagsSheetVisible] = useState(false);
 const [tagsSaveSuccessVisible, setTagsSaveSuccessVisible] = useState(false);
 const [tagsSaveErrorVisible, setTagsSaveErrorVisible] = useState(false);

 function requestDeleteTransaction(): void {
  Alert.alert(
   transactionDetailCopy.deleteConfirmTitle,
   transactionDetailCopy.deleteConfirmMessage,
   [
    { text: transactionDetailCopy.deleteCancelAction, style: "cancel" },
    {
     text: transactionDetailCopy.deleteConfirmAction,
     style: "destructive",
     onPress: () => {
      if (user?.id == null || data == null) return;
      void (async () => {
       try {
        await deleteTransaction.mutateAsync({ userId: user.id, transactionId: data.id });
        router.back();
       } catch {
        InteractionManager.runAfterInteractions(() => {
         setDeleteErrorVisible(true);
        });
       }
      })();
     },
    },
   ]
  );
 }

 function requestDeletePosition(product: TransactionProduct): void {
  if (user?.id == null || data == null) return;
  void (async () => {
   try {
    await deletePosition.mutateAsync({
     userId: user.id,
     transactionId: data.id,
     positionId: product.id,
    });
    setEditingProduct((prev) => (prev?.id === product.id ? null : prev));
   } catch {
    InteractionManager.runAfterInteractions(() => {
     setDeletePositionErrorVisible(true);
    });
   }
  })();
 }

 if (isLoading) {
  return (
   <>
    <Stack.Screen options={headerOptions("")} />
    <SafeAreaView style={styles.centeredContainer} edges={["bottom"]}>
     <ActivityIndicator size="large" color={Colors.secondary} />
    </SafeAreaView>
   </>
  );
 }

 if (isError || !data) {
  return (
   <>
    <Stack.Screen options={headerOptions("")} />
    <SafeAreaView style={styles.centeredContainer} edges={["bottom"]}>
     <Text style={styles.errorTitle}>{transactionDetailCopy.errorTitle}</Text>
     <Text style={styles.errorSubtitle}>{transactionDetailCopy.errorSubtitle}</Text>
     <Pressable style={styles.goBackButton} onPress={() => router.back()}>
      <Text style={styles.goBackLabel}>{transactionDetailCopy.goBack}</Text>
     </Pressable>
    </SafeAreaView>
   </>
  );
 }

 const hasImages = (data.image_urls?.length ?? 0) > 0;
 const hasProducts = (data.products?.length ?? 0) > 0;
 const hasDiscount = data.total_discount != null && Number(data.total_discount) > 0;
 const isMutationPending = deleteTransaction.isPending || deletePosition.isPending;
 const showVatDetailsIcon =
  showVatDetailsSetting &&
  data.total_vat != null &&
  data.total_vat !== 0 &&
  (data.vat_components?.length ?? 0) > 0;

 const hasTransactionTags = (data.tags?.length ?? 0) > 0;
 const showTagsSection = data.status === "ready" || hasTransactionTags;

 return (
  <>
   <Stack.Screen options={headerOptions(data.name ?? "Transaction")} />
   <SafeAreaView style={styles.container} edges={["bottom"]}>
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
     {/* Summary card */}
     <View style={styles.card}>
      <View style={styles.cardTopRow}>
       <Text style={styles.cardName} numberOfLines={2}>
        {data.name ?? "—"}
       </Text>
       {data.status === "ready" ? (
        <View style={styles.cardActions}>
         <Pressable
          onPress={() => setEditTransactionVisible(true)}
          hitSlop={12}
          style={styles.cardActionButton}
          disabled={isMutationPending}
          accessibilityRole="button"
          accessibilityLabel={editTransactionCopy.editAccessibilityLabel}
         >
          <MaterialCommunityIcons name="pencil-outline" size={22} color={Colors.textInverse} />
         </Pressable>
         <Pressable
          onPress={requestDeleteTransaction}
          hitSlop={12}
          style={styles.cardActionButton}
          disabled={isMutationPending}
          accessibilityRole="button"
          accessibilityLabel={transactionDetailCopy.deleteTransactionAccessibilityLabel}
         >
          <MaterialCommunityIcons name="trash-can-outline" size={22} color={Colors.textInverse} />
         </Pressable>
        </View>
       ) : null}
      </View>
      <Text style={styles.cardAmount}>{formatAmount(data.amount, data.currency)}</Text>
      {showVatDetailsSetting ? (
       <View style={styles.cardVatRow}>
        <Text style={styles.cardVat}>{formatTransactionVatDetailLine(data.total_vat, data.currency)}</Text>
        {showVatDetailsIcon ? (
         <Pressable
          onPress={() => setVatDetailsVisible(true)}
          hitSlop={12}
          style={styles.cardVatIconButton}
          accessibilityRole="button"
          accessibilityLabel={transactionDetailCopy.vatDetailsIconAccessibilityLabel}
         >
          <MaterialCommunityIcons name="information-outline" size={22} color={Colors.textInverse} />
         </Pressable>
        ) : null}
       </View>
      ) : null}
      {showTagsSection ? (
       <View
        style={[styles.tagsSection, showVatDetailsSetting ? styles.tagsSectionAfterVat : null]}
       >
        {hasTransactionTags ? (
         <>
          <View style={styles.tagsSectionHeader}>
           <Text style={styles.tagsSectionTitle}>{transactionDetailCopy.tagsSectionTitle}</Text>
           {data.status === "ready" ? (
            <Pressable
             onPress={() => setTagsSheetVisible(true)}
             hitSlop={12}
             style={styles.tagsEditButton}
             disabled={isMutationPending}
             accessibilityRole="button"
             accessibilityLabel={transactionDetailCopy.tagsEditAccessibilityLabel}
            >
             <MaterialCommunityIcons name="pencil-outline" size={22} color={Colors.textInverse} />
            </Pressable>
           ) : null}
          </View>
          <View style={styles.transactionTagRow}>
           {data.tags?.map((tag) => (
            <TransactionTagChip key={tag.id} tag={tag} />
           ))}
          </View>
         </>
        ) : data.status === "ready" ? (
         <View style={styles.tagsEmptyBlock}>
          <Text style={styles.tagsEmptyHint}>{transactionDetailCopy.tagsEmptyHint}</Text>
          <Pressable
           onPress={() => setTagsSheetVisible(true)}
           style={({ pressed }) => [styles.tagsAddButton, pressed && styles.tagsAddButtonPressed]}
           disabled={isMutationPending}
           accessibilityRole="button"
           accessibilityLabel={transactionDetailCopy.tagsAddButton}
          >
           <Text style={styles.tagsAddButtonLabel}>{transactionDetailCopy.tagsAddButton}</Text>
          </Pressable>
         </View>
        ) : null}
       </View>
      ) : null}
      {data.transaction_date ? <Text style={styles.cardMeta}>{formatDate(data.transaction_date)}</Text> : null}
      {data.store_name ? <Text style={styles.cardStoreName}>{data.store_name}</Text> : null}
      {data.store_address ? <Text style={styles.cardMeta}>{data.store_address}</Text> : null}
      {hasDiscount ? (
       <Text style={styles.cardDiscount}>
        {transactionDetailCopy.discountLabel}: -{Number(data.total_discount).toFixed(2)} {data.currency ?? ""}
       </Text>
      ) : null}
     </View>

     {/* Receipt images */}
     {hasImages && (
      <View style={styles.section}>
       <Text style={styles.sectionTitle}>{transactionDetailCopy.receipts}</Text>
       <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imageRow}>
        {data.image_urls?.map((uri, index) => (
         <Pressable
          key={index}
          style={styles.imageTile}
          onPress={() => setLightboxUri(uri)}
          accessibilityRole="button"
          accessibilityLabel={`${transactionDetailCopy.receiptThumbnailLabelPrefix} ${index + 1}`}
         >
          <Image source={{ uri }} style={styles.imageThumb} resizeMode="cover" />
         </Pressable>
        ))}
       </ScrollView>
      </View>
     )}

     {/* Products */}
     {hasProducts && (
      <View style={styles.section}>
       <Text style={styles.sectionTitle}>{transactionDetailCopy.items}</Text>
       {data.products?.map((product) => (
        <ProductRow
         key={product.id}
         product={product}
         editable={data.status === "ready"}
         onEditPress={() => setEditingProduct(product)}
         onDeletePress={() => requestDeletePosition(product)}
         deleteDisabled={isMutationPending}
        />
       ))}
      </View>
     )}
    </ScrollView>

    <Modal visible={isMutationPending} transparent animationType="fade" statusBarTranslucent>
     <View style={styles.mutationLoadingOverlay} accessibilityLabel={transactionDetailCopy.loadingAccessibilityLabel}>
      <ActivityIndicator size="large" color={Colors.secondary} />
     </View>
    </Modal>

    <ZoomableImageLightbox
     visible={lightboxUri !== null}
     uri={lightboxUri}
     onClose={() => setLightboxUri(null)}
    />

    {showVatDetailsSetting ? (
     <VatDetailsBottomSheet
      visible={vatDetailsVisible}
      onClose={() => setVatDetailsVisible(false)}
      currency={data.currency}
      components={data.vat_components ?? []}
     />
    ) : null}

    {user?.id != null ? (
     <>
      <EditTransactionBottomSheet
       visible={editTransactionVisible}
       onClose={() => setEditTransactionVisible(false)}
       transaction={data}
       userId={user.id}
       onSaveError={() => setEditTransactionErrorVisible(true)}
      />
      <EditPositionBottomSheet
       visible={editingProduct !== null}
       onClose={() => setEditingProduct(null)}
       userId={user.id}
       transactionId={data.id}
       product={editingProduct}
      />
      <EditTransactionTagsBottomSheet
       visible={tagsSheetVisible}
       onClose={() => setTagsSheetVisible(false)}
       userId={user.id}
       transactionId={data.id}
       initialTags={data.tags ?? []}
       onSaveSuccess={() => setTagsSaveSuccessVisible(true)}
       onSaveError={() => setTagsSaveErrorVisible(true)}
      />
     </>
    ) : null}

    <Snackbar
     message={editTransactionCopy.saveError}
     visible={editTransactionErrorVisible}
     onDismiss={() => setEditTransactionErrorVisible(false)}
     variant="error"
    />
    <Snackbar
     message={transactionDetailCopy.deleteError}
     visible={deleteErrorVisible}
     onDismiss={() => setDeleteErrorVisible(false)}
     variant="error"
    />
    <Snackbar
     message={transactionDetailCopy.deletePositionError}
     visible={deletePositionErrorVisible}
     onDismiss={() => setDeletePositionErrorVisible(false)}
     variant="error"
    />
    <Snackbar
     message={transactionDetailCopy.tagsSaveSuccess}
     visible={tagsSaveSuccessVisible}
     onDismiss={() => setTagsSaveSuccessVisible(false)}
    />
    <Snackbar
     message={transactionDetailCopy.tagsSaveError}
     visible={tagsSaveErrorVisible}
     onDismiss={() => setTagsSaveErrorVisible(false)}
     variant="error"
    />
   </SafeAreaView>
  </>
 );
}

const styles = StyleSheet.create({
 container: {
  flex: 1,
  backgroundColor: Colors.primary,
 },
 mutationLoadingOverlay: {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
  backgroundColor: "rgba(0,0,0,0.25)",
 },
 centeredContainer: {
  flex: 1,
  backgroundColor: Colors.primary,
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: Spacing.xl,
 },
 scrollContent: {
  paddingHorizontal: Spacing.lg,
  paddingTop: Spacing.md,
  paddingBottom: Spacing.xxl,
 },
 card: {
  backgroundColor: Colors.secondary,
  borderRadius: BorderRadius.card,
  padding: Spacing.lg,
  ...Platform.select({
   android: { elevation: 5 },
   ios: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
   },
  }),
 },
 cardTopRow: {
  flexDirection: "row",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: Spacing.sm,
  marginBottom: Spacing.xs,
 },
 cardName: {
  ...Typography.heading1,
  color: Colors.textInverse,
  flex: 1,
  minWidth: 0,
 },
 cardActions: {
  flexDirection: "row",
  alignItems: "center",
  gap: Spacing.xs,
  marginTop: -Spacing.xs,
  marginRight: -Spacing.xs,
 },
 cardActionButton: {
  padding: Spacing.xs,
  minWidth: 32,
  minHeight: 32,
  alignItems: "center",
  justifyContent: "center",
 },
 cardAmount: {
  fontSize: 28,
  fontWeight: "700",
  color: Colors.textInverse,
  marginBottom: Spacing.xs,
 },
 tagsSection: {
  marginTop: Spacing.sm,
  marginBottom: Spacing.xs,
 },
 tagsSectionAfterVat: {
  marginTop: 0,
 },
 tagsSectionHeader: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: Spacing.sm,
  marginBottom: Spacing.xs,
 },
 tagsSectionTitle: {
  ...Typography.heading3,
  color: Colors.textInverse,
 },
 tagsEditButton: {
  padding: Spacing.xs,
  minWidth: 36,
  minHeight: 36,
  alignItems: "center",
  justifyContent: "center",
 },
 tagsEmptyBlock: {
  flexDirection: "row",
  alignItems: "center",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: Spacing.sm,
 },
 tagsEmptyHint: {
  ...Typography.bodySmall,
  color: Colors.textInverse,
  opacity: 0.85,
  flex: 1,
  flexShrink: 1,
  minWidth: 0,
 },
 tagsAddButton: {
  backgroundColor: Colors.primary,
  paddingVertical: Spacing.sm,
  paddingHorizontal: Spacing.md,
  borderRadius: BorderRadius.button,
 },
 tagsAddButtonPressed: {
  opacity: 0.85,
 },
 tagsAddButtonLabel: {
  ...Typography.buttonLabel,
  color: Colors.textPrimary,
 },
 transactionTagRow: {
  flexDirection: "row",
  flexWrap: "wrap",
  gap: Spacing.sm,
 },
 transactionTagChipWrap: {
  position: "relative",
  alignSelf: "flex-start",
  maxWidth: "100%",
 },
 transactionTagChip: {
  backgroundColor: Colors.primary,
  borderRadius: 999,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: Colors.secondary,
  paddingVertical: Spacing.xs,
  paddingHorizontal: Spacing.sm,
  maxWidth: "100%",
 },
 transactionTagChipWithSourceBadge: {
  paddingRight: Spacing.lg,
 },
 transactionTagChipLabel: {
  ...Typography.bodySmall,
  color: Colors.textPrimary,
  fontWeight: "600",
 },
 transactionTagSourceBadge: {
  position: "absolute",
  top: -5,
  right: -4,
  width: 18,
  height: 18,
  borderRadius: 9,
  backgroundColor: Colors.secondary,
  alignItems: "center",
  justifyContent: "center",
  borderWidth: 2,
  borderColor: Colors.primary,
 },
 cardVatRow: {
  flexDirection: "row",
  alignItems: "center",
  gap: Spacing.sm,
  marginBottom: Spacing.xs,
 },
 cardVat: {
  ...Typography.bodySmall,
  color: Colors.textInverse,
  opacity: 0.9,
  flex: 1,
  minWidth: 0,
 },
 cardVatIconButton: {
  padding: Spacing.xs,
  minWidth: 36,
  minHeight: 36,
  alignItems: "center",
  justifyContent: "center",
 },
 cardMeta: {
  ...Typography.bodySmall,
  color: Colors.textInverse,
  opacity: 0.85,
  marginTop: Spacing.xs,
 },
 cardStoreName: {
  ...Typography.body,
  color: Colors.textInverse,
  marginTop: Spacing.sm,
  fontWeight: "600",
 },
 cardDiscount: {
  ...Typography.bodySmall,
  color: Colors.textInverse,
  opacity: 0.85,
  marginTop: Spacing.sm,
 },
 section: {
  marginTop: Spacing.xl,
 },
 sectionTitle: {
  ...Typography.heading2,
  color: Colors.textPrimary,
  marginBottom: Spacing.md,
 },
 imageRow: {
  gap: Spacing.sm,
 },
 imageTile: {
  width: IMAGE_TILE_SIZE,
  height: IMAGE_TILE_SIZE,
  borderRadius: BorderRadius.card,
  overflow: "hidden",
 },
 imageThumb: {
  width: IMAGE_TILE_SIZE,
  height: IMAGE_TILE_SIZE,
 },
 productRow: {
  paddingVertical: Spacing.md,
  borderBottomWidth: 1,
  borderBottomColor: Colors.inputBorder,
 },
 productHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: Spacing.sm,
  marginBottom: Spacing.xs,
 },
 productName: {
  ...Typography.body,
  color: Colors.textPrimary,
  fontWeight: "600",
  flex: 1,
 },
 productMeta: {
  flexDirection: "row",
  alignItems: "center",
  flexWrap: "wrap",
  gap: Spacing.xs,
  marginTop: Spacing.xs,
 },
 productMetaText: {
  ...Typography.bodySmall,
  color: Colors.textSecondary,
 },
 productMetaDot: {
  ...Typography.bodySmall,
  color: Colors.textSecondary,
 },
 productDiscount: {
  ...Typography.bodySmall,
  color: Colors.error,
  marginTop: Spacing.xs,
 },
 productCategoryRow: {
  marginTop: Spacing.sm,
  alignSelf: "flex-start",
 },
 productActions: {
  flexDirection: "row",
  alignItems: "center",
  gap: Spacing.xs,
  marginLeft: Spacing.xs,
 },
 productActionButton: {
  padding: Spacing.xs,
  minWidth: 32,
  minHeight: 32,
  alignItems: "center",
  justifyContent: "center",
 },
 productActionButtonPressed: {
  opacity: 0.65,
 },
 chip: {
  backgroundColor: Colors.secondary,
  borderRadius: 999,
  paddingVertical: 2,
  paddingHorizontal: Spacing.sm,
  alignSelf: "flex-start",
  maxWidth: 130,
 },
 chipLabel: {
  ...Typography.bodySmall,
  color: Colors.textInverse,
  fontWeight: "600",
 },
 errorTitle: {
  ...Typography.heading2,
  color: Colors.textPrimary,
  textAlign: "center",
  marginBottom: Spacing.xs,
 },
 errorSubtitle: {
  ...Typography.body,
  color: Colors.textSecondary,
  textAlign: "center",
  marginBottom: Spacing.xl,
 },
 goBackButton: {
  backgroundColor: Colors.secondary,
  paddingVertical: Spacing.md,
  paddingHorizontal: Spacing.xl,
  borderRadius: BorderRadius.button,
 },
 goBackLabel: {
  ...Typography.buttonLabel,
  color: Colors.textInverse,
 },
});
