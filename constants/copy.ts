/**
 * User-facing copy. Replace with i18n keys when lib/i18n and locales are set up.
 */
export const signUpCopy = {
  title: "Let Tally Ai fix your expenses",
  emailLabel: "Email address",
  emailPlaceholder: "Email address",
  passwordLabel: "Password",
  passwordPlaceholder: "Password",
  newsletterLabel: "Yes, inform me about new features.",
  signUpButton: "Sign up",
  logInButton: "Log in",
} as const;

export const loginCopy = {
  title: "Log in to Tally Ai",
  emailLabel: "Email address",
  emailPlaceholder: "Email address",
  passwordLabel: "Password",
  passwordPlaceholder: "Password",
  forgotPassword: "Forgot password?",
  logInButton: "Log in",
  signUpButton: "Sign up",
} as const;

export const tabCopy = {
  dashboard: "Dashboard",
  analytics: "Analytics",
  askAi: "Ask Ai",
  profile: "Profile",
  plan: "Plan",
} as const;

export const dashboardCopy = {
  title: "Dashboard",
  spendings: "Spendings",
  totalVat: "Total VAT",
  plannedToSpend: "Planned to spent",
  daysTillEndOfMonth: "days till end of month",
  transactions: "Transactions",
  addTransactionShort: "+ Add",
  emptyTransactionsTitle: "It's a bit empty here...",
  emptyTransactionsSubtitle: "Go ahead and add your first transaction",
  addFirstTransaction: "Add transaction",
  addTransactionSheetTitle: "Add transaction",
  addTransactionSheetSubtitle: "Capture up to 3 receipts, then upload them together.",
  addTransactionTakePicture: "Take a picture",
  addTransactionAddManually: "Add manually",
  addTransactionUpload: "Upload",
  addTransactionPreviewPhoto: "Preview photo",
  addTransactionRemovePhoto: "Remove photo",
  addTransactionEmptyTile: "Add photo",
  addTransactionChooseFromLibrary: "Choose from library",
  addTransactionLibrarySubtitle: "Select up to 3 photos from your library, then upload them together.",
  addTransactionLibraryEmptyTile: "Add photo from library",
  addTransactionNoPhotosSelected: "Take at least one photo before uploading.",
  cameraPermissionRequired: "Camera permission is required to take photos. Please enable it in your device settings.",
  mediaLibraryPermissionRequired: "Photo library access is required. Please enable it in your device settings.",
  transactionAdded: "Transaction added",
  receiptUploadError: "Failed to upload receipt. Please try again.",
  receiptsBeingEvaluated: "Receipts are being evaluated\u2026",
  transactionStatusInProgress: "In progress",
  transactionStatusReady: "Ready",
  transactionStatusFailed: "Failed",
  closeSheetAccessibilityLabel: "Close",
  currencyPln: "PLN",
  currencyUsd: "USD",
  currencyEur: "EUR",
  currencyGbp: "GBP",
  dateRangeThisMonth: "This month",
  dateRangeToday: "Today",
  dateRangePick: "Pick",
  dateRangePickSheetTitle: "Choose date range",
  dateRangePickHint: "Tap a start day, then an end day. Tap one day twice for a single day.",
  dateRangePickFromLabel: "From",
  dateRangePickToLabel: "To",
  dateRangePickApply: "Apply",
  singleDatePickSheetTitle: "Choose date",
  singleDatePickHint: "Tap a day to select it.",
  filterByCurrency: "Filter by currency",
  filterByDateRange: "Filter by date range",
  /** Prefix for VAT line on transaction list rows; combined with amount and currency, e.g. "VAT: 12.34 PLN". */
  vatAmountPrefix: "VAT:",
} as const;

