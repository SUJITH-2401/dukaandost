import { convertIndicDigits, normalizeSpokenNumbers } from './numbers'
import { localizeProductName } from './productDisplay'
import { findBestProductMatch, localDateIso, offsetLocalDateIso } from './storage'
import type {
  ConversationContext,
  DataMode,
  LanguageCode,
  ParsedVoiceCommand,
  PaymentMethod,
  Product,
  VoiceIntent,
} from './types'

export { convertIndicDigits, normalizeSpokenNumbers }

export { getStructuredTemplates, getStructuredUiCopy } from './localizedTemplates'
export type { StructuredTemplate, StructuredUiCopy } from './localizedTemplates'
export {
  buildGuidancePrompt,
  CHECK_OPTION_IDS,
  FIELD_SEQUENCE_BY_ACTION,
  getDirectStepQuestion,
  getGuidedLangPack,
  getWrongLanguageWarning,
  GUIDED_ACTION_SCHEMAS,
  isSkipAnswer,
} from './guidedActions'
export type { CheckOptionId, ControlSubOptionId, GuidedActionId, GuidedLangPack, WizardFieldKey } from './guidedActions'
import { buildGuidancePrompt, type GuidedActionId } from './guidedActions'
import { getStructuredTemplates, getStructuredUiCopy } from './localizedTemplates'

export const STRUCTURED_TEMPLATES = getStructuredTemplates('en')

const SLOT_KEYS = [
  'action',
  'item',
  'product',
  'name',
  'qty',
  'quantity',
  'stock',
  'selling_price',
  'cost_price',
  'price',
  'amount',
  'cost',
  'min',
  'category',
  'payment',
  'method',
  'customer',
  'phone',
  'date',
  'period',
  'target',
  'view',
  'lang',
  'language',
  'mode',
  'format',
  'note',
  'reason',
  'topic',
] as const

const SLOT_KEY_SET = new Set<string>(SLOT_KEYS)
const SLOT_KEY_ALTERNATION = SLOT_KEYS.join('|')

const COLON_MARKER_RE = new RegExp(`(?:^|\\s)(${SLOT_KEY_ALTERNATION})\\s*:\\s*`, 'gi')
const SPOKEN_COLON_RE = new RegExp(`(?:^|\\s)(${SLOT_KEY_ALTERNATION})\\s+colon\\s+`, 'gi')
const ACTION_NAMES_PATTERN =
  'new\\s+sale|new\\s+item|new\\s+product|create\\s+product|add\\s+item|update\\s+price|set\\s+price|edit\\s+price|update\\s+item|add\\s+stock|credit\\s+payment|pay\\s+udhaar|new\\s+customer|add\\s+customer|new_sale|new_item|new_product|create_product|add_item|update_price|set_price|edit_price|update_item|add_stock|credit_payment|pay_udhaar|udhaar_paid|new_customer|add_customer|sale|sell|expense|spend|stock|restock|inventory|price|customer|repayment|udar|udhaar|udhar|check|report|ask|search|control|open|view|go|navigate|language|lang|mode|workspace|export|backup|undo|revert|confirm|cancel'
const SPOKEN_ACTION_HEADER_RE = new RegExp(`^action\\s+(${ACTION_NAMES_PATTERN})(?=$|\\s|[,.;!?])`, 'i')
const BARE_ACTION_HEADER_RE = new RegExp(`^(${ACTION_NAMES_PATTERN})(?=$|\\s|[,.;!?])`, 'i')
const SPOKEN_KEY_SPLIT_RE = new RegExp(`(?:^|\\s)(${SLOT_KEY_ALTERNATION})(?=\\s+[^\\s])`, 'gi')

function replaceKeywordTokens(input: string, pattern: string, replacement: string): string {
  const re = new RegExp(`(^|[\\s,.;:!?'"()-])(?:${pattern})(?=$|[\\s,.;:!?'"()-])`, 'gi')
  return input.replace(re, `$1 ${replacement} `)
}

function normalizeSpokenSlotKeywords(input: string): string {
  let out = input
    .trim()
    .replace(/(\d)\.(\d)/g, '$1__DD_DEC__$2')
    .replace(/\./g, ' ')
    .replace(/__DD_DEC__/g, '.')
    .replace(/\s*[=]\s*/g, ' ')
    .replace(/\s+-\s+(?!\d)/g, ' ')
    .replace(/[,।!?—–]+/g, ' ')

  // Multi-word action & slot phrases (must come before single-word replacements)
  const tokenPairs: Array<[string, string]> = [
    ['new\\s*sale|కొత్త\\s*అమ్మకం|नई\\s*बिक्री|नवीन\\s*विक्री|নতুন\\s*বিক্রি|புதிய\\s*விற்பனை|ಹೊಸ\\s*ಮಾರಾಟ|નવું\\s*વેચાણ', 'new sale'],
    ['న్యూ\\s*ఐటమ్|కొత్త\\s*ఐటమ్|కొత్త\\s*వస్తువు|न्यू\\s*आइटम|नया\\s*आइटम|नई\\s*वस्तु|नवीन\\s*वस्तू|নতুন\\s*পণ্য|புதிய\\s*பொருள்|ಹೊಸ\\s*ವಸ್ತು|નવી\\s*વસ્તુ', 'new item'],
    ['అప్‌?డేట్\\s*ప్రైస్|ధర\\s*మార్పు|अपडेट\\s*प्राइस|मूल्य\\s*बदलें|किंमत\\s*बदला|দাম\\s*বদলান|விலை\\s*மாற்று|ಬೆಲೆ\\s*ಬದಲಿಸಿ|કિંમત\\s*બદલો', 'update price'],
    ['అప్పు\\s*చెల్లింపు|ఉధార్\\s*చెల్లింపు|उधार\\s*वापसी|उधारी\\s*परतफेड|বাকি\\s*পরিশোধ|கடன்\\s*திருப்பி|ಸಾಲ\\s*ಮರುಪಾವತಿ|ઉધાર\\s*ચુકવણી', 'repayment'],
    ['selling\\s*price|అమ్మకపు\\s*ధర|విక్రయ\\s*ధర|बिक्री\\s*मूल्य|विक्री\\s*मूल्य|विक्री\\s*किंमत|বিক্রয়\\s*দাম|விற்பனை\\s*விலை|ಮಾರಾಟ\\s*ಬೆಲೆ|વેચાણ\\s*કિંમત', 'selling_price'],
    ['cost\\s*price|కొనుగోలు\\s*ధర|అసలు\\s*ధర|खरीद\\s*मूल्य|लागत\\s*मूल्य|खरेदी\\s*किंमत|কেনা\\s*দাম|அடக்க\\s*விலை|வாங்கிய\\s*விலை|ಖರೀದಿ\\s*ಬೆಲೆ|ખરીદ\\s*કિંમત|ఖర్చు\\s*ధర', 'cost_price'],
    ['పిఛ్లా\\s*హటాఓ|पिछला\\s*हटाओ|मागे\\s*घ्या|বাতিল\\s*করুন|మీట్టమై|ಹಿಂದಕ್ಕೆ|પાછું\\s*લાવો|వెనక్కి|మీட்டமை', 'undo'],
    // Leading action verbs (all 8 languages)
    ['యాక్షన్|చర్య|एक्शन|ऐक्शन|कार्य|कृती|কাজ|செயல்|ಕ್ರಿಯೆ|ક્રિયા', 'action'],
    ['నియంత్రణ|नियंत्रण|कंट्रोल|নিয়ন্ত্রণ|கட்டுப்பாடு|ನಿಯಂತ್ರಣ|નિયંત્રણ', 'control'],
    // Action types & check targets
    ['సేల్|అమ్మకం|सेल|बिक्री|विक्री|বিক্রি|விற்பனை|ಮಾರಾಟ|વેચાણ', 'sale'],
    ['సేల్స్|అమ్మకాలు|सेल्स', 'sales'],
    ['ఎక్స్‌?పెన్స్|ఖర్చు|ఖర్చులు|एक्सपेंस|खर्च|খরচ|செலவு|ವೆಚ್ಚ|ખર્ચ', 'expense'],
    ['స్టాక్|ఇన్వెంటరీ|स्टॉक|इन्वेंटरी|साठा|স্টক|சரக்கு|ದಾಸ್ತಾನು|સ્ટોક', 'stock'],
    ['సమ్మరీ|సారాంశం|समरी|सारांश|সারাংশ|சுருக்கம்|ಸಾರಾಂಶ|સારાંશ', 'summary'],
    ['ప్రాఫిట్|లాభం|प्रॉफिट|लाभ|नफा|লাভ|லாபம்|ಲಾಭ|નફો', 'profit'],
    ['లావాదేవీలు|లావాదేవీ|लेनदेन|व्यवहार|লেনদেন|பரிவர்த்தனை|ವಹಿವಾಟು|વ્યવહાર', 'transaction'],
    ['చెక్|జాంచ్|जांच|जाँच|तपासा|পরীক্ষা|சரிபார்|ಪರಿಶೀಲಿಸಿ|તપાસો', 'check'],
    ['ఓపెన్|తెరువు|ओपन|खोलें|उघडा|খুলুন|திற|ತೆರೆ|ખોલો', 'open'],
    ['భాష|भाषा|ভাষা|மொழி|ಭಾಷೆ|ભાષા', 'language'],
    ['మోడ్|मोड|মোড|முறை|ಮೋಡ್|મોડ', 'mode'],
    ['ఎక్స్‌?పోర్ట్|एक्सपोर्ट|निर्यात|এক্সপোর্ট|ஏற்றுமதி|ರಫ್ತು|નિકાસ', 'export'],
    ['ఉధార్|అప్పు|उधार|उधारी|বাকি|கடன்|ಸಾಲ|ઉધાર', 'udhaar'],
    // Slot field keys
    ['ఐటమ్|వస్తువు|आइटम|वस्तु|वस्तू|পণ্য|பொருள்|ವಸ್ತು|વસ્તુ', 'item'],
    ['క్వాంటిటీ|సంఖ్య|परिमाण|मात्रा|प्रमाण|পরিমাণ|அளவு|ಪ್ರಮಾಣ|જથ્થો', 'qty'],
    ['ప్రైస్|ధర|प्राइस|मूल्य|दाम|किंमत|দাম|விலை|ಬೆಲೆ|કિંમત', 'price'],
    ['అమౌంట్|మొత్తం|अमाउंट|राशि|रक्कम|টাকা|தொகை|ಮೊತ್ತ|રકમ', 'amount'],
    ['పేమెంట్|చెల్లింపు|पेमेंट|भुगतान|கட்டணம்|ಪಾವತಿ|ચુકવણી', 'payment'],
    ['కస్టమర్|కస్టమర్లు|कस्टमर|ग्राहक|গ্রাহক|வாடிக்கையாளர்|ಗ್ರಾಹಕ|ગ્રાહક', 'customer'],
    ['పేరు|नाम|नाव|নাম|பெயர்|ಹೆಸರು|નામ', 'name'],
    ['కేటగిరీ|విభాగం|कैटेगरी|श्रेणी|विभाग|বিভাগ|வகை|ವಿಭಾಗ|શ્રેણી', 'category'],
    ['నోట్|గమనిక|नोट|नोंद|নোট|குறிப்பு|ಟಿಪ್ಪಣಿ|નોંધ', 'note'],
    ['ఫోన్|फोन|ফোন|போன்|ಫೋನ್|ફોન', 'phone'],
    ['టార్గెట్|टारगेट', 'target'],
    // Common slot values
    ['యూపీఐ|यूपीआई|यूपीआय|ইউপিআই|யுபிஐ|ಯುಪಿಐ|યુપીઆઈ', 'upi'],
    ['క్యాష్|నగదు|कैश|नकद|रोख|নগদ|ரொக்கம்|ನಗದು|રોકડ', 'cash'],
    ['కార్డ్|కార్డు|कार्ड|কার্ড|கார்டு|ಕಾರ್ಡ್|કાર્ડ', 'card'],
  ]

  for (const [pattern, replacement] of tokenPairs) {
    out = replaceKeywordTokens(out, pattern, replacement)
  }

  return out.replace(/\s+/g, ' ').trim()
}

