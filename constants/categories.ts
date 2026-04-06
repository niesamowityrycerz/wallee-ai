export const TRANSACTION_CATEGORIES = [
  "groceries",
  "beverages",
  "dairy",
  "bakery",
  "meat_and_seafood",
  "fruits_and_vegetables",
  "snacks_and_sweets",
  "frozen_foods",
  "household_and_cleaning",
  "personal_care",
  "health_and_pharmacy",
  "electronics",
  "clothing_and_apparel",
  "alcohol_and_tobacco",
  "pet_supplies",
  "office_supplies",
  "home_and_garden",
  "toys_and_games",
  "books_and_magazines",
  "restaurant_and_dining",
  "transportation",
  "entertainment",
  "other",
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export function formatCategoryLabel(category: string): string {
  const spaced = category.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