export const transactionDetailCopy = {
  receipts: "Receipts",
  items: "Items",
  quantityLabel: "Qty",
  unitPriceLabel: "Unit",
  lineTotalLabel: "Total",
  discountLabel: "Discount",
  editPositionAccessibilityLabel: "Edit position",
  deletePositionAccessibilityLabel: "Remove position",
  deletePositionError: "Could not remove the position. Try again.",
  deleteTransactionAccessibilityLabel: "Delete transaction",
  deleteConfirmTitle: "Delete transaction?",
  deleteConfirmMessage: "This permanently removes the transaction and its receipt data.",
  deleteConfirmAction: "Delete",
  deleteCancelAction: "Cancel",
  deleteError: "Could not delete the transaction. Try again.",
  loadingAccessibilityLabel: "Loading",
  fetchError: "Something went wrong. Please try again later.",
  errorTitle: "Something went wrong",
  errorSubtitle: "Please try again later.",
  goBack: "Go back",
  closeReceiptLightboxAccessibilityLabel: "Close",
  receiptLightboxImageAccessibilityLabel: "Receipt image",
  /** First word for receipt thumbnail a11y; combine with 1-based index: `${prefix} ${n}`. */
  receiptThumbnailLabelPrefix: "Receipt",
  vatNotAvailable: "VAT not available",
  /** Shown on the transaction detail card before amount + currency, e.g. "Total VAT 12.34 PLN". */
  totalVatLabel: "Total VAT",
  vatDetailsSheetTitle: "VAT details",
  vatDetailsIconAccessibilityLabel: "Show VAT breakdown",
  vatDetailsColumnType: "Type",
  vatDetailsColumnRate: "Rate",
  vatDetailsColumnAmount: "Amount",
  /** Appended to tag name for screen readers when the tag link was applied automatically. */
  tagLlmAccessibilitySuffix: "automatically tagged",
  /** Appended to tag name for screen readers when the user applied the tag. */
  tagUserAccessibilitySuffix: "you tagged this",
  /** Section heading above transaction tags on the detail card. */
  tagsSectionTitle: "Tags",
  /** Shown when a ready transaction has no tags yet. */
  tagsEmptyHint: "No tags on this transaction yet.",
  /** Opens the same flow as the edit-tags control. */
  tagsAddButton: "Add tags",
  tagsEditAccessibilityLabel: "Edit tags",
  tagsSheetTitle: "Tags",
  tagsSheetAppliedSection: "Applied tags",
  tagsSheetAvailableSection: "Available tags",
  tagsSheetNoApplied: "No tags applied",
  tagsSheetSaveButton: "Save tags",
  tagsSheetLoadError: "Could not load tags. Try again.",
  tagsSheetAllApplied: "All your tags are on this transaction.",
  tagsSaveSuccess: "Tags updated.",
  tagsSaveError: "Could not update tags. Try again.",
  tagsRemoveAccessibilityLabel: "Remove tag from transaction",
  tagsAddToTransactionAccessibilityLabel: "Add tag to transaction",
  /** Opens create-tag form inside the transaction tags sheet. */
  tagsSheetAddTagButton: "+ Add",
  tagsSheetAddTagAccessibilityLabel: "Add new tag",
  tagsSheetBackFromCreateAccessibilityLabel: "Back to tag list",
} as const;

export const editTransactionCopy = {
  sheetTitle: "Edit transaction",
  saveButton: "Save",
  saveError: "Could not save changes. Try again.",
  editAccessibilityLabel: "Edit transaction",
  closeSheetAccessibilityLabel: "Close",
  storeAddressLabel: "Store address",
  storeAddressPlaceholder: "e.g. 1 Main St",
  totalDiscountLabel: "Total discount",
  totalDiscountPlaceholder: "0.00",
  datePickerDone: "Done",
} as const;

export const addTransactionManualCopy = {
  screenTitle: "Add transaction",
  transactionNameLabel: "Transaction name",
  transactionNamePlaceholder: "e.g. Grocery run",
  storeNameLabel: "Store / merchant",
  storeNamePlaceholder: "e.g. Lidl",
  amountLabel: "Amount",
  amountPlaceholder: "0.00",
  /** Shown under the amount field when it is empty and positions exist (preview of what will be sent). */
  amountFromPositionsHint: "Sum of positions",
  /** Accessibility hint for amount: manual entry vs sum of positions when left empty. */
  amountComputedAccessibilityHint:
    "Enter a total, or leave empty to use the sum of position line totals when positions are added.",
  dateLabel: "Date",
  positionsLabel: "Positions",
  addPositionButton: "Add position",
  positionsEmptyHint: "No positions added yet",
  submitButton: "Add transaction",
  removePositionAccessibilityLabel: "Remove position",
  submitError: "Something went wrong! Try again later.",
} as const;