function normalizeSlotAliases(rawKey: string): string {
  const k = rawKey.toLowerCase().trim()
  if (k === 'product') return 'item'
  if (k === 'quantity') return 'qty'
  if (k === 'selling_price') return 'price'
  if (k === 'cost_price') return 'cost'
  if (k === 'method') return 'payment'
  if (k === 'reason') return 'note'
  if (k === 'language') return 'lang'
  return k
}

function canonicalizeSpokenAction(rawAction: string): string {
  const act = rawAction.toLowerCase().replace(/\s+/g, '_').trim()
  if (act === 'new_sale') return 'sale'
  if (act === 'new_product' || act === 'create_product' || act === 'add_item') return 'new_item'
  if (act === 'price' || act === 'set_price' || act === 'edit_price' || act === 'update_item') return 'update_price'
  if (act === 'add_stock') return 'stock'
  if (act === 'udar' || act === 'udhaar' || act === 'udhar' || act === 'credit_payment' || act === 'pay_udhaar') {
    return 'repayment'
  }
  if (act === 'new_customer' || act === 'add_customer') return 'customer'
  return act
}

function defaultPrimarySlotForAction(action: string): string | null {
  if (['sale', 'sell', 'new_item', 'stock', 'restock', 'inventory', 'update_price', 'search'].includes(action)) {
    return 'item'
  }
  if (action === 'expense' || action === 'spend') return 'category'
  if (action === 'customer') return 'name'
  if (action === 'repayment' || action === 'udhaar_paid') return 'customer'
  if (action === 'open' || action === 'view' || action === 'go' || action === 'navigate') return 'view'
  if (action === 'language' || action === 'lang') return 'lang'
  if (action === 'mode' || action === 'workspace') return 'mode'
  if (action === 'export' || action === 'backup') return 'format'
  if (action === 'check' || action === 'report' || action === 'ask') return 'target'
  return null
}

/**
 * Extracts tagged key:value slots from colon-formatted strings
 * (`action:sale item:Tata Tea qty:5 price:480`) or spoken action commands
 * (`action sale, item Tata Tea, qty 5, price 480`, bare `sale`, `Action: Udar, Customer: Raju, Amount: 100`).
 */
