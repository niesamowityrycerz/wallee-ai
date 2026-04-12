import { dashboardCopy, transactionDetailCopy } from "@/constants/copy";

/** Transaction detail summary tile: `Total VAT <amount>`, or unavailable when `null`. */
export function formatTransactionVatDetailLine(
  total_vat: number | null | undefined,
  currency: string | null | undefined
): string {
  if (total_vat == null) {
    return transactionDetailCopy.vatNotAvailable;
  }
  const amt = Number(total_vat).toFixed(2);
  const rest = typeof currency === "string" && currency.length > 0 ? `${amt} ${currency}` : amt;
  return `${transactionDetailCopy.totalVatLabel} ${rest}`;
}

/** Same as detail unavailable handling; on the list, non-null values use `VAT: <amount>`. */
export function formatTransactionVatListLine(
  total_vat: number | null | undefined,
  currency: string | null | undefined
): string {
  if (total_vat == null) {
    return transactionDetailCopy.vatNotAvailable;
  }
  const amt = Number(total_vat).toFixed(2);
  const rest = typeof currency === "string" && currency.length > 0 ? `${amt} ${currency}` : amt;
  return `${dashboardCopy.vatAmountPrefix} ${rest}`;
}