export const addPositionCopy = {
  sheetTitle: "Add position",
  nameLabel: "Position name",
  namePlaceholder: "e.g. Coffee",
  priceLabel: "Price",
  pricePlaceholder: "0.00",
  quantityLabel: "Quantity",
  quantityPlaceholder: "1",
  discountLabel: "Discount",
  discountPlaceholder: "0.00",
  categoryLabel: "Category",
  categoryPlaceholder: "Select category",
  categorySheetTitle: "Select category",
  submitButton: "Add position",
  closeSheetAccessibilityLabel: "Close",
} as const;

export const editPositionCopy = {
  sheetTitle: "Edit position",
  saveButton: "Save",
  saveError: "Could not save position. Try again.",
  closeSheetAccessibilityLabel: "Close",
} as const;

export const profileCopy = {
  screenTitle: "Profile",
  /** Section heading above the grouped row (similar to reference “Preferences”). */
  settingsSectionTitle: "Settings",
  /** Row label; opens the stack settings screen. */
  settingsRowLabel: "Settings",
  logOut: "Log out",
} as const;

export const userSettingsCopy = {
  fetchFailedUsingDefaults:
    "Could not load your settings. Default preferences are used until the next sign-in.",
} as const;

export const settingsScreenCopy = {
  title: "Settings",
  defaultCurrencyLabel: "Currency",
  /** Shown under the currency section title, above the currency chips. */
  defaultCurrencyHint:
    "Default for spendings and filters. Override anytime with the dashboard currency chips.",
  showVatDetailsLabel: "Show VAT details",
  showVatDetailsHint:
    "When on, VAT totals and breakdown appear on the dashboard, lists, and transaction details.",
  patchError: "Could not update settings. Try again.",
} as const;

export const analyticsCopy = {
  tagsHeading: "Tags",
  tagsLoadError: "Could not load tags. Try again later.",
  tagsEmpty: "No tags yet.",
  addTagButtonAccessibilityLabel: "Add tag",
  createTagSheetTitle: "New tag",
  createTagNameLabel: "Name",
  createTagNamePlaceholder: "e.g. Groceries",
  createTagSubmit: "Create tag",
  createTagSuccess: "Tag added.",
  createTagError: "Could not create tag. Try again.",
  editTagSheetTitle: "Edit tag",
  editTagSubmit: "Save changes",
  editTagSuccess: "Tag updated.",
  editTagError: "Could not update tag. Try again.",
  editTagIconAccessibilityLabel: "Edit tag",
  deleteTagIconAccessibilityLabel: "Delete tag",
  /** Hint for tag chips on the analytics screen. */
  tagChipAccessibilityHint: "Opens tag details.",
  tagDetailCreatedLabel: "Created",
  tagDetailTransactionSingular: "transaction",
  tagDetailTransactionPlural: "transactions",
  tagDetailLoadError: "Could not load this tag. Try again.",
  /** Tag detail empty list — primary action to switch to the dashboard and tag transactions. */
  tagDetailEmptyGoToDashboard: "Go ahead and tag a transaction",
  tagDetailEmptyGoToDashboardAccessibilityLabel: "Go ahead and tag a transaction",
  deleteTagConfirmTitle: "Delete tag?",
  deleteTagConfirmMessage:
    "This removes the tag from your account. It will be removed from any transactions it was linked to.",
  deleteTagConfirm: "Delete",
  deleteTagCancel: "Cancel",
  deleteTagSuccess: "Tag removed.",
  deleteTagError: "Could not delete tag. Try again.",
} as const;

export const placeholderCopy = {
  toBeImplemented: "To be implemented",
} as const;