export function extractTaggedSlots(rawInput: string): Record<string, string> | null {
  const preNormalized = normalizeSpokenSlotKeywords(rawInput)
  if (!preNormalized) return null

  const working = preNormalized
    .replace(SPOKEN_COLON_RE, (_, key: string) => ` ${key}:`)
    .trim()

  // Mode A: explicit key:value delimiters present (`action:sale ...` or `action:control ...`)
  COLON_MARKER_RE.lastIndex = 0
  const colonMatches = Array.from(working.matchAll(COLON_MARKER_RE))
  if (colonMatches.length > 0) {
    const firstIdx = colonMatches[0].index ?? 0
    if (working.slice(0, firstIdx).trim()) return null

    const slots: Record<string, string> = {}
    for (let i = 0; i < colonMatches.length; i += 1) {
      const m = colonMatches[i]
      const rawKey = m[1]
      const key = normalizeSlotAliases(rawKey)
      if (!SLOT_KEY_SET.has(rawKey.toLowerCase())) continue
      const valStart = (m.index ?? 0) + m[0].length
      const valEnd = i + 1 < colonMatches.length ? (colonMatches[i + 1].index ?? working.length) : working.length
      const val = working.slice(valStart, valEnd).trim()
      if (val) slots[key] = val
    }
    if (slots.action) {
      const ctrlMatch = slots.action.match(/^control\s+(open|view|language|lang|mode|workspace|undo|revert)(?:\s+(.+))?$/i)
      if (ctrlMatch) {
        slots.action = canonicalizeSpokenAction(ctrlMatch[1])
        const ctrlVal = (ctrlMatch[2] ?? '').trim()
        if (ctrlVal) {
          const pk = defaultPrimarySlotForAction(slots.action)
          if (pk) slots[pk] = ctrlVal
        }
      } else {
        slots.action = canonicalizeSpokenAction(slots.action)
      }
    }
    return Object.keys(slots).length > 0 ? slots : null
  }

  // Mode B: spoken format starting with `action <verb...>` OR bare known action (`sale`, `udar`, `control`, `check`, etc.)
  let headerMatch = working.match(SPOKEN_ACTION_HEADER_RE)
  let bareMode = false
  if (!headerMatch) {
    const bareCandidate = working.match(BARE_ACTION_HEADER_RE)
    if (bareCandidate) {
      const restPreview = working.slice(bareCandidate[0].length).trim()
      const bareAction = canonicalizeSpokenAction(bareCandidate[1])
      const startsWithSlot = new RegExp(`^(?:${SLOT_KEY_ALTERNATION})(?=\\s+[^\\s])`, 'i').test(restPreview)
      const isBareCheckTarget =
        bareAction === 'check' &&
        /^(?:sales|sale|expenses|expense|spend|profit|margin|stock|inventory|all_stock|credit|udhaar|udhar|due|summary|earnings|snapshot|payments|payment|breakdown|top|top_products|bestsellers|transaction|transactions|recent|history|increasing|increasing_expenses|trends|insights|alerts|audit|movements|search|product|help|capabilities|guide)(?=$|\s)/i.test(
          restPreview,
        )
      const isBareControlSub =
        bareAction === 'control' && /^(?:open|view|language|lang|mode|workspace|undo|revert)(?=$|\s)/i.test(restPreview)
      if (!restPreview || startsWithSlot || isBareCheckTarget || isBareControlSub) {
        headerMatch = bareCandidate
        bareMode = true
      }
    }
  }

  if (headerMatch) {
    let canonAction = canonicalizeSpokenAction(headerMatch[1])
    const slots: Record<string, string> = { action: canonAction }
    let rest = working.slice(headerMatch[0].length).trim()
    if (!rest) return slots

    // Handle `action control <open|language|mode|undo> <value>` seamlessly
    if (canonAction === 'control') {
      const controlSubMatch = rest.match(/^(open|view|language|lang|mode|workspace|undo|revert)(?=$|\s)/i)
      if (controlSubMatch) {
        canonAction = canonicalizeSpokenAction(controlSubMatch[1])
        slots.action = canonAction
        rest = rest.slice(controlSubMatch[0].length).trim()
        if (!rest) return slots
      }
    }

    // When speaking "action check stock rice" or "action check transaction", extract the check target first
    if (canonAction === 'check' || canonAction === 'report' || canonAction === 'ask') {
      const checkTargetMatch = rest.match(
        /^(sales|sale|expenses|expense|spend|profit|margin|stock|inventory|all_stock|credit|udhaar|udhar|due|summary|earnings|snapshot|payments|payment|breakdown|top|top_products|bestsellers|transaction|transactions|recent|history|increasing|increasing_expenses|trends|insights|alerts|audit|movements|search|product|help|capabilities|guide)(?=$|\s)/i,
      )
      if (checkTargetMatch) {
        slots.target = checkTargetMatch[1].toLowerCase()
        rest = rest.slice(checkTargetMatch[0].length).trim()
        if (!rest) return slots
      }
    }

    SPOKEN_KEY_SPLIT_RE.lastIndex = 0
    const spokenMatches = Array.from(rest.matchAll(SPOKEN_KEY_SPLIT_RE))

    const firstSlotIdx = spokenMatches.length > 0 ? (spokenMatches[0].index ?? rest.length) : rest.length
    const leadingValue = rest.slice(0, firstSlotIdx).trim()
    if (leadingValue && !bareMode) {
      if (canonAction === 'check' && slots.target) {
        if (slots.target === 'credit' || slots.target === 'udhaar' || slots.target === 'udhar') {
          slots.customer = leadingValue
        } else if (slots.target === 'help') {
          slots.topic = leadingValue
        } else {
          slots.item = leadingValue
        }
      } else {
        const primaryKey = defaultPrimarySlotForAction(canonAction)
        if (primaryKey) slots[primaryKey] = leadingValue
      }
    } else if (leadingValue && bareMode) {
      if (canonAction === 'check' && slots.target) {
        slots.item = leadingValue
      } else if (['open', 'view', 'language', 'lang', 'mode', 'workspace'].includes(canonAction)) {
        const primaryKey = defaultPrimarySlotForAction(canonAction)
        if (primaryKey) slots[primaryKey] = leadingValue
      }
    }

    for (let i = 0; i < spokenMatches.length; i += 1) {
      const m = spokenMatches[i]
      const key = normalizeSlotAliases(m[1])
      const valStart = (m.index ?? 0) + m[0].length
      const valEnd = i + 1 < spokenMatches.length ? (spokenMatches[i + 1].index ?? rest.length) : rest.length
      const val = rest.slice(valStart, valEnd).trim()
      if (val) slots[key] = val
    }
    return slots
  }

  return null
}

function parseSlotNumber(raw: string | undefined): number | null {
  if (!raw) return null
  const normalized = normalizeSpokenNumbers(raw)
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(
      /(?:₹|rs\.?|rupees?|rupee|rupaye|inr|रुप(?:ये|ए|या)?|రూపాయలు|రూపాయలకు|రూపాయల|টাকা|ரூபாய்|ರೂಪಾಯಿ|રૂપિયા)/gi,
      ' ',
    )
    .trim()
  const match = normalized.match(/(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)/i)
  if (!match) return null
  const num = Number(match[1])
  return Number.isFinite(num) ? num : null
}

function mapActionToIntent(actionRaw: string, targetRaw?: string): VoiceIntent {
  const act = actionRaw.toLowerCase().trim()
  const tgt = (targetRaw ?? '').toLowerCase().trim()

  if (act === 'sale' || act === 'sell') return 'add_sale'
  if (act === 'expense' || act === 'spend') return 'add_expense'
  if (act === 'new_item' || act === 'new_product' || act === 'create_product' || act === 'add_item') {
    return 'create_product'
  }
  if (act === 'stock' || act === 'add_stock' || act === 'restock' || act === 'inventory') return 'add_inventory'
  if (act === 'update_price' || act === 'set_price' || act === 'edit_price' || act === 'update_item') {
    return 'update_product'
  }
  if (act === 'customer' || act === 'new_customer' || act === 'add_customer') return 'create_customer'
  if (act === 'repayment' || act === 'credit_payment' || act === 'pay_udhaar' || act === 'udhaar_paid') {
    return 'add_credit_payment'
  }
  if (act === 'search') return 'search_product'
  if (act === 'open' || act === 'view' || act === 'go' || act === 'navigate') return 'navigate_view'
  if (act === 'language' || act === 'lang') return 'switch_language'
  if (act === 'mode' || act === 'workspace') return 'switch_mode'
  if (act === 'export' || act === 'backup') return 'export_data'
  if (act === 'undo' || act === 'revert') return 'undo_last'
  if (act === 'confirm') return 'confirm_action'
  if (act === 'cancel') return 'cancel_action'

  if (act === 'check' || act === 'report' || act === 'ask') {
    if (tgt === 'sales' || tgt === 'sale') return 'check_sales'
    if (tgt === 'expenses' || tgt === 'expense' || tgt === 'spend') return 'check_expenses'
    if (tgt === 'profit' || tgt === 'margin') return 'check_profit'
    if (tgt === 'stock' || tgt === 'inventory' || tgt === 'all_stock') return 'check_stock'
    if (tgt === 'credit' || tgt === 'udhaar' || tgt === 'udhar' || tgt === 'due') return 'check_credit'
    if (tgt === 'summary' || tgt === 'earnings' || tgt === 'snapshot') return 'daily_summary'
    if (tgt === 'payments' || tgt === 'payment' || tgt === 'breakdown') return 'payment_breakdown'
    if (tgt === 'top' || tgt === 'top_products' || tgt === 'bestsellers') return 'top_products'
    if (tgt === 'transaction' || tgt === 'transactions' || tgt === 'recent' || tgt === 'history') {
      return 'recent_transactions'
    }
    if (tgt === 'increasing' || tgt === 'increasing_expenses' || tgt === 'trends') return 'increasing_expenses'
    if (tgt === 'insights' || tgt === 'alerts') return 'shop_insights'
    if (tgt === 'audit' || tgt === 'movements') return 'audit_history'
    if (tgt === 'search' || tgt === 'product') return 'search_product'
    if (tgt === 'help' || tgt === 'capabilities' || tgt === 'guide' || tgt === 'udhaar_help' || tgt === 'profit_help') {
      return 'site_help'
    }
    return 'choose_check_option'
  }

  if (act === 'control') {
    if (tgt === 'undo' || tgt === 'revert') return 'undo_last'
    return 'choose_control_option'
  }

  return 'unknown'
}

