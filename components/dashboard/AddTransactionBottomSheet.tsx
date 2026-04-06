import { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
  Dimensions,
  Alert,
  ActivityIndicator,
  Image,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { dashboardCopy } from "@/constants/copy";
import { Colors, Typography, Spacing, BorderRadius } from "@/constants/theme";
import { useUploadReceipt } from "@/hooks/useUploadReceipt";

const SHEET_HEIGHT = Math.round(Dimensions.get("window").height * 0.6);

type ReceiptSlot = {
  id: string;
  uri: string | null;
};

const EMPTY_SLOTS: ReceiptSlot[] = [
  { id: "slot-0", uri: null },
  { id: "slot-1", uri: null },
  { id: "slot-2", uri: null },
];

type AddTransactionMode = "idle" | "photo" | "library";

type AddTransactionBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
  userId: number;
  onAddManually?: () => void;
};

export function AddTransactionBottomSheet({ visible, onClose, onUploadSuccess, userId, onAddManually }: AddTransactionBottomSheetProps) {
  const [isMounted, setIsMounted] = useState(visible);
  const [mode, setMode] = useState<AddTransactionMode>("idle");
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [photoSlots, setPhotoSlots] = useState<ReceiptSlot[]>(EMPTY_SLOTS);
  const sheetTranslateY = useRef(new Animated.Value(SHEET_HEIGHT)).current;
  const uploadMutation = useUploadReceipt();

  const isUploading = uploadMutation.isPending;
  const selectedImageUris = photoSlots.flatMap((slot) => (slot.uri ? [slot.uri] : []));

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
        setMode("idle");
        setSelectedPhotoUri(null);
        setPhotoSlots(EMPTY_SLOTS);
        uploadMutation.reset();
      }
    });
  }, [sheetTranslateY, visible]);

  const handleTakePicture = useCallback(async (slotIndex?: number) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("", dashboardCopy.cameraPermissionRequired);
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets[0]) {
      return;
    }

    setPhotoSlots((currentSlots) => {
      const targetIndex =
        typeof slotIndex === "number"
          ? slotIndex
          : currentSlots.findIndex((slot) => slot.uri === null);

      if (targetIndex < 0 || targetIndex >= currentSlots.length) {
        return currentSlots;
      }

      return currentSlots.map((slot, index) =>
        index === targetIndex ? { ...slot, uri: result.assets[0].uri } : slot
      );
    });
    setMode("photo");
  }, []);

  const handlePickFromLibrary = useCallback(async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("", dashboardCopy.mediaLibraryPermissionRequired);
      return;
    }

    const remainingSlots = photoSlots.filter((s) => s.uri === null).length;
    if (remainingSlots === 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      quality: 0.8,
    });

    if (result.canceled || !result.assets.length) return;

    setPhotoSlots((currentSlots) => {
      const updated = [...currentSlots];
      let assetIdx = 0;
      for (let i = 0; i < updated.length && assetIdx < result.assets.length; i++) {
        if (updated[i].uri === null) {
          updated[i] = { ...updated[i], uri: result.assets[assetIdx].uri };
          assetIdx++;
        }
      }
      return updated;
    });
    setMode("library");
  }, [photoSlots]);

  const handleRemovePhoto = useCallback((slotIndex: number) => {
    setPhotoSlots((currentSlots) =>
      currentSlots.map((slot, index) => (index === slotIndex ? { ...slot, uri: null } : slot))
    );
  }, []);

  const handleUpload = useCallback(() => {
    if (selectedImageUris.length === 0) {
      Alert.alert("", dashboardCopy.addTransactionNoPhotosSelected);
      return;
    }

    uploadMutation.mutate(
      { userId, imageUris: selectedImageUris },
      {
        onSuccess: () => {
          onClose();
          onUploadSuccess();
        },
        onError: () => {
          Alert.alert("", dashboardCopy.receiptUploadError);
        },
      }
    );
  }, [onClose, onUploadSuccess, selectedImageUris, uploadMutation, userId]);

  const sheetSubtitle =
    mode === "library"
      ? dashboardCopy.addTransactionLibrarySubtitle
      : dashboardCopy.addTransactionSheetSubtitle;

  if (!isMounted) {
    return null;
  }

  return (
    <Modal visible={isMounted} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={isUploading ? undefined : onClose} />
        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: sheetTranslateY }] }]}>
          <Pressable
            onPress={isUploading ? undefined : onClose}
            disabled={isUploading}
            hitSlop={{ top: 12, bottom: 12, left: 48, right: 48 }}
            style={styles.handlePressable}
            accessibilityRole="button"
            accessibilityLabel={dashboardCopy.closeSheetAccessibilityLabel}
            accessibilityState={{ disabled: isUploading }}
          >
            <View style={styles.sheetHandle} />
          </Pressable>
          <Text style={styles.sheetTitle}>{dashboardCopy.addTransactionSheetTitle}</Text>
          <Text style={styles.sheetSubtitle}>{sheetSubtitle}</Text>
          <View style={styles.contentContainer}>
            {mode === "idle" ? (
              <View style={styles.actionsContainer}>
                <Pressable
                  style={styles.actionButton}
                  onPress={() => void handleTakePicture()}
                  accessibilityRole="button"
                  disabled={isUploading}
                >
                  <MaterialCommunityIcons name="camera-outline" size={18} color={Colors.textInverse} />
                  <Text style={styles.actionButtonLabel}>{dashboardCopy.addTransactionTakePicture}</Text>
                </Pressable>
                <Pressable
                  style={styles.actionButton}
                  onPress={onAddManually}
                  accessibilityRole="button"
                  disabled={isUploading}
                >
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={Colors.textInverse} />
                  <Text style={styles.actionButtonLabel}>{dashboardCopy.addTransactionAddManually}</Text>
                </Pressable>
                <Pressable
                  style={styles.actionButton}
                  onPress={() => void handlePickFromLibrary()}
                  accessibilityRole="button"
                  disabled={isUploading}
                >
                  <MaterialCommunityIcons name="image-multiple-outline" size={18} color={Colors.textInverse} />
                  <Text style={styles.actionButtonLabel}>{dashboardCopy.addTransactionChooseFromLibrary}</Text>
                </Pressable>
              </View>
            ) : null}

            {mode === "photo" || mode === "library" ? (
              <>
                <View style={styles.tilesRow}>
                  {photoSlots.map((slot, index) => {
                    if (!slot.uri) {
                      const onEmptyTilePress =
                        mode === "photo"
                          ? () => void handleTakePicture(index)
                          : () => void handlePickFromLibrary();
                      const emptyTileIcon =
                        mode === "photo" ? "camera-plus-outline" : "image-plus";
                      const emptyTileLabel =
                        mode === "photo"
                          ? dashboardCopy.addTransactionEmptyTile
                          : dashboardCopy.addTransactionLibraryEmptyTile;

                      return (
                        <View key={slot.id} style={styles.tileColumn}>
                          <Pressable
                            style={styles.emptyTile}
                            onPress={onEmptyTilePress}
                            accessibilityRole="button"
                            accessibilityLabel={emptyTileLabel}
                            disabled={isUploading}
                          >
                            <MaterialCommunityIcons name={emptyTileIcon} size={26} color={Colors.secondary} />
                          </Pressable>
                          <View style={styles.tileActionPlaceholder} />
                        </View>
                      );
                    }

                    return (
                      <View key={slot.id} style={styles.tileColumn}>
                        <Pressable
                          style={styles.imageTile}
                          onPress={() => setSelectedPhotoUri(slot.uri)}
                          accessibilityRole="button"
                          accessibilityLabel={dashboardCopy.addTransactionPreviewPhoto}
                          disabled={isUploading}
                        >
                          <Image source={{ uri: slot.uri }} style={styles.imagePreview} resizeMode="cover" />
                        </Pressable>
                        <Pressable
                          style={styles.tileAction}
                          onPress={() => handleRemovePhoto(index)}
                          accessibilityRole="button"
                          accessibilityLabel={dashboardCopy.addTransactionRemovePhoto}
                          disabled={isUploading}
                        >
                          <MaterialCommunityIcons name="trash-can-outline" size={18} color={Colors.error} />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>

                <Pressable
                  style={[
                    styles.uploadButton,
                    (selectedImageUris.length === 0 || isUploading) && styles.uploadButtonDisabled,
                  ]}
                  onPress={handleUpload}
                  accessibilityRole="button"
                  disabled={selectedImageUris.length === 0 || isUploading}
                >
                  {isUploading ? (
                    <ActivityIndicator size="small" color={Colors.textInverse} />
                  ) : (
                    <Text style={styles.uploadButtonLabel}>{dashboardCopy.addTransactionUpload}</Text>
                  )}
                </Pressable>
              </>
            ) : null}
          </View>
        </Animated.View>
      </View>
      <Modal visible={selectedPhotoUri !== null} transparent animationType="fade" onRequestClose={() => setSelectedPhotoUri(null)}>
        <View style={styles.previewRoot}>
          <Pressable style={styles.previewBackdrop} onPress={() => setSelectedPhotoUri(null)} />
          <View style={styles.previewContent}>
            <Pressable
              style={styles.previewCloseButton}
              onPress={() => setSelectedPhotoUri(null)}
              accessibilityRole="button"
              accessibilityLabel="Close photo preview"
            >
              <MaterialCommunityIcons name="close" size={22} color={Colors.textInverse} />
            </Pressable>
            {selectedPhotoUri ? (
              <Image source={{ uri: selectedPhotoUri }} style={styles.previewImage} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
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
    paddingBottom: Spacing.xl,
  },
  handlePressable: {
    alignSelf: "center",
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.xl,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    alignSelf: "center",
    opacity: 0.5,
  },
  sheetTitle: {
    ...Typography.heading2,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  sheetSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  contentContainer: {
    flex: 1,
    marginTop: Spacing.xl,
  },
  actionsContainer: {
    flexDirection: "column",
    gap: Spacing.sm,
  },
  actionButton: {
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    minHeight: 56,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  actionButtonDisabled: {
    opacity: 0.45,
  },
  actionButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  tilesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.xl,
  },
  tileColumn: {
    width: "31%",
    alignItems: "center",
  },
  emptyTile: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary,
  },
  imageTile: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: BorderRadius.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    backgroundColor: Colors.inputBackground,
  },
  imagePreview: {
    width: "100%",
    height: "100%",
  },
  tileAction: {
    minHeight: 24,
    marginTop: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tileActionPlaceholder: {
    minHeight: 24,
    marginTop: Spacing.sm,
  },
  uploadButton: {
    marginTop: "auto",
    backgroundColor: Colors.secondary,
    borderRadius: BorderRadius.button,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonLabel: {
    ...Typography.buttonLabel,
    color: Colors.textInverse,
  },
  previewRoot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  previewBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
  },
  previewContent: {
    width: "100%",
    height: "100%",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xxl,
    justifyContent: "center",
  },
  previewCloseButton: {
    position: "absolute",
    top: Spacing.xxl,
    right: Spacing.lg,
    zIndex: 1,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
});
