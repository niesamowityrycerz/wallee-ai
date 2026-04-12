import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { dashboardCopy, transactionDetailCopy } from "@/constants/copy";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import type { TransactionVatComponent } from "@/lib/api/types";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.48);

type VatDetailsBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  currency: string | null;
  components: TransactionVatComponent[];
};

/**
 * Table of VAT lines: column labels in copy; cell values are raw API fields (`vat_group`, `rate_percent`, `vat_amount`).
 */
export function VatDetailsBottomSheet({ visible, onClose, currency, components }: VatDetailsBottomSheetProps) {
  const [isMounted, setIsMounted] = useState(visible);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(sheetTranslateY, {
      toValue: SHEET_HEIGHT,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setIsMounted(false);
      }
    });
  }, [sheetTranslateY, visible]);

  if (!isMounted) {
    return null;
  }

  const currencySuffix = typeof currency === "string" && currency.length > 0 ? ` ${currency}` : "";

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <Animated.View
          style={[
            styles.bottomSheet,
            { transform: [{ translateY: sheetTranslateY }], paddingBottom: Spacing.lg + insets.bottom },
          ]}
        >
          <Pressable
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
            style={styles.handlePressable}
            accessibilityRole="button"
            accessibilityLabel={dashboardCopy.closeSheetAccessibilityLabel}
          >
            <View style={styles.sheetHandle} />
          </Pressable>
          <Text style={styles.sheetTitle}>{transactionDetailCopy.vatDetailsSheetTitle}</Text>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.tableHeaderRow} accessibilityRole="header">
              <Text style={[styles.columnHeader, styles.cellType]}>{transactionDetailCopy.vatDetailsColumnType}</Text>
              <Text style={[styles.columnHeader, styles.cellRate]}>{transactionDetailCopy.vatDetailsColumnRate}</Text>
              <Text style={[styles.columnHeader, styles.cellAmount]}>{transactionDetailCopy.vatDetailsColumnAmount}</Text>
            </View>
            {components.map((c, index) => (
              <View
                key={`${c.vat_group}-${c.rate_percent}-${index}`}
                style={[styles.dataRow, index > 0 && styles.dataRowBorder]}
              >
                <Text style={[styles.cellValue, styles.cellType]}>{String(c.vat_group)}</Text>
                <Text style={[styles.cellValue, styles.cellRate]}>{`${String(c.rate_percent)}%`}</Text>
                <Text style={[styles.cellValue, styles.cellAmount]}>
                  {Number(c.vat_amount).toFixed(2)}
                  {currencySuffix}
                </Text>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  bottomSheet: {
    height: SHEET_HEIGHT,
    backgroundColor: Colors.primary,
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    flexDirection: "column",
    ...Platform.select({
      android: { elevation: 24 },
      ios: {
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
    }),
  },
  handlePressable: {
    alignSelf: "center",
    paddingVertical: Spacing.sm,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.inputBorder,
    opacity: 0.35,
  },
  sheetTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  scroll: {
    flex: 1,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.sm,
  },
  tableHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.inputBorder,
  },
  columnHeader: {
    ...Typography.bodySmall,
    fontWeight: "600",
    color: Colors.textSecondary,
  },
  dataRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  dataRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.inputBorder,
  },
  cellValue: {
    ...Typography.body,
    color: Colors.textPrimary,
  },
  cellType: {
    flex: 1,
    minWidth: 0,
    textAlign: "left",
  },
  cellRate: {
    flex: 1,
    minWidth: 0,
    textAlign: "center",
  },
  cellAmount: {
    flex: 1.2,
    minWidth: 0,
    textAlign: "right",
  },
});