function parsePaymentSlot(raw: string | undefined): PaymentMethod | null {
  if (!raw) return null
  const val = raw.toLowerCase().trim()
  if (/credit|udhaar|udhar|baaki|due|అప్పు|उधार/.test(val)) return 'credit'
  if (/upi|gpay|phonepe|paytm|bhim|qr/.test(val)) return 'upi'
  if (/card|debit|credit card/.test(val)) return 'card'
  if (/cash|नकद|నగదు/.test(val)) return 'cash'
  return null
}

function parseDateAndPeriodSlot(dateRaw?: string, periodRaw?: string): {
  periodKey: 'today' | 'yesterday' | '7d' | '30d'
  date: string
} {
  const combined = `${dateRaw ?? ''} ${periodRaw ?? ''}`.toLowerCase().trim()
  const isoMatch = combined.match(/\b(\d{4}-\d{2}-\d{2})\b/)
  if (isoMatch) return { periodKey: 'today', date: isoMatch[1] }
  if (/yesterday|kal|నిన్న|कल/.test(combined)) return { periodKey: 'yesterday', date: offsetLocalDateIso(1) }
  if (/7d|week|7 days/.test(combined)) return { periodKey: '7d', date: localDateIso() }
  if (/30d|month|30 days/.test(combined)) return { periodKey: '30d', date: localDateIso() }
  return { periodKey: 'today', date: localDateIso() }
}

function parseViewSlot(raw: string | undefined): ParsedVoiceCommand['targetView'] | undefined {
  if (!raw) return undefined
  const v = raw.toLowerCase().trim()
  if (/^(overview|home|dashboard|హోమ్|సారాంశం|होम)$/.test(v)) return 'overview'
  if (/^(assistant|voice|dost|అసిస్టెంట్|सहायक)$/.test(v)) return 'assistant'
  if (/^(sales|sale|billing|సేల్స్|అమ్మకాలు|बिक्री|विक्री)$/.test(v)) return 'sales'
  if (/^(inventory|products|stock|ఇన్వెంటరీ|స్టాక్|इन्वेंटरी|स्टॉक|साठा)$/.test(v)) return 'inventory'
  if (/^(expenses|expense|ఖర్చులు|खर्च)$/.test(v)) return 'expenses'
  if (/^(customers|customer|udhaar|credit|కస్టమర్లు|ग्राहक)$/.test(v)) return 'customers'
  if (/^(settings|setting|preferences|సెట్టింగ్స్|సెట్టింగులు|सेटिंग्स)$/.test(v)) return 'settings'
  return undefined
}

function parseLanguageSlot(raw: string | undefined): LanguageCode | undefined {
  if (!raw) return undefined
  const l = raw.toLowerCase().trim()
  if (/^(en|english|ఇంగ్లీష్|ఇంగ్లీషు|अंग्रेजी|अँग्रेजी|इंग्लिश|इंग्रजी|ইংরেজি|ஆங்கிலம்|ಇಂಗ್ಲಿಷ್|અંગ્રેજી)$/.test(l)) {
    return 'en'
  }
  if (/^(hi|hindi|हिन्दी|हिंदी|హిందీ|হিন্দি|இந்தி|ಹಿಂದಿ|હિન્દી)$/.test(l)) return 'hi'
  if (/^(te|telugu|తెలుగు|तेलुगु|তেলেগু|தெலுங்கு|ತೆಲುಗು|તેલુગુ)$/.test(l)) return 'te'
  if (/^(mr|marathi|मराठी|మరాఠీ|মারাঠি|மராத்தி|ಮರಾಠಿ|મરાઠી)$/.test(l)) return 'mr'
  if (/^(bn|bengali|bangla|বাংলা|बंगाली|బెంగాలీ|வங்காளம்|ಬಂಗಾಳಿ|બંગાળી)$/.test(l)) return 'bn'
  if (/^(ta|tamil|தமிழ்|तमिल|తమిళం|তামিল|ತಮಿಳು|તમિલ)$/.test(l)) return 'ta'
  if (/^(kn|kannada|ಕನ್ನಡ|कन्नड़|కన్నడ|কন্নড়|கன்னடம்|કન્નડ)$/.test(l)) return 'kn'
  if (/^(gu|gujarati|ગુજરાતી|गुजराती|గుజరాతీ|গুজরাটি|குஜராத்தி|ಗುಜರಾತಿ)$/.test(l)) return 'gu'
  return undefined
}

function parseExpenseCategorySlot(raw: string | undefined): string {
  const c = (raw ?? 'other').toLowerCase().trim()
  if (!c) return 'other'
  if (/^(transportation|transport|ప్రయాణం|రవాణా|यातायात|प्रवास|परिवहन|পরিবহন|போக்குவரத்து|ಸಾರಿಗೆ|પરિવહન)$/.test(c)) {
    return 'transportation'
  }
  if (/^(electricity|power|విద్యుత్|కరెంట్|बिजली|वीज|বিদ্যুৎ|மின்சாரம்|ವಿದ್ಯುತ್|વીજળી)$/.test(c)) {
    return 'electricity'
  }
  if (/^(rent|అద్దె|किराया|भाडे|ভাড়া|வாடகை|ಬಾಡಿಗೆ|ભાડું)$/.test(c)) return 'rent'
  if (/^(salary|wages|జీతం|वेतन|पगार|বেতন|சம்பளம்|ಸಂಬಳ|પગાર)$/.test(c)) return 'salary'
  if (/^(supplies|maintenance|సామాను|సప్లైస్|सामान)$/.test(c)) return 'supplies'
  return c
}

function parseModeSlot(raw: string | undefined): DataMode | undefined {
  if (!raw) return undefined
  const m = raw.toLowerCase().trim()
  if (m === 'demo' || m === 'sample' || m === 'డెమో' || m === 'डेमो') return 'demo'
  if (m === 'mine' || m === 'my_shop' || m === 'shop' || m === 'real' || m === 'live' || m === 'నా దుకాణం' || m === 'मेरी दुकान') {
    return 'mine'
  }
  return undefined
}

function intentToGuidedAction(intent: VoiceIntent): GuidedActionId | null {
  switch (intent) {
    case 'add_sale':
      return 'sale'
    case 'add_expense':
      return 'expense'
    case 'create_product':
      return 'new_item'
    case 'add_inventory':
      return 'stock'
    case 'update_product':
      return 'update_price'
    case 'create_customer':
      return 'customer'
    case 'add_credit_payment':
      return 'repayment'
    case 'choose_check_option':
      return 'check'
    case 'choose_control_option':
    case 'navigate_view':
    case 'switch_language':
    case 'switch_mode':
      return 'control'
    default:
      return null
  }
}

