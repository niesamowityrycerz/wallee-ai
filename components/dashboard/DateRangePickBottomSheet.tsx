import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Platform,
  Pressable,
  Animated,
  Dimensions,
  ScrollView,
} from "react-native";
import { Calendar, type DateData } from "react-native-calendars";
import { dashboardCopy } from "@/constants/copy";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import {
  formatDateDdMmYyyy,
  parseDdMmYyyyToLocalDate,
  startOfLocalDay,
  type PickedDateRange,
} from "@/lib/transactions/transactionsListFilters";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.62);

const PERIOD_FILL = Colors.secondary;
const PERIOD_TEXT = Colors.textInverse;

function dateToYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function ymdToLocalDate(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return startOfLocalDay(new Date(y, m - 1, d));
}

function ddMmYyyyToYmd(ddMmYyyy: string): string {
  const d = startOfLocalDay(parseDdMmYyyyToLocalDate(ddMmYyyy));
  return dateToYmd(d);
}

type PeriodMarkedDates = {
  [key: string]: {
    color: string;
    textColor: string;
    startingDay?: boolean;
    endingDay?: boolean;
  };
};

function buildPeriodMarkedDates(fromYmd: string, toYmd: string | null): PeriodMarkedDates {
  const start = ymdToLocalDate(fromYmd);
  const end = toYmd ? ymdToLocalDate(toYmd) : start;
  const lo = start <= end ? start : end;
  const hi = start <= end ? end : start;
  const loYmd = dateToYmd(lo);
  const hiYmd = dateToYmd(hi);

  const marked: PeriodMarkedDates = {};
  const cur = new Date(lo.getTime());
  const endTime = hi.getTime();

  while (cur.getTime() <= endTime) {
    const key = dateToYmd(cur);
    const isStart = key === loYmd;
    const isEnd = key === hiYmd;
    marked[key] = {
      color: PERIOD_FILL,
      textColor: PERIOD_TEXT,
      ...(isStart && isEnd ? { startingDay: true, endingDay: true } : isStart ? { startingDay: true } : isEnd ? { endingDay: true } : {}),
    };
    cur.setDate(cur.getDate() + 1);
  }

  return marked;
}

type DateRangePickBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onApply: (range: PickedDateRange) => void;
  initialRange: PickedDateRange;
  /** `single` = one day (start and end equal); same Calendar UI as dashboard range pick. */
  mode?: "range" | "single";
  /**
   * Use `overlay` when another `Modal` is already open (e.g. edit transaction). Nested modals
   * often fail to appear on top on Android; overlay renders inside the parent modal instead.
   */
  presentation?: "modal" | "overlay";
};

export function DateRangePickBottomSheet({
  visible,
  onClose,
  onApply,
  initialRange,
  mode = "range",
  presentation = "modal",
}: DateRangePickBottomSheetProps) {
  const [isMounted, setIsMounted] = useState(visible);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  /** YYYY-MM-DD from react-native-calendars */
  const [fromYmd, setFromYmd] = useState<string | null>(null);
  const [toYmd, setToYmd] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      const start = ddMmYyyyToYmd(initialRange.start_date);
      if (mode === "single") {
        setFromYmd(start);
        setToYmd(start);
        return;
      }
      const end = ddMmYyyyToYmd(initialRange.end_date);
      if (start <= end) {
        setFromYmd(start);
        setToYmd(end);
      } else {
        setFromYmd(end);
        setToYmd(start);
      }
    }
  }, [visible, initialRange.start_date, initialRange.end_date, mode]);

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

  const onDayPress = useCallback(
    (day: DateData) => {
      const ds = day.dateString;
      if (mode === "single") {
        setFromYmd(ds);
        setToYmd(ds);
        return;
      }
      if (fromYmd && !toYmd) {
        const from = new Date(`${fromYmd}T12:00:00`);
        const press = new Date(`${ds}T12:00:00`);
        if (press >= from) {
          setToYmd(ds);
        } else {
          setFromYmd(ds);
          setToYmd(null);
        }
        return;
      }
      setFromYmd(ds);
      setToYmd(null);
    },
    [fromYmd, mode, toYmd]
  );

  const markedDates = useMemo((): PeriodMarkedDates => {
    if (!fromYmd) {
      return {};
    }
    return buildPeriodMarkedDates(fromYmd, toYmd);
  }, [fromYmd, toYmd]);

  const calendarCurrent = fromYmd ?? toYmd ?? dateToYmd(startOfLocalDay(new Date()));

  const handleApply = useCallback(() => {
    if (!fromYmd) {
      return;
    }
    const end = mode === "single" ? fromYmd : (toYmd ?? fromYmd);
    const a = ymdToLocalDate(fromYmd);
    const b = ymdToLocalDate(end);
    const [lo, hi] = a <= b ? [a, b] : [b, a];
    onApply({ start_date: formatDateDdMmYyyy(lo), end_date: formatDateDdMmYyyy(hi) });
    onClose();
  }, [fromYmd, mode, onApply, onClose, toYmd]);

  if (!isMounted) {
    return null;
  }

  const sheetContent = (
    <View style={styles.modalRoot}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: sheetTranslateY }] }]}>
        <Pressable
          onPress={onClose}
          hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
          style={styles.handlePressable}
          accessibilityRole="button"
          accessibilityLabel={dashboardCopy.closeSheetAccessibilityLabel}
        >
          <View style={styles.sheetHandle} />
        </Pressable>
        <Text style={styles.sheetTitle}>
          {mode === "single"
            ? dashboardCopy.singleDatePickSheetTitle
            : dashboardCopy.dateRangePickSheetTitle}
        </Text>
        <Text style={styles.hint}>
          {mode === "single" ? dashboardCopy.singleDatePickHint : dashboardCopy.dateRangePickHint}
        </Text>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Calendar
            current={calendarCurrent}
            markingType="period"
            markedDates={markedDates}
            onDayPress={onDayPress}
            enableSwipeMonths
            theme={{
              backgroundColor: Colors.primary,
              calendarBackground: Colors.primary,
              textSectionTitleColor: Colors.textSecondary,
              selectedDayBackgroundColor: PERIOD_FILL,
              selectedDayTextColor: PERIOD_TEXT,
              todayTextColor: Colors.secondary,
              dayTextColor: Colors.textPrimary,
              textDisabledColor: Colors.textSecondary,
              arrowColor: Colors.secondary,
              monthTextColor: Colors.textPrimary,
              textDayFontSize: 14,
              textMonthFontSize: 16,
              textDayHeaderFontSize: 12,
            }}
          />
        </ScrollView>

        <Pressable
          style={[styles.applyButton, !fromYmd && styles.applyButtonDisabled]}
          onPress={handleApply}
          accessibilityRole="button"
          accessibilityLabel={dashboardCopy.dateRangePickApply}
          disabled={!fromYmd}
        >
          <Text style={styles.applyButtonLabel}>{dashboardCopy.dateRangePickApply}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );

  if (presentation === "overlay") {
    return <View style={styles.overlayHost}>{sheetContent}</View>;
  }

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={onClose}>
      {sheetContent}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayHost: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000,
    ...(Platform.OS === "android" ? { elevation: 24 } : {}),
  },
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
    paddingBottom: Spacing.lg,
    flexDirection: "column",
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
    marginBottom: Spacing.xs,
  },
  hint: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  scroll: {
    flex: 1,
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: Spacing.sm,
  },
  applyButton: {
    marginTop: Spacing.sm,
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  applyButtonDisabled: {
    opacity: 0.4,
  },
  applyButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
});
