// Small category marks for lists. Custom categories get a tag.
const I: Record<string, string> = {
  'Groceries': '🛒', 'Food delivery': '🛵', 'Dining out': '🍽️', 'Shopping': '🛍️', 'Travel & cabs': '🚕', 'Fuel': '⛽',
  'Bills & recharges': '💡', 'Rent': '🏠', 'EMI & loans': '🏦', 'Subscriptions': '🔁', 'Health': '💊', 'Entertainment': '🎬',
  'Education': '📚', 'Insurance': '🛡️', 'Investments': '📈', 'Transfers': '↔️', 'Other': '•', 'To Mom': '🤍', 'Office claim': '💼',
  'Card bill payment': '💳', 'Refund & cashback': '↩️', 'Money received': '⬇️',
  'Gifts': '🎁', 'Home & kitchen': '🍳', 'Personal care': '🧴', 'Clothing': '👗', 'Electronics': '🔌', 'Kids': '🧸', 'Pets': '🐾', 'Books & hobbies': '🎨', 'Taxi / auto': '🛺',
}
export const icon = (c: string) => I[c] ?? (/(cab|taxi|auto)/i.test(c) ? '🛺' : /gift/i.test(c) ? '🎁' : '🏷️')