function buildClarification(
  intent: VoiceIntent,
  amount: number | null,
  quantity: number | null,
  sellingPrice: number | null,
  purchaseCost: number | null,
  productName: string,
  customerName: string,
  targetView: ParsedVoiceCommand['targetView'] | undefined,
  targetLanguage: LanguageCode | undefined,
  targetMode: DataMode | undefined,
  language: LanguageCode,
): { missing: string[]; question: string } {
  const missing: string[] = []

  if (intent === 'add_sale') {
    if (amount === null) missing.push('price:<rupees>')
  } else if (intent === 'add_expense') {
    if (amount === null) missing.push('amount:<rupees>')
  } else if (intent === 'add_inventory') {
    if (!productName) missing.push('item:<name>')
    if (quantity === null) missing.push('qty:<units>')
  } else if (intent === 'create_product') {
    if (!productName) missing.push('item:<name>')
    if (sellingPrice === null) missing.push('price:<rupees>')
  } else if (intent === 'update_product') {
    if (!productName) missing.push('item:<name>')
    if (sellingPrice === null && purchaseCost === null) missing.push('price:<rupees>')
  } else if (intent === 'create_customer') {
    if (!customerName) missing.push('name:<customer>')
  } else if (intent === 'add_credit_payment') {
    if (!customerName) missing.push('customer:<name>')
    if (amount === null) missing.push('amount:<rupees>')
  } else if (intent === 'choose_check_option') {
    missing.push('target:<option>')
  } else if (intent === 'choose_control_option') {
    missing.push('control:<open|language|mode|undo>')
  } else if (intent === 'navigate_view') {
    if (!targetView) missing.push('view:<overview|sales|inventory|expenses|customers|settings>')
  } else if (intent === 'switch_language') {
    if (!targetLanguage) missing.push('lang:<en|hi|te|mr|bn|ta|kn|gu>')
  } else if (intent === 'switch_mode') {
    if (!targetMode) missing.push('mode:<demo|mine>')
  } else if (intent === 'unknown') {
    missing.push('action:<type>')
  }

  if (!missing.length) return { missing, question: '' }

  if (intent === 'unknown') {
    const uiCopy = getStructuredUiCopy(language)
    return {
      missing,
      question: uiCopy.rejectMessage(''),
    }
  }

  const actionId = intentToGuidedAction(intent)
  if (actionId) {
    return {
      missing,
      question: buildGuidancePrompt(actionId, language, missing),
    }
  }
  return {
    missing,
    question: `Missing ${missing.join(' & ').replace(/:/g, ' ')}.`,
  }
}

function buildExplanation(
  intent: VoiceIntent,
  data: {
    amount: number | null
    quantity: number | null
    sellingPrice: number | null
    productName: string
    category: string
    paymentMethod: PaymentMethod | null
    customerName: string
    periodKey: string
    targetView?: string
    targetLanguage?: string
    targetMode?: string
    exportFormat?: string
  },
  language: LanguageCode,
): string {
  const { amount, quantity, sellingPrice, productName, category, paymentMethod, customerName } = data
  const displayProduct = productName ? localizeProductName(productName, language) : ''

  if (language === 'hi') {
    switch (intent) {
      case 'add_sale':
        return amount !== null
          ? `₹${amount} की बिक्री दर्ज करें${displayProduct ? ` (${quantity ?? 1} × ${displayProduct})` : ''}${customerName ? ` · ग्राहक: ${customerName}` : ''}।`
          : 'बिक्री दर्ज करें।'
      case 'add_expense':
        return amount !== null ? `₹${amount} का ${category} खर्च दर्ज करें।` : 'खर्च दर्ज करें।'
      case 'add_inventory':
        return `${displayProduct || 'उत्पाद'} के स्टॉक में ${quantity ?? '?'} अपडेट करें।`
      case 'create_product':
        return `नया उत्पाद “${displayProduct || 'आइटम'}” जोड़ें — बिक्री मूल्य ₹${sellingPrice ?? '?'}, स्टॉक ${quantity ?? 0}।`
      case 'update_product':
        return `${displayProduct} का मूल्य ₹${sellingPrice ?? '?'} अपडेट करें।`
      case 'create_customer':
        return `नया ग्राहक “${customerName || '?'}” जोड़ें।`
      case 'add_credit_payment':
        return `${customerName || 'ग्राहक'} से ₹${amount ?? '?'} उधार वसूली दर्ज करें।`
      default:
        break
    }
  }

  if (language === 'te') {
    switch (intent) {
      case 'add_sale':
        return amount !== null
          ? `₹${amount} అమ్మకాన్ని నమోదు చేయండి${displayProduct ? ` (${quantity ?? 1} × ${displayProduct})` : ''}${customerName ? ` · కస్టమర్: ${customerName}` : ''}.`
          : 'అమ్మకం నమోదు చేయండి.'
      case 'add_expense':
        return amount !== null ? `₹${amount} ${category} ఖర్చును నమోదు చేయండి.` : 'ఖర్చు నమోదు చేయండి.'
      case 'add_inventory':
        return `${displayProduct || 'ఉత్పత్తి'} స్టాక్‌ను ${quantity ?? '?'} అప్‌డేట్ చేయండి.`
      case 'create_product':
        return `కొత్త ఐటమ్ “${displayProduct || 'ఉత్పత్తి'}” ఇన్వెంటరీలో చేర్చండి — ధర ₹${sellingPrice ?? '?'}, స్టాక్ ${quantity ?? 0}.`
      case 'update_product':
        return `${displayProduct} ధర ₹${sellingPrice ?? '?'} గా మార్చండి.`
      case 'create_customer':
        return `కొత్త కస్టమర్ “${customerName || '?'}” ను జోడించండి.`
      case 'add_credit_payment':
        return `${customerName || 'కస్టమర్'} నుండి ₹${amount ?? '?'} చెల్లింపు నమోదు చేయండి.`
      default:
        break
    }
  }

  switch (intent) {
    case 'add_sale':
      return amount !== null
        ? `Record a ₹${amount} ${paymentMethod ?? 'cash'} sale${displayProduct ? ` (${quantity ?? 1} × ${displayProduct})` : ''}${customerName ? ` for ${customerName}` : ''}.`
        : 'Record a sale.'
    case 'add_expense':
      return amount !== null ? `Record a ₹${amount} ${category} expense.` : 'Record an expense.'
    case 'add_inventory':
      return `${(quantity ?? 0) < 0 ? 'Adjust' : 'Add'} ${quantity ?? '?'} units on ${displayProduct || 'stock'}.`
    case 'create_product':
      return `Add new inventory item “${displayProduct || 'item'}” at ₹${sellingPrice ?? '?'} with ${quantity ?? 0} in stock.`
    case 'update_product':
      return `Update ${displayProduct || 'product'} selling price to ₹${sellingPrice ?? '?'}.`
    case 'create_customer':
      return `Add new customer “${customerName || 'Customer'}”.`
    case 'add_credit_payment':
      return `Record ₹${amount ?? '?'} repayment from ${customerName || 'customer'}.`
    case 'navigate_view':
      return `Open ${data.targetView ?? 'page'}.`
    case 'switch_language':
      return `Switch language to ${data.targetLanguage ?? 'selected'}.`
    case 'switch_mode':
      return `Switch workspace to ${data.targetMode ?? 'selected'}.`
    case 'export_data':
      return `Download ${data.exportFormat?.toUpperCase() ?? 'CSV'} export.`
    case 'site_help':
      return 'Answer your question about DukaanDost.'
    case 'shop_insights':
      return 'Show proactive shop insights and alerts.'
    case 'payment_breakdown':
      return 'Show sales breakdown across Cash, UPI, Card, and Credit.'
    case 'audit_history':
      return 'Show recent audit log & stock movements.'
    case 'check_sales':
      return `Check sales for ${data.periodKey}.`
    case 'check_expenses':
      return `Check expenses for ${data.periodKey}.`
    case 'check_stock':
      return displayProduct ? `Check current stock for ${displayProduct}.` : 'Check current and low-stock products.'
    case 'check_profit':
      return 'Calculate sales, COGS, and profit breakdown.'
    case 'check_credit':
      return 'Check outstanding customer credit (udhaar) balances.'
    case 'top_products':
      return 'Find your top-selling products.'
    case 'recent_transactions':
      return `Show the last ${quantity ?? 5} transactions.`
    case 'increasing_expenses':
      return 'Compare recent expense categories to find rising costs.'
    case 'search_product':
      return `Search products${displayProduct ? ` matching “${displayProduct}”` : ''}.`
    case 'daily_summary':
      return 'Show business summary (sales, expenses, and net amount).'
    case 'confirm_action':
      return 'Confirm and save the pending entry.'
    case 'cancel_action':
      return 'Cancel the pending entry.'
    case 'undo_last':
      return 'Undo the most recent voice-recorded entry.'
    default:
      return 'Structured format required: start with “action <type>, item <name>, qty <n>, price <rupees>”'
  }
}

