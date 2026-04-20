/**
 * Shared API response shapes. Resource-specific types (e.g. Transaction) live with their endpoints or in dedicated type files.
 */

export type TransactionId = number | string;

export type TransactionStatus = "in_progress" | "ready" | "failed";

/** Per–VAT-group line from receipt summary (`GET .../transactions/:id`). */
export interface TransactionVatComponent {
  vat_group: string;
  rate_percent: number;
  vat_amount: number;
}

/** Tag on a transaction (`GET .../transactions/:id` only; not on list). */
export type TransactionTagSource = "user" | "llm";
export type TransactionTagCreatedBy = "account_member" | "llm";

export interface TransactionTag {
  id: number;
  name: string;
  created_by: TransactionTagCreatedBy;
  created_at: string;
  updated_at: string;
  /** Whether this link was applied by the user or automated tagging. */
  source: TransactionTagSource;
}

/** Account-level tag from `GET .../users/:user_id/tags`. */
export interface AccountTag {
  id: number;
  name: string;
  created_by: TransactionTagCreatedBy;
  created_at: string;
  updated_at: string;
  /** Present when `include_tagged_transactions_count` is truthy on the list request. */
  tagged_transactions_count?: number;
}

export interface TagsListResponse {
  tags: AccountTag[];
}

/** PATCH .../transactions/:id/tags — response body. */
export interface UpdateTransactionTagsResponse {
  tags: TransactionTag[];
}

export interface Transaction {
  id: TransactionId;
  user_id: number;
  name: string | null;
  amount: number | null;
  currency: string | null;
  transaction_date?: string | null;
  store_name: string | null;
  store_address?: string | null;
  receipt_image_url?: string | null;
  image_urls?: string[];
  total_discount?: number | null;
  /** Present on list and detail; `null` when not extracted. */
  total_vat?: number | null;
  /** Only on single-transaction response; omitted or empty on list. */
  vat_components?: TransactionVatComponent[];
  products?: TransactionProduct[];
  /** Present on single-transaction response only; sorted by name. */
  tags?: TransactionTag[];
  created_at?: string;
  updated_at?: string;
  status: TransactionStatus;
}

/** GET .../users/:user_id/tags/:id/transactions */
export interface TagTransactionsResponse {
  id: number;
  name: string;
  created_at: string;
  transactions: Transaction[];
}

export interface TransactionsListResponse {
  transactions: Transaction[];
}

/** Query params for GET .../transactions (see backend-endpoints/get_transactions.md). */
export interface TransactionsListFilters {
  currency: string;
  start_date: string;
  end_date: string;
}

/** `GET .../users/:user_id/analytics/spending` — one row per day; see backend-endpoints/get_transactions_daily_spending.md. */
export interface DailySpendingPoint {
  date: string;
  total: number;
}

export interface DailySpendingResponse {
  currency: string;
  start_date: string;
  end_date: string;
  points: DailySpendingPoint[];
}

/** `GET .../users/:user_id/analytics/gross_spending` — one row per day; see backend-endpoints/get_analytics_gross_spending.md. */
export interface GrossSpendingPoint {
  date: string;
  net_total: number;
  vat_total: number;
  gross_total: number;
}

export interface GrossSpendingResponse {
  currency: string;
  start_date: string;
  end_date: string;
  points: GrossSpendingPoint[];
}

/** `GET .../users/:user_id/analytics/spending_by_tag`; see backend-endpoints/get_analytics_spending_by_tag.md. */
export interface SpendingByTagSegment {
  tag_id: number;
  tag_name: string;
  total: number;
  transaction_count: number;
}

export interface SpendingByTagResponse {
  currency: string;
  start_date: string;
  end_date: string;
  segments: SpendingByTagSegment[];
  untagged_total: number;
  untagged_transaction_count: number;
}

/** `GET .../users/:id/analytics/category_pie_configs` */
export interface CategoryPieConfig {
  id: number;
  name: string;
  categories: string[];
  created_at: string;
  updated_at: string;
}

export interface CategoryPieConfigsResponse {
  category_pie_configs: CategoryPieConfig[];
}

/** `GET .../users/:id/analytics/top_categories` */
export interface TopCategoryRow {
  category: string;
  position_count: number;
}

export interface TopCategoriesResponse {
  as_of: string;
  period_days: number;
  categories: TopCategoryRow[];
}

/** `GET .../users/:id/analytics/spending_by_category` */
export interface SpendingByCategorySegment {
  category: string;
  total: number;
  transaction_count: number;
}

export interface SpendingByCategoryResponse {
  currency: string;
  start_date: string;
  end_date: string;
  category_pie_config_id: number;
  segments: SpendingByCategorySegment[];
}

/** Query params for GET .../transactions/summary (see backend-endpoints/get_transactions_summary.md). */
export interface TransactionsSummaryFilters {
  currency: string;
  from_date: string;
  to_date: string;
}

export type TransactionStatusSummary = Pick<Transaction, "id" | "user_id" | "status">;

export interface TransactionStatusesResponse {
  transactions: Transaction[];
}

export interface TransactionsSummary {
  from_date: string;
  to_date: string;
  currency: string;
  transaction_count: number;
  /** Sum of per-transaction VAT for the same filtered set; missing VAT counts as 0. */
  total_vat: number;
  totals: Record<string, number>;
}

export interface TransactionProduct {
  id: number;
  name: string;
  quantity: number;
  unit_price: number;
  /** Line total after discount; authoritative value from the API. */
  total_price: number;
  total_discount: number | null;
  category: string;
}

/** PATCH position response: line fields plus parent transaction totals snapshot. */
export type PatchPositionResponse = TransactionProduct & {
  transaction: {
    total_price: number;
    total_discount: number;
  };
};

/** DELETE position response: parent transaction totals after the line item is removed. */
export interface DestroyPositionResponse {
  transaction: {
    total_price: number;
    total_discount: number | null;
  };
}

export interface PendingTransactionsResponse {
  pending_transactions: number[];
}

/** `GET/PATCH .../users/:id/user_setting` */
export interface UserSetting {
  currency: string;
  show_vat_details: boolean;
  updated_at: string;
}

export interface PatchUserSettingBody {
  currency?: string;
  show_vat_details?: boolean;
}

