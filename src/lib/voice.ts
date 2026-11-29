import type { ParsedVoiceCommand, PaymentMethod, VoiceIntent } from './types'

const numberWords: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10 }
const moneyPattern = /(?:₹|rs\.?|rupees?|रुप(?:ये|ए)?|रु|inr)\s*([\d,]+(?:\.\d+)?)/i
const numberPattern = /\b(\d+(?:\.\d+)?)\b/

function normalized(text: string) {
  return text.toLowerCase().replace(/,/g, '').replace(/[।,!?]/g, ' ').replace(/\s+/g, ' ').trim()
}

function extractAmount(text: string) {
  const explicit = normalized(text).match(moneyPattern)
  if (explicit) return Number(explicit[1])
  const amountWords = normalized(text).match(numberPattern)
  return amountWords ? Number(amountWords[1]) : null
}

function extractQuantity(text: string) {
  const lower = normalized(text)
  const unitMatch = lower.match(/(?:of|packets?|pieces?|kg|kilos?|litres?|liters?|units?|का|की|के|पैकेट|किलो)\s*(\d+(?:\.\d+)?)/i)
  if (unitMatch) return Number(unitMatch[1])
  for (const [word, value] of Object.entries(numberWords)) if (lower.includes(word)) return value
  const number = lower.match(numberPattern)
  return number ? Number(number[1]) : null
}

function extractProduct(text: string) {
  const clean = text.replace(/(?:record|add|sell|sale|inventory|stock|of|to|for|at|rupees?|rs\.?|₹|today|aaj|mein|me|दर्ज|करो|जोड़ो|बिक्री|स्टॉक|रुपये|का|की|के|खर्च|expense|spent|show|how much|did i|sell|spend|this week|today)/gi, ' ').replace(/\d+(?:[.,]\d+)?/g, ' ').replace(/\s+/g, ' ').trim()
  return clean.length > 2 ? clean : ''
}

function findIntent(text: string): VoiceIntent {
  const lower = normalized(text)
  if (/(how much|what|show|total|kitna|कितना|कितने|कितनी)/i.test(lower) && /(sell|sales|bikri|बेच|बिक्री)/i.test(lower)) return 'check_sales'
  if (/(how much|what|show|total|kitna|कितना|कितने|कितनी|spend|spent|खर्च)/i.test(lower) && /(expense|spent|kharcha|खर्च)/i.test(lower)) return 'check_expenses'
  if (/(low|running low|stock|inventory|स्टॉक|साठा|दास्?त|कम)/i.test(lower) && /(show|check|which|कौन|कम)/i.test(lower)) return 'check_stock'
  if (/(summary|today's business|daily|सारांश|आज का)/i.test(lower)) return 'daily_summary'
  if (/(search|find|look for|ढूंढ|खोज)/i.test(lower)) return 'search_product'
  if (/(expense|spent|kharcha|खर्च|बिजली|electricity|petrol|fuel|rent|भाड़ा|किराया)/i.test(lower)) return 'add_expense'
  if (/(inventory|stock|add stock|जोड़ो|स्टॉक|साठा|दास्?त)/i.test(lower) && !/(sell|sale|बिक्री|बेच)/i.test(lower)) return 'add_inventory'
  if (/(sale|sell|sold|bikri|बेचा|बिक्री|बेच)/i.test(lower)) return 'add_sale'
  return 'unknown'
}

function categoryFrom(text: string) {
  const lower = normalized(text)
  if (/electricity|बिजली|वीज|மின்சாரம்|విద్యుత్|ವಿದ್ಯುತ್|વીજળી/.test(lower)) return 'electricity'
  if (/petrol|fuel|transport|यात्रा|प्रवास|போக்குவரத்து|రవాణా|ಸಾರಿಗೆ|પરિવહન/.test(lower)) return 'transportation'
  if (/rent|किराया|भाडे|வாடகை|అద్దె|ಬಾಡಿಗೆ|ભાડું/.test(lower)) return 'rent'
  if (/staff|salary|कर्मचारी|पगार/.test(lower)) return 'staff'
  if (/purchase|खरीद|खरेदी/.test(lower)) return 'purchases'
  return 'other'
}

function paymentFrom(text: string): PaymentMethod | null {
  const lower = normalized(text)
  if (/upi|gpay|phonepe|paytm/.test(lower)) return 'upi'
  if (/card|कार्ड/.test(lower)) return 'card'
  if (/cash|नकद|रोख/.test(lower)) return 'cash'
  return null
}

export function parseCommand(text: string, date = new Date().toISOString().slice(0, 10)): ParsedVoiceCommand {
  const intent = findIntent(text)
  const amount = extractAmount(text)
  const quantity = extractQuantity(text)
  const productName = extractProduct(text)
  const category = categoryFrom(text)
  const paymentMethod = paymentFrom(text)
  const missing: string[] = []
  if (intent === 'add_sale' && amount === null && !productName) missing.push('sale amount or product')
  if (intent === 'add_expense' && amount === null) missing.push('expense amount')
  if (intent === 'add_inventory' && !productName) missing.push('product name')
  if (intent === 'add_inventory' && quantity === null) missing.push('quantity')
  if (intent === 'unknown') missing.push('a clear action, such as sale, expense, stock, or summary')
  const explanations: Record<VoiceIntent, string> = {
    add_sale: amount !== null ? `Record a ${amount > 0 ? '₹' + amount : ''} sale${productName ? ` for ${productName}` : ''}.` : 'Record a sale.',
    add_expense: amount !== null ? `Record a ₹${amount} ${category} expense.` : 'Record an expense.',
    add_inventory: quantity !== null ? `Add ${quantity} ${productName || 'units'} to stock.` : 'Add stock to inventory.',
    check_sales: 'Show sales for the current period.',
    check_expenses: 'Show expenses for the current period.',
    check_stock: 'Show products that are low in stock.',
    search_product: `Search products${productName ? ` for “${productName}”` : ''}.`,
    daily_summary: 'Show today’s business summary.',
    unknown: 'I could not match that to a DukaanDost action yet.',
  }
  return { intent, confidence: intent === 'unknown' ? 0.28 : missing.length ? 0.64 : 0.92, amount, quantity, productName, category, date, paymentMethod, missing, explanation: explanations[intent] }
}

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechWindow = Window & { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike }

export function browserSpeechSupported() {
  const speechWindow = window as SpeechWindow
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition)
}

export function createSpeechRecognition(language: string, onText: (text: string) => void, onError: (message: string) => void, onEnd: () => void) {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
  if (!Constructor) return null
  const recognition = new Constructor()
  recognition.lang = language
  recognition.continuous = false
  recognition.interimResults = false
  recognition.onresult = (event) => onText(event.results[0][0].transcript)
  recognition.onerror = (event) => onError(event.error === 'not-allowed' ? 'permission' : event.error)
  recognition.onend = onEnd
  return recognition
}