export function splitMultiActionUtterance(text: string): string[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const parts = trimmed
    .split(/\s*[;|]\s*|\s+(?:and\s+then|then|and)\s+(?=(?:action|యాక్షన్|చర్య|एक्शन|ऐक्शन|कार्य|कृती|কাজ|செயல்|ಕ್ರಿಯೆ|ક્રિયા)(?=\s*[:.\s]))/i)
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.length > 1 ? parts : [trimmed]
}

export function parseSingleSegment(
  segment: string,
  options: {
    products?: Product[]
    language?: LanguageCode
    context?: ConversationContext
    hasWaitingConfirmation?: boolean
    date?: string
  } = {},
): ParsedVoiceCommand {
  const products = options.products ?? []
  const language = options.language ?? 'en'
  const context = options.context
  const trimmed = segment.trim()
  const lower = trimmed.toLowerCase()

  // 1. Voice confirm/cancel while waiting for confirmation
  if (
    options.hasWaitingConfirmation &&
    /^(yes|yeah|yep|ok|okay|confirm|save|submit|do it|sure|అవును|సరే|సేవ్|हाँ|हां|ठीक है|सेव|हो|হ্যাঁ|ஆம்|சரி|ಹೌದು|ಸರಿ|હા|બરાબર)$/i.test(
      lower,
    )
  ) {
    return {
      intent: 'confirm_action',
      confidence: 0.99,
      amount: null,
      quantity: null,
      unitPrice: null,
      sellingPrice: null,
      purchaseCost: null,
      minimumStock: null,
      productName: '',
      matchedProductId: null,
      category: 'other',
      date: options.date ?? localDateIso(),
      periodKey: 'today',
      paymentMethod: null,
      customerName: '',
      customerPhone: '',
      note: '',
      missing: [],
      clarificationQuestion: '',
      explanation: 'Confirm and save the pending entry.',
      rawSegment: segment,
    }
  }

  if (
    options.hasWaitingConfirmation &&
    /^(no|nope|cancel|stop|dont|don't|వద్దు|రద్దు|ఆపు|नहीं|मत|रद्द|नाही|না|வேண்டாம்|ಬೇಡ|ના)$/i.test(lower)
  ) {
    return {
      intent: 'cancel_action',
      confidence: 0.99,
      amount: null,
      quantity: null,
      unitPrice: null,
      sellingPrice: null,
      purchaseCost: null,
      minimumStock: null,
      productName: '',
      matchedProductId: null,
      category: 'other',
      date: options.date ?? localDateIso(),
      periodKey: 'today',
      paymentMethod: null,
      customerName: '',
      customerPhone: '',
      note: '',
      missing: [],
      clarificationQuestion: '',
      explanation: 'Cancel the pending entry.',
      rawSegment: segment,
    }
  }

  // 2. Clarification / guided follow-up for an active pendingDraft
  if (context?.pendingDraft) {
    const draft = context.pendingDraft
    if (draft.intent === 'choose_check_option') {
      const checkMerged = `action check ${segment}`.trim()
      const checkParsed = parseSingleSegment(checkMerged, {
        products,
        language,
        date: options.date ?? draft.date,
      })
      if (checkParsed.intent !== 'unknown' && checkParsed.intent !== 'choose_check_option') {
        return checkParsed
      }
    }
    if (draft.intent === 'choose_control_option') {
      const ctrlMerged = `action control ${segment}`.trim()
      const ctrlParsed = parseSingleSegment(ctrlMerged, {
        products,
        language,
        date: options.date ?? draft.date,
      })
      if (ctrlParsed.intent !== 'unknown' && ctrlParsed.intent !== 'choose_control_option') {
        return ctrlParsed
      }
    }

    const baseRaw = /^(?:action|యాక్షన్|చర్య|एक्शन|ऐक्शन|कार्य|कृती|কাজ|செயல்|ಕ್ರಿಯೆ|ક્રિયા)\b/i.test(draft.rawSegment.trim())
      ? draft.rawSegment.trim()
      : `action ${draft.rawSegment.trim()}`
    const mergedText = `${baseRaw} ${segment}`.trim()
    const reparsedSlots = extractTaggedSlots(mergedText)
    if (reparsedSlots?.action) {
      const reparsed = parseSingleSegment(mergedText, {
        products,
        language,
        date: options.date ?? draft.date,
      })
      if (
        reparsed.intent !== 'unknown' &&
        (reparsed.missing.length < draft.missing.length ||
          reparsed.productName !== draft.productName ||
          reparsed.customerName !== draft.customerName ||
          reparsed.amount !== draft.amount ||
          reparsed.paymentMethod !== draft.paymentMethod)
      ) {
        return reparsed
      }
    }
    const followPriceMatch = trimmed.match(/^(?:price|amount)\s*[:.\s]\s*(.+)$/i)
    const numVal = parseSlotNumber(followPriceMatch ? followPriceMatch[1] : trimmed)
    if (numVal !== null && numVal > 0 && draft.missing.length > 0) {
      const updated: ParsedVoiceCommand = { ...draft, rawSegment: mergedText }
      if (draft.intent === 'add_sale' || draft.intent === 'add_expense' || draft.intent === 'add_credit_payment') {
        updated.amount = numVal
        if (updated.quantity && updated.quantity > 0) {
          updated.unitPrice = Math.round((numVal / updated.quantity) * 100) / 100
        }
      } else if (draft.intent === 'create_product' || draft.intent === 'update_product') {
        if (updated.sellingPrice === null) updated.sellingPrice = numVal
        else if (updated.quantity === null) updated.quantity = numVal
      } else if (draft.intent === 'add_inventory') {
        updated.quantity = numVal
      }
      const nextCheck = buildClarification(
        updated.intent,
        updated.amount,
        updated.quantity,
        updated.sellingPrice,
        updated.purchaseCost,
        updated.productName,
        updated.customerName,
        updated.targetView,
        updated.targetLanguage,
        updated.targetMode,
        language,
      )
      updated.missing = nextCheck.missing
      updated.clarificationQuestion = nextCheck.question
      updated.confidence = updated.missing.length ? 0.72 : 0.94
      updated.explanation = buildExplanation(updated.intent, updated, language)
      return updated
    }
  }

  // 3. Structured & Guided Action Grammar
  const slots = extractTaggedSlots(trimmed)
  if (!slots || !slots.action) {
    const { missing, question } = buildClarification(
      'unknown',
      null,
      null,
      null,
      null,
      '',
      '',
      undefined,
      undefined,
      undefined,
      language,
    )
    return {
      intent: 'unknown',
      confidence: 0,
      amount: null,
      quantity: null,
      unitPrice: null,
      sellingPrice: null,
      purchaseCost: null,
      minimumStock: null,
      productName: '',
      matchedProductId: null,
      category: 'other',
      date: options.date ?? localDateIso(),
      periodKey: 'today',
      paymentMethod: null,
      customerName: '',
      customerPhone: '',
      note: '',
      missing,
      clarificationQuestion: question,
      explanation: buildExplanation(
        'unknown',
        {
          amount: null,
          quantity: null,
          sellingPrice: null,
          productName: '',
          category: 'other',
          paymentMethod: null,
          customerName: '',
          periodKey: 'today',
        },
        language,
      ),
      rawSegment: segment,
    }
  }

  const intent = mapActionToIntent(slots.action, slots.target)
  const { periodKey, date: extractedDate } = parseDateAndPeriodSlot(slots.date, slots.period)
  const date = options.date ?? extractedDate

  const rawItem = (slots.item ?? (intent !== 'create_customer' ? slots.name : '') ?? '').trim()
  let matchedProduct: Product | undefined
  let productName = rawItem
  if (rawItem) {
    if (intent === 'create_product') {
      matchedProduct = products.find((p) => !p.archived && p.name.toLowerCase() === rawItem.toLowerCase())
      if (matchedProduct) productName = matchedProduct.name
    } else if (!(intent === 'check_stock' && /^(all|list)$/i.test(rawItem))) {
      matchedProduct = findBestProductMatch(products, rawItem)
      if (matchedProduct) productName = matchedProduct.name
    }
  }
  const matchedProductId = matchedProduct?.id ?? null

  const qtySlot = parseSlotNumber(slots.qty ?? slots.stock)
  let quantity = qtySlot

  const priceSlot = parseSlotNumber(slots.price)
  const amountSlot = parseSlotNumber(slots.amount)
  const purchaseCost = parseSlotNumber(slots.cost)
  const minimumStock = parseSlotNumber(slots.min) ?? (intent === 'create_product' ? 5 : null)

  let amount = amountSlot ?? priceSlot
  const sellingPrice = priceSlot ?? amountSlot
  let unitPrice: number | null = null

  if (intent === 'add_sale') {
    if (matchedProduct) {
      const q = quantity && quantity > 0 ? quantity : 1
      if (amount === null && matchedProduct.sellingPrice > 0) {
        amount = Math.round(q * matchedProduct.sellingPrice * 100) / 100
        quantity = q
        unitPrice = matchedProduct.sellingPrice
      } else if (amount !== null) {
        quantity = quantity ?? 1
        unitPrice = quantity > 0 ? Math.round((amount / quantity) * 100) / 100 : amount
      }
    } else if (amount !== null) {
      const q = quantity && quantity > 0 ? quantity : 1
      unitPrice = Math.round((amount / q) * 100) / 100
    }
  } else if (intent === 'create_product') {
    if (quantity === null) quantity = 0
  }

  const category = parseExpenseCategorySlot(slots.category)
  const paymentMethod = parsePaymentSlot(slots.payment)
  const customerName =
    (slots.customer ?? (intent === 'create_customer' ? slots.name : '') ?? '').trim() ||
    (paymentMethod === 'credit' && context?.lastCustomerName ? context.lastCustomerName : '')
  const customerPhone = convertIndicDigits(slots.phone ?? '').replace(/\D/g, '').slice(0, 10)
  const targetView = parseViewSlot(slots.view ?? slots.target)
  const targetLanguage = parseLanguageSlot(slots.lang ?? slots.target)
  const targetMode = parseModeSlot(slots.mode ?? slots.target)
  const exportFormat: 'json' | 'csv' | undefined =
    intent === 'export_data' ? ((slots.format ?? slots.target ?? '').toLowerCase() === 'json' ? 'json' : 'csv') : undefined
  const note = (
    slots.note ??
    slots.topic ??
    (slots.target === 'udhaar_help' ? 'udhaar' : slots.target === 'profit_help' ? 'profit' : '')
  ).trim()

  const { missing, question } = buildClarification(
    intent,
    amount,
    quantity,
    sellingPrice,
    purchaseCost,
    productName,
    customerName,
    targetView,
    targetLanguage,
    targetMode,
    language,
  )

  const confidence = intent === 'unknown' ? 0 : missing.length ? 0.68 : 0.98
  const explanation = buildExplanation(
    intent,
    {
      amount,
      quantity,
      sellingPrice,
      productName,
      category,
      paymentMethod,
      customerName,
      periodKey,
      targetView,
      targetLanguage,
      targetMode,
      exportFormat,
    },
    language,
  )

  return {
    intent,
    confidence,
    amount,
    quantity,
    unitPrice,
    sellingPrice,
    purchaseCost,
    minimumStock,
    productName,
    matchedProductId,
    category,
    date,
    periodKey,
    paymentMethod,
    customerName,
    customerPhone,
    targetView,
    targetLanguage,
    targetMode,
    exportFormat,
    note,
    missing,
    clarificationQuestion: question,
    explanation,
    rawSegment: segment,
  }
}

export function parseCommandList(
  text: string,
  options: {
    products?: Product[]
    language?: LanguageCode
    context?: ConversationContext
    hasWaitingConfirmation?: boolean
    date?: string
  } = {},
): ParsedVoiceCommand[] {
  const segments = splitMultiActionUtterance(text)
  if (segments.length <= 1) {
    return [parseSingleSegment(text, options)]
  }
  return segments.map((seg, idx) =>
    parseSingleSegment(seg, {
      ...options,
      context: idx === 0 ? options.context : undefined,
      hasWaitingConfirmation: idx === 0 ? options.hasWaitingConfirmation : false,
    }),
  )
}

export function parseCommand(
  text: string,
  date = localDateIso(),
  products: Product[] = [],
  language: LanguageCode = 'en',
): ParsedVoiceCommand {
  return parseSingleSegment(text, { date, products, language })
}

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives?: number
  onstart?: (() => void) | null
  onaudiostart?: (() => void) | null
  onsoundstart?: (() => void) | null
  onspeechstart?: (() => void) | null
  onresult: ((event: { results: ArrayLike<{ isFinal?: boolean; [key: number]: { transcript: string } }> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

export function browserSpeechSupported() {
  if (typeof window === 'undefined') return false
  const speechWindow = window as SpeechWindow
  return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition)
}

export async function probeMicrophoneAccess(): Promise<{ ok: boolean; error?: string; label?: string }> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { ok: false, error: 'Microphone API is unavailable in this browser or context.' }
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const track = stream.getAudioTracks()[0]
    const label = track?.label || 'Default microphone'
    stream.getTracks().forEach((t) => t.stop())
    return { ok: true, label }
  } catch (err) {
    const name = err instanceof Error ? err.name : ''
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return { ok: false, error: 'Microphone permission was blocked. Allow the mic icon in the browser address bar.' }
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return { ok: false, error: 'No microphone hardware found. Connect or enable a microphone in Windows Settings.' }
    }
    if (name === 'NotReadableError') {
      return { ok: false, error: 'Microphone is busy or used exclusively by another app.' }
    }
    return { ok: false, error: err instanceof Error ? err.message : 'Could not access microphone.' }
  }
}

