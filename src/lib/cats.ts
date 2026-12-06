export type Kind = 'need' | 'want' | 'save' | 'skip'
export const BASE: Record<string, Kind> = {
  'Groceries': 'need', 'Food delivery': 'want', 'Dining out': 'want', 'Shopping': 'want', 'Travel & cabs': 'want', 'Fuel': 'need',
  'Bills & recharges': 'need', 'Rent': 'need', 'EMI & loans': 'need', 'Subscriptions': 'want', 'Health': 'need', 'Entertainment': 'want',
  'Education': 'need', 'Insurance': 'need', 'Investments': 'save', 'Transfers': 'need', 'Other': 'want',
  'To Mom': 'skip', 'Office claim': 'skip', 'Card bill payment': 'skip', 'Refund & cashback': 'skip', 'Money received': 'skip'
}
export const PRESETS: [string, Kind][] = [['Gifts', 'want'], ['Home & kitchen', 'need'], ['Personal care', 'need'], ['Clothing', 'want'], ['Electronics', 'want'], ['Kids', 'need'], ['Pets', 'need'], ['Books & hobbies', 'want']]
const RULES: [string, RegExp][] = [
  ['Card bill payment', /credit card bill|card bill|cc bill|card payment|bill paid.*(axis|hdfc|icici|sbi|card)|payment received|thank you for (your )?payment|bbps.*card/i],
  ['Refund & cashback', /refund|cashback|reversal|reward/i],
  ['Groceries', /instamart|blinkit|zepto|bigbasket|bb ?now|dmart|jiomart|grofers|reliance fresh|more retail|nature.?s basket|spencer|kirana|supermarket|milkbasket|country delight|licious|freshtohome/i],
  ['Food delivery', /swiggy|zomato|eatsure|domino|pizza hut|kfc|mcdonald|faasos|box8|behrouz|magicpin/i],
  ['Shopping', /amazon(?! ?prime)|flipkart|myntra|ajio|nykaa|meesho|tata ?cliq|croma|reliance digital|decathlon|ikea|lifestyle|westside|zara|h&m|uniqlo|pantaloons|max fashion|lenskart|firstcry|snapdeal/i],
  ['Travel & cabs', /uber|\bola\b|rapido|irctc|makemytrip|goibibo|cleartrip|ixigo|indigo|air ?india|vistara|akasa|redbus|metro|oyo|airbnb|yatra|blusmart|namma yatri/i],
  ['Fuel', /petrol|fuel|hpcl|bpcl|indian oil|iocl|shell|nayara|hp pay/i],
  ['Bills & recharges', /electric|bescom|msedcl|tata power|adani|bses|torrent|water|\bgas\b|lpg|indane|bharat gas|broadband|airtel|jio|vodafone|\bvi\b|bsnl|act fibernet|recharge|dth|tata ?play|bill ?desk|bbps/i],
  ['Subscriptions', /netflix|prime|hotstar|disney|spotify|youtube|apple\.com|icloud|google (one|storage|play)|sonyliv|zee5|jiocinema|audible|linkedin|chatgpt|openai|claude|notion|canva/i],
  ['Rent', /\brent\b|nobroker|housing\.com|landlord|maintenance/i],
  ['EMI & loans', /\bemi\b|loan|bajaj fin|home ?credit|kreditbee/i],
  ['Health', /pharm|apollo|1mg|netmeds|medplus|practo|hospital|clinic|diagnostic|\blab\b|cult\.?fit|healthify|dental/i],
  ['Dining out', /restaurant|cafe|starbucks|chaayos|third wave|blue tokai|barbeque|social|\bbar\b|\bpub\b|bakery|haldiram|dineout|eazydiner/i],
  ['Entertainment', /bookmyshow|pvr|inox|district|insider|steam|playstation/i],
  ['Education', /school|college|udemy|coursera|byju|unacademy|tuition/i],
  ['Insurance', /insurance|\blic\b|policybazaar|acko|digit|ergo|star health/i],
  ['Investments', /zerodha|groww|upstox|kuvera|\bsip\b|mutual fund|\bppf\b|\bnps\b|smallcase/i],
  ['Transfers', /upi.*to|transfer|neft|imps/i]
]
export const guess = (t: string) => { for (const [c, r] of RULES) if (r.test(t)) return c; return 'Other' }
export const MARKET = /amazon|flipkart|myntra|ajio|meesho|nykaa|tata ?cliq|snapdeal|jiomart|cred ?store|firstcry|blinkit|zepto|instamart|bigbasket/i