export function createSpeechRecognition(
  language: string,
  onFinalText: (text: string) => void,
  onError: (message: string) => void,
  onEnd: () => void,
  onInterimText?: (text: string) => void,
  onStatus?: (stage: 'started' | 'audio' | 'speech') => void,
  options?: { autoFinishMs?: number | null },
) {
  const speechWindow = window as SpeechWindow
  const Constructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
  if (!Constructor) return null

  const keepAliveMode = options !== undefined
  const autoFinishMs = options?.autoFinishMs ?? null

  let currentInstance: SpeechRecognitionLike | null = null
  let activeLang = language
  let langFallbackTried = false
  let committedTranscript = ''
  let sessionTranscript = ''
  let finalDispatched = false
  let errorDispatched = false
  let started = false
  let isCurrentlyActive = false
  let userStopped = false
  let disposed = false
  let restartCount = 0
  let transientErrorCount = 0
  let noSpeechStreak = 0
  let lastSpeechAt = 0
  let silenceTimer: ReturnType<typeof setTimeout> | null = null
  let restartTimer: ReturnType<typeof setTimeout> | null = null

  const clearTimers = () => {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer)
      silenceTimer = null
    }
    if (restartTimer !== null) {
      clearTimeout(restartTimer)
      restartTimer = null
    }
  }

  const getFullTranscript = () =>
    [committedTranscript, sessionTranscript].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

  const noop = () => {}
  const detachInstance = (inst: SpeechRecognitionLike | null) => {
    if (!inst) return
    inst.onstart = noop
    inst.onaudiostart = noop
    inst.onsoundstart = noop
    inst.onspeechstart = noop
    inst.onresult = noop
    inst.onerror = noop
    inst.onend = noop
  }

  const commitSessionTranscript = () => {
    if (sessionTranscript) {
      committedTranscript = getFullTranscript()
      sessionTranscript = ''
    }
  }

  const dispatchFinal = (textToSend: string) => {
    if (finalDispatched || !textToSend) return
    finalDispatched = true
    clearTimers()
    onFinalText(textToSend)
  }

  const finalizeSession = () => {
    clearTimers()
    const full = getFullTranscript()
    if (!finalDispatched && full && !errorDispatched) {
      dispatchFinal(full)
    }
    if (!disposed) {
      disposed = true
      onEnd()
    }
  }

  const scheduleRestart = (delayMs: number) => {
    if (disposed || userStopped || errorDispatched) return
    if (restartTimer !== null) clearTimeout(restartTimer)
    restartTimer = setTimeout(() => {
      restartTimer = null
      if (disposed || userStopped || errorDispatched) return
      restartCount += 1
      startFreshInstance(true)
    }, delayMs)
  }

  const bindFreshInstance = (isRestart: boolean): SpeechRecognitionLike => {
    const inst = new Constructor()
    inst.lang = activeLang
    inst.continuous = true
    inst.interimResults = true
    inst.maxAlternatives = 1
    currentInstance = inst

    inst.onstart = () => {
      if (currentInstance !== inst || disposed || userStopped) return
      isCurrentlyActive = true
      transientErrorCount = 0
      onStatus?.('started')
    }

    inst.onaudiostart = () => {
      if (currentInstance !== inst || disposed || userStopped) return
      onStatus?.('audio')
    }

    inst.onspeechstart = () => {
      if (currentInstance !== inst || disposed || userStopped) return
      lastSpeechAt = Date.now()
      noSpeechStreak = 0
      transientErrorCount = 0
      onStatus?.('speech')
    }

    inst.onresult = (event) => {
      if (currentInstance !== inst || disposed) return
      const pieces: string[] = []
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i]
        const seg = (res[0]?.transcript ?? '').trim()
        if (seg) pieces.push(seg)
      }
      sessionTranscript = pieces.join(' ').replace(/\s+/g, ' ').trim()
      const combined = getFullTranscript()
      if (!combined) return
      lastSpeechAt = Date.now()
      restartCount = 0
      transientErrorCount = 0
      noSpeechStreak = 0
      onInterimText?.(combined)

      if (autoFinishMs && autoFinishMs > 0 && !userStopped) {
        if (silenceTimer !== null) clearTimeout(silenceTimer)
        silenceTimer = setTimeout(() => {
          finishNow()
        }, autoFinishMs)
      }
    }

    inst.onerror = (event) => {
      if (currentInstance !== inst) return
      const errCode = event.error || 'unknown'
      isCurrentlyActive = false

      // Ignoring internal 'aborted' when the user explicitly stopped or disposed
      if (userStopped || disposed) {
        if (errCode === 'aborted' || errCode === 'no-speech') return
      }

      commitSessionTranscript()
      const full = getFullTranscript()

      // 'no-speech' & transient 'aborted' frequently fire in Chromium between phrases or on pause.
      // Recover transparently without surfacing an internal error while keeping full listening active.
      if (errCode === 'no-speech' || errCode === 'aborted') {
        if (errCode === 'no-speech') noSpeechStreak += 1
        if (errCode === 'aborted') transientErrorCount += 1

        const canRecover =
          keepAliveMode &&
          started &&
          !userStopped &&
          (autoFinishMs === null ? noSpeechStreak < 60 && transientErrorCount < 8 : noSpeechStreak < 3 && transientErrorCount < 4)

        if (canRecover) {
          detachInstance(inst)
          currentInstance = null
          scheduleRestart(errCode === 'aborted' ? 240 : 140)
          return
        }

        // If user already spoke part of the sentence, finish cleanly with what we captured instead of failing.
        if (full) {
          detachInstance(inst)
          currentInstance = null
          finalizeSession()
          return
        }
      }

      // Transient audio-capture during rapid restart on Windows WASAPI: retry once cleanly before failing.
      if (errCode === 'audio-capture' && (isRestart || transientErrorCount < 2) && started && !userStopped) {
        transientErrorCount += 1
        detachInstance(inst)
        currentInstance = null
        scheduleRestart(350)
        return
      }

      // Automatic single locale fallback if Chromium/OS lacks regional pack (e.g. te-IN -> en-US).
      if (errCode === 'language-not-supported' && !langFallbackTried && activeLang !== 'en-US') {
        langFallbackTried = true
        activeLang = 'en-US'
        detachInstance(inst)
        currentInstance = null
        scheduleRestart(180)
        return
      }

      clearTimers()
      detachInstance(inst)
      currentInstance = null
      errorDispatched = true
      disposed = true
      if (errCode === 'not-allowed' || errCode === 'service-not-allowed') onError('permission')
      else onError(errCode)
    }

    inst.onend = () => {
      if (currentInstance !== inst) return
      isCurrentlyActive = false
      commitSessionTranscript()
      detachInstance(inst)
      currentInstance = null

      const withinSilenceWindow =
        autoFinishMs === null || !lastSpeechAt || Date.now() - lastSpeechAt < autoFinishMs
      const maxRestarts = autoFinishMs === null ? 120 : 30

      if (keepAliveMode && started && !userStopped && !errorDispatched && restartCount < maxRestarts && withinSilenceWindow) {
        scheduleRestart(140)
        return
      }

      finalizeSession()
    }

    return inst
  }

  const startFreshInstance = (isRestart: boolean, startAttempt = 0) => {
    if (disposed || userStopped || errorDispatched) return
    let inst: SpeechRecognitionLike
    if (!isRestart && startAttempt === 0 && currentInstance) {
      inst = currentInstance
    } else {
      if (currentInstance) {
        detachInstance(currentInstance)
        try {
          currentInstance.abort?.()
        } catch {
          /* ignore teardown of prior instance */
        }
        currentInstance = null
      }
      inst = bindFreshInstance(isRestart)
    }

    try {
      isCurrentlyActive = true
      inst.start()
    } catch {
      isCurrentlyActive = false
      detachInstance(inst)
      currentInstance = null
      if (!userStopped && !disposed && startAttempt < 2) {
        const retryDelay = 220 * (startAttempt + 1)
        if (restartTimer !== null) clearTimeout(restartTimer)
        restartTimer = setTimeout(() => {
          restartTimer = null
          startFreshInstance(isRestart, startAttempt + 1)
        }, retryDelay)
        return
      }
      const full = getFullTranscript()
      if (full) {
        finalizeSession()
      } else if (!disposed) {
        errorDispatched = true
        disposed = true
        onError('busy')
      }
    }
  }

  // Instantiate and bind initial instance immediately so external listeners/mocks see it before start()
  bindFreshInstance(false)

  const finishNow = () => {
    userStopped = true
    clearTimers()
    const inst = currentInstance
    if (inst && isCurrentlyActive) {
      try {
        inst.stop()
        // Safety fallback if a browser never fires onend after stop()
        setTimeout(() => {
          if (!disposed) {
            isCurrentlyActive = false
            commitSessionTranscript()
            detachInstance(inst)
            currentInstance = null
            finalizeSession()
          }
        }, 450)
      } catch {
        isCurrentlyActive = false
        commitSessionTranscript()
        detachInstance(inst)
        currentInstance = null
        finalizeSession()
      }
    } else {
      commitSessionTranscript()
      if (inst) {
        detachInstance(inst)
        currentInstance = null
      }
      finalizeSession()
    }
  }

  const controller: SpeechRecognitionLike = {
    get lang() {
      return activeLang
    },
    set lang(value: string) {
      activeLang = value
    },
    continuous: true,
    interimResults: true,
    maxAlternatives: 1,
    onstart: null,
    onaudiostart: null,
    onsoundstart: null,
    onspeechstart: null,
    onresult: null,
    onerror: null,
    onend: null,
    start: () => {
      started = true
      userStopped = false
      disposed = false
      errorDispatched = false
      finalDispatched = false
      restartCount = 0
      transientErrorCount = 0
      noSpeechStreak = 0
      committedTranscript = ''
      sessionTranscript = ''
      startFreshInstance(false, 0)
    },
    stop: () => {
      finishNow()
    },
    abort: () => {
      userStopped = true
      disposed = true
      isCurrentlyActive = false
      clearTimers()
      const inst = currentInstance
      currentInstance = null
      if (inst) {
        detachInstance(inst)
        try {
          inst.abort ? inst.abort() : inst.stop()
        } catch {
          /* ignore abort error */
        }
      }
    },
  }

  return controller
}

export function speechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

export function stopSpeaking() {
  if (speechSynthesisSupported()) {
    window.speechSynthesis.cancel()
  }
}

export function speakText(text: string, langTag: string) {
  if (!speechSynthesisSupported() || !text.trim()) return false
  try {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = langTag
    utterance.rate = 0.98
    const voices = window.speechSynthesis.getVoices()
    const exact = voices.find((v) => v.lang.toLowerCase() === langTag.toLowerCase())
    const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(langTag.slice(0, 2).toLowerCase()))
    if (exact || prefix) utterance.voice = exact ?? prefix ?? null
    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    return false
  }
}
