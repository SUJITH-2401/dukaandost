import type { LanguageCode } from './types'

export type GuidedActionId =
  | 'sale'
  | 'expense'
  | 'new_item'
  | 'stock'
  | 'update_price'
  | 'customer'
  | 'repayment'
  | 'check'
  | 'control'

export type CheckOptionId =
  | 'sales'
  | 'expenses'
  | 'profit'
  | 'stock'
  | 'credit'
  | 'summary'
  | 'payments'
  | 'top'
  | 'transaction'
  | 'increasing'
  | 'insights'
  | 'audit'
  | 'help'

export type ControlSubOptionId = 'open' | 'language' | 'mode' | 'undo'

export interface GuidedFieldDef {
  key: 'item' | 'qty' | 'price' | 'cost' | 'amount' | 'category' | 'note' | 'payment' | 'customer' | 'name' | 'phone' | 'target' | 'controlSub' | 'controlVal'
  required?: boolean
  kind: 'text' | 'number' | 'signed-number' | 'payment' | 'udhar-payment' | 'category' | 'check-option' | 'control-sub' | 'control-val'
}

export interface GuidedActionSchema {
  id: GuidedActionId
  canonicalAction: string
  fields: GuidedFieldDef[]
}

export const GUIDED_ACTION_SCHEMAS: GuidedActionSchema[] = [
  {
    id: 'sale',
    canonicalAction: 'sale',
    fields: [
      { key: 'item', kind: 'text' },
      { key: 'qty', kind: 'number' },
      { key: 'price', required: true, kind: 'number' },
      { key: 'payment', kind: 'payment' },
      { key: 'customer', kind: 'text' },
    ],
  },
  {
    id: 'expense',
    canonicalAction: 'expense',
    fields: [
      { key: 'category', required: true, kind: 'category' },
      { key: 'amount', required: true, kind: 'number' },
      { key: 'note', kind: 'text' },
    ],
  },
  {
    id: 'new_item',
    canonicalAction: 'new item',
    fields: [
      { key: 'item', required: true, kind: 'text' },
      { key: 'qty', kind: 'number' },
      { key: 'price', required: true, kind: 'number' },
      { key: 'cost', kind: 'number' },
    ],
  },
  {
    id: 'stock',
    canonicalAction: 'stock',
    fields: [
      { key: 'item', required: true, kind: 'text' },
      { key: 'qty', required: true, kind: 'signed-number' },
    ],
  },
  {
    id: 'update_price',
    canonicalAction: 'price',
    fields: [
      { key: 'item', required: true, kind: 'text' },
      { key: 'cost', kind: 'number' },
      { key: 'price', kind: 'number' },
    ],
  },
  {
    id: 'customer',
    canonicalAction: 'customer',
    fields: [
      { key: 'name', required: true, kind: 'text' },
      { key: 'phone', kind: 'text' },
    ],
  },
  {
    id: 'repayment',
    canonicalAction: 'Udar',
    fields: [
      { key: 'customer', required: true, kind: 'text' },
      { key: 'amount', required: true, kind: 'number' },
      { key: 'payment', kind: 'udhar-payment' },
    ],
  },
  {
    id: 'check',
    canonicalAction: 'check',
    fields: [
      { key: 'target', required: true, kind: 'check-option' },
      { key: 'item', kind: 'text' },
    ],
  },
  {
    id: 'control',
    canonicalAction: 'control',
    fields: [
      { key: 'controlSub', required: true, kind: 'control-sub' },
      { key: 'controlVal', kind: 'control-val' },
    ],
  },
]

export const CHECK_OPTION_IDS: CheckOptionId[] = [
  'sales',
  'expenses',
  'profit',
  'stock',
  'credit',
  'summary',
  'payments',
  'top',
  'transaction',
  'increasing',
  'insights',
  'audit',
  'help',
]

export interface GuidedLangPack {
  panelTitle: string
  panelSubtitle: string
  askActionPrompt: string
  anyOrderHint: string
  guideVoiceBtn: string
  runActionBtn: string
  clearBtn: string
  actionFieldLabel: string
  speakFieldHint: string
  optionalTag: string
  actionTitles: Record<GuidedActionId, string>
  actionKeywords: Record<GuidedActionId, string>
  fieldLabels: Record<GuidedFieldDef['key'], string>
  fieldHints: Partial<Record<GuidedFieldDef['key'], string>>
  checkOptions: Record<CheckOptionId, string>
  controlOptions: Record<ControlSubOptionId, { title: string; hint: string }>
  controlUndoHint: string
  payments: Record<'cash' | 'upi' | 'card' | 'credit', string>
}

const PACKS: Record<LanguageCode, GuidedLangPack> = {
  en: {
    panelTitle: 'GUIDED VOICE & ACTION BUILDER',
    panelSubtitle: 'Pick an action or say it aloud — no fixed sequence needed. Speak any field in any order.',
    askActionPrompt:
      'Which action would you like to do? Choose or say: New Sale, Expense, New Item, Stock, Update Price, Customer, Udar, Check, or Control — then tell me the details in any order.',
    anyOrderHint: 'No fixed order required — say or fill any details in any order (or tap Mic to speak the missing details).',
    guideVoiceBtn: 'Guide me by voice',
    runActionBtn: 'Run / Preview Action',
    clearBtn: 'Clear',
    actionFieldLabel: 'Action',
    speakFieldHint: 'Click to speak missing fields',
    optionalTag: '(optional)',
    actionTitles: {
      sale: 'New Sale',
      expense: 'Expense',
      new_item: 'New Item',
      stock: 'Stock Action',
      update_price: 'Update Price',
      customer: 'Store Customer Details',
      repayment: 'Udar',
      check: 'Check',
      control: 'Control',
    },
    actionKeywords: {
      sale: 'sale',
      expense: 'expense',
      new_item: 'new item',
      stock: 'stock',
      update_price: 'price',
      customer: 'customer',
      repayment: 'Udar',
      check: 'select an option from check list',
      control: 'control',
    },
    fieldLabels: {
      item: 'Item',
      qty: 'Quantity',
      price: 'Price',
      cost: 'Cost',
      amount: 'Amount',
      category: 'Category',
      note: 'Note',
      payment: 'Payment',
      customer: 'Customer',
      name: 'Name',
      phone: 'Phone',
      target: 'Check Option',
      controlSub: 'Control Option',
      controlVal: 'Value',
    },
    fieldHints: {
      qty: '+n or -n (n is the stock quantity)',
      cost: 'Cost price',
      price: 'Selling price',
      payment: 'cash, UPI, card, etc.',
    },
    checkOptions: {
      sales: 'sales',
      expenses: 'expenses',
      profit: 'profit',
      stock: 'stock',
      credit: 'credit',
      summary: 'summary',
      payments: 'payments',
      top: 'top',
      transaction: 'transaction',
      increasing: 'increasing',
      insights: 'insights',
      audit: 'audit',
      help: 'help',
    },
    controlOptions: {
      open: { title: 'Open', hint: 'Open — what to open' },
      language: { title: 'Language', hint: 'Language — which language' },
      mode: { title: 'Mode', hint: 'Mode — which mode (demo / mine)' },
      undo: { title: 'Undo', hint: 'Undo — what action to undo' },
    },
    controlUndoHint: 'Reverses the last saved voice entry after confirmation.',
    payments: { cash: 'Cash', upi: 'UPI', card: 'Card', credit: 'Credit (Udar)' },
  },
  te: {
    panelTitle: 'గైడెడ్ వాయిస్ & యాక్షన్ బిల్డర్',
    panelSubtitle: 'చర్యను ఎంచుకోండి లేదా చెప్పండి — ఖచ్చితమైన క్రమం అవసరం లేదు. వివరాలను ఏ క్రమంలోనైనా చెప్పవచ్చు.',
    askActionPrompt:
      'మీరు ఏ చర్య చేయాలనుకుంటున్నారు? కొత్త అమ్మకం, ఖర్చు, కొత్త ఐటమ్, స్టాక్, ధర మార్పు, కస్టమర్, ఉధార్ (అప్పు), చెక్ లేదా నియంత్రణ అని చెప్పండి లేదా ఎంచుకోండి.',
    anyOrderHint: 'క్రమం అవసరం లేదు — వివరాలను ఏ క్రమంలోనైనా మాట్లాడండి లేదా నింపండి.',
    guideVoiceBtn: 'వాయిస్ ద్వారా గైడ్ చేయండి',
    runActionBtn: 'నమోదు / ప్రివ్యూ చూడండి',
    clearBtn: 'క్లియర్',
    actionFieldLabel: 'చర్య (Action)',
    speakFieldHint: 'మిగిలిన వివరాలను మైక్‌తో చెప్పండి',
    optionalTag: '(ఐచ్ఛికం)',
    actionTitles: {
      sale: 'కొత్త అమ్మకం',
      expense: 'ఖర్చు',
      new_item: 'కొత్త ఐటమ్',
      stock: 'స్టాక్ చర్య',
      update_price: 'ధర మార్పు',
      customer: 'కస్టమర్ వివరాలు',
      repayment: 'ఉధార్ (అప్పు)',
      check: 'చెక్ (తనిఖీ)',
      control: 'నియంత్రణ (Control)',
    },
    actionKeywords: {
      sale: 'అమ్మకం (sale)',
      expense: 'ఖర్చు (expense)',
      new_item: 'కొత్త ఐటమ్ (new item)',
      stock: 'స్టాక్ (stock)',
      update_price: 'ధర (price)',
      customer: 'కస్టమర్ (customer)',
      repayment: 'ఉధార్ / అప్పు (Udar)',
      check: 'చెక్ జాబితా నుండి ఒక ఆప్షన్ ఎంచుకోండి',
      control: 'నియంత్రణ (control)',
    },
    fieldLabels: {
      item: 'ఐటమ్ (వస్తువు)',
      qty: 'సంఖ్య (Quantity)',
      price: 'ధర / అమ్మకపు ధర',
      cost: 'కొనుగోలు ధర (Cost)',
      amount: 'మొత్తం (Amount)',
      category: 'విభాగం (Category)',
      note: 'నోట్ (గమనిక)',
      payment: 'చెల్లింపు (Payment)',
      customer: 'కస్టమర్',
      name: 'పేరు',
      phone: 'ఫోన్',
      target: 'చెక్ ఆప్షన్',
      controlSub: 'నియంత్రణ ఆప్షన్',
      controlVal: 'విలువ (ఏమి చేయాలి)',
    },
    fieldHints: {
      qty: '+n లేదా -n (n అనేది స్టాక్ సంఖ్య)',
      cost: 'కొనుగోలు ధర (Cost price)',
      price: 'అమ్మకపు ధర (Selling price)',
      payment: 'నగదు, యూపీఐ, కార్డ్ మొదలైనవి',
    },
    checkOptions: {
      sales: 'అమ్మకాలు (sales)',
      expenses: 'ఖర్చులు (expenses)',
      profit: 'లాభం (profit)',
      stock: 'స్టాక్ (stock)',
      credit: 'అప్పు (credit)',
      summary: 'సారాంశం (summary)',
      payments: 'చెల్లింపులు (payments)',
      top: 'టాప్ ఐటమ్స్ (top)',
      transaction: 'లావాదేవీలు (transaction)',
      increasing: 'పెరుగుతున్న ఖర్చులు (increasing)',
      insights: 'సూచనలు (insights)',
      audit: 'ఆడిట్ (audit)',
      help: 'సహాయం (help)',
    },
    controlOptions: {
      open: { title: 'తెరువు (Open)', hint: 'తెరువు — ఏ పేజీ తెరవాలి' },
      language: { title: 'భాష (Language)', hint: 'భాష — ఏ భాష కావాలి' },
      mode: { title: 'మోడ్ (Mode)', hint: 'మోడ్ — డెమో లేదా నా దుకాణం' },
      undo: { title: 'వెనక్కి (Undo)', hint: 'వెనక్కి — ఏ చర్యను రద్దు చేయాలి' },
    },
    controlUndoHint: 'చివరిగా సేవ్ చేసిన వాయిస్ ఎంట్రీని వెనక్కి తీసుకుంటుంది.',
    payments: { cash: 'నగదు (Cash)', upi: 'యూపీఐ (UPI)', card: 'కార్డ్ (Card)', credit: 'అప్పు (Udar)' },
  },
  hi: {
    panelTitle: 'गाइडेड वॉइस और एक्शन बिल्डर',
    panelSubtitle: 'कोई कार्य चुनें या बोलें — कोई तय क्रम ज़रूरी नहीं। विवरण किसी भी क्रम में बोलें।',
    askActionPrompt:
      'आप कौन-सा कार्य करना चाहते हैं? बोलें या चुनें: नई बिक्री, खर्च, नया आइटम, स्टॉक, मूल्य बदलें, ग्राहक, उधार, जांच, या नियंत्रण — और जानकारी किसी भी क्रम में बताएं।',
    anyOrderHint: 'कोई तय क्रम ज़रूरी नहीं — किसी भी क्रम में जानकारी बोलें या भरें।',
    guideVoiceBtn: 'वॉइस से गाइड करें',
    runActionBtn: 'चलाएं / प्रीव्यू देखें',
    clearBtn: 'साफ़ करें',
    actionFieldLabel: 'कार्य (Action)',
    speakFieldHint: 'बचे हुए विवरण माइक से बोलें',
    optionalTag: '(वैकल्पिक)',
    actionTitles: {
      sale: 'नई बिक्री',
      expense: 'खर्च',
      new_item: 'नया आइटम',
      stock: 'स्टॉक कार्य',
      update_price: 'मूल्य बदलें',
      customer: 'ग्राहक विवरण जोड़ें',
      repayment: 'उधार (Udar)',
      check: 'जांच (Check)',
      control: 'नियंत्रण (Control)',
    },
    actionKeywords: {
      sale: 'बिक्री (sale)',
      expense: 'खर्च (expense)',
      new_item: 'नया आइटम (new item)',
      stock: 'स्टॉक (stock)',
      update_price: 'मूल्य (price)',
      customer: 'ग्राहक (customer)',
      repayment: 'उधार (Udar)',
      check: 'जांच सूची से एक विकल्प चुनें',
      control: 'नियंत्रण (control)',
    },
    fieldLabels: {
      item: 'वस्तु / आइटम',
      qty: 'मात्रा (Quantity)',
      price: 'मूल्य / बिक्री मूल्य',
      cost: 'खरीद मूल्य (Cost)',
      amount: 'राशि (Amount)',
      category: 'श्रेणी (Category)',
      note: 'नोट / विवरण',
      payment: 'भुगतान (Payment)',
      customer: 'ग्राहक',
      name: 'नाम',
      phone: 'फोन',
      target: 'जांच विकल्प',
      controlSub: 'नियंत्रण विकल्प',
      controlVal: 'मान (क्या चुनें)',
    },
    fieldHints: {
      qty: '+n या -n (n स्टॉक की मात्रा है)',
      cost: 'खरीद मूल्य (Cost price)',
      price: 'बिक्री मूल्य (Selling price)',
      payment: 'नकद, यूपीआई, कार्ड आदि',
    },
    checkOptions: {
      sales: 'बिक्री (sales)',
      expenses: 'खर्च (expenses)',
      profit: 'लाभ (profit)',
      stock: 'स्टॉक (stock)',
      credit: 'उधार (credit)',
      summary: 'सारांश (summary)',
      payments: 'भुगतान (payments)',
      top: 'शीर्ष वस्तुएं (top)',
      transaction: 'लेनदेन (transaction)',
      increasing: 'बढ़ते खर्च (increasing)',
      insights: 'सुझाव (insights)',
      audit: 'ऑडिट (audit)',
      help: 'मदद (help)',
    },
    controlOptions: {
      open: { title: 'खोलें (Open)', hint: 'खोलें — क्या खोलना है' },
      language: { title: 'भाषा (Language)', hint: 'भाषा — कौन-सी भाषा' },
      mode: { title: 'मोड (Mode)', hint: 'मोड — डेमो या मेरी दुकान' },
      undo: { title: 'वापस (Undo)', hint: 'वापस — कौन-सा कार्य हटाना है' },
    },
    controlUndoHint: 'पिछली सहेजी गई वॉइस प्रविष्टि को वापस लेता है।',
    payments: { cash: 'नकद (Cash)', upi: 'यूपीआई (UPI)', card: 'कार्ड (Card)', credit: 'उधार (Udar)' },
  },
  mr: {
    panelTitle: 'मार्गदर्शित आवाज आणि कृती बिल्डर',
    panelSubtitle: 'कृती निवडा किंवा बोला — ठरलेला क्रम गरजेचा नाही. माहिती कोणत्याही क्रमाने द्या.',
    askActionPrompt:
      'तुम्हाला कोणती कृती करायची आहे? बोला किंवा निवडा: विक्री, खर्च, नवीन वस्तू, साठा, किंमत, ग्राहक, उधार, तपासा किंवा नियंत्रण.',
    anyOrderHint: 'ठरलेला क्रम आवश्यक नाही — माहिती कोणत्याही क्रमाने बोला किंवा भरा.',
    guideVoiceBtn: 'आवाजाने मार्गदर्शन घ्या',
    runActionBtn: 'तपासा / सेव्ह करा',
    clearBtn: 'साफ करा',
    actionFieldLabel: 'कृती (Action)',
    speakFieldHint: 'राहिलेले तपशील माइकवर बोला',
    optionalTag: '(ऐच्छिक)',
    actionTitles: {
      sale: 'नवीन विक्री',
      expense: 'खर्च',
      new_item: 'नवीन वस्तू',
      stock: 'साठा कृती',
      update_price: 'किंमत बदला',
      customer: 'ग्राहक तपशील',
      repayment: 'उधार (Udar)',
      check: 'तपासा (Check)',
      control: 'नियंत्रण (Control)',
    },
    actionKeywords: {
      sale: 'विक्री (sale)',
      expense: 'खर्च (expense)',
      new_item: 'नवीन वस्तू (new item)',
      stock: 'साठा (stock)',
      update_price: 'किंमत (price)',
      customer: 'ग्राहक (customer)',
      repayment: 'उधार (Udar)',
      check: 'तपासणी यादीतून एक पर्याय निवडा',
      control: 'नियंत्रण (control)',
    },
    fieldLabels: {
      item: 'वस्तू',
      qty: 'प्रमाण (Quantity)',
      price: 'किंमत / विक्री किंमत',
      cost: 'खरेदी किंमत (Cost)',
      amount: 'रक्कम',
      category: 'श्रेणी',
      note: 'नोंद (Note)',
      payment: 'पेमेंट',
      customer: 'ग्राहक',
      name: 'नाव',
      phone: 'फोन',
      target: 'तपासणी पर्याय',
      controlSub: 'नियंत्रण पर्याय',
      controlVal: 'मूल्य',
    },
    fieldHints: {
      qty: '+n किंवा -n (n साठा प्रमाण आहे)',
      cost: 'खरेदी किंमत (Cost price)',
      price: 'विक्री किंमत (Selling price)',
      payment: 'रोख, यूपीआय, कार्ड इ.',
    },
    checkOptions: {
      sales: 'विक्री (sales)',
      expenses: 'खर्च (expenses)',
      profit: 'नफा (profit)',
      stock: 'साठा (stock)',
      credit: 'उधार (credit)',
      summary: 'सारांश (summary)',
      payments: 'पेमेंट (payments)',
      top: 'टॉप वस्तू (top)',
      transaction: 'व्यवहार (transaction)',
      increasing: 'वाढता खर्च (increasing)',
      insights: 'सूचना (insights)',
      audit: 'ऑडिट (audit)',
      help: 'मदत (help)',
    },
    controlOptions: {
      open: { title: 'उघडा (Open)', hint: 'उघडा — काय उघडायचे' },
      language: { title: 'भाषा (Language)', hint: 'भाषा — कोणती भाषा' },
      mode: { title: 'मोड (Mode)', hint: 'मोड — डेमो किंवा माझे दुकान' },
      undo: { title: 'मागे घ्या (Undo)', hint: 'मागे घ्या — कोणती कृती रद्द करायची' },
    },
    controlUndoHint: 'शेवटची व्हॉइस नोंद उलटवते.',
    payments: { cash: 'रोख', upi: 'यूपीआय', card: 'कार्ड', credit: 'उधार' },
  },
  bn: {
    panelTitle: 'গাইডেড ভয়েস ও অ্যাকশন বিল্ডার',
    panelSubtitle: 'কাজটি বেছে নিন বা বলুন — নির্দিষ্ট ক্রম জরুরি নয়। যেকোনো ক্রমে তথ্য বলুন।',
    askActionPrompt:
      'আপনি কোন কাজটি করতে চান? বলুন বা বাছুন: বিক্রি, খরচ, নতুন পণ্য, স্টক, দাম, গ্রাহক, বাকি/উধার, পরীক্ষা বা নিয়ন্ত্রণ।',
    anyOrderHint: 'কোনো নির্দিষ্ট ক্রম লাগবে না — যেকোনো ক্রমে তথ্য বলুন বা লিখুন।',
    guideVoiceBtn: 'ভয়েস গাইড শুরু করুন',
    runActionBtn: 'প্রিভিউ / চালান',
    clearBtn: 'মুছুন',
    actionFieldLabel: 'কাজ (Action)',
    speakFieldHint: 'বাকি তথ্য মাইকে বলুন',
    optionalTag: '(ঐচ্ছিক)',
    actionTitles: {
      sale: 'নতুন বিক্রি',
      expense: 'খরচ',
      new_item: 'নতুন পণ্য',
      stock: 'স্টক কাজ',
      update_price: 'দাম পরিবর্তন',
      customer: 'গ্রাহকের তথ্য',
      repayment: 'উধার / বাকি (Udar)',
      check: 'পরীক্ষা (Check)',
      control: 'নিয়ন্ত্রণ (Control)',
    },
    actionKeywords: {
      sale: 'বিক্রি (sale)',
      expense: 'খরচ (expense)',
      new_item: 'নতুন পণ্য (new item)',
      stock: 'স্টক (stock)',
      update_price: 'দাম (price)',
      customer: 'গ্রাহক (customer)',
      repayment: 'উধার / বাকি (Udar)',
      check: 'তালিকা থেকে একটি বিকল্প বেছে নিন',
      control: 'নিয়ন্ত্রণ (control)',
    },
    fieldLabels: {
      item: 'পণ্য',
      qty: 'পরিমাণ',
      price: 'দাম / বিক্রয় মূল্য',
      cost: 'কেনা দাম (Cost)',
      amount: 'টাকা / পরিমাণ',
      category: 'বিভাগ',
      note: 'নোট',
      payment: 'পেমেন্ট',
      customer: 'গ্রাহক',
      name: 'নাম',
      phone: 'ফোন',
      target: 'পরীক্ষার বিকল্প',
      controlSub: 'নিয়ন্ত্রণ বিকল্প',
      controlVal: 'মান',
    },
    fieldHints: {
      qty: '+n বা -n (n হলো স্টকের পরিমাণ)',
      cost: 'কেনা দাম (Cost price)',
      price: 'বিক্রয় মূল্য (Selling price)',
      payment: 'নগদ, ইউপিআই, কার্ড ইত্যাদি',
    },
    checkOptions: {
      sales: 'বিক্রি (sales)',
      expenses: 'খরচ (expenses)',
      profit: 'লাভ (profit)',
      stock: 'স্টক (stock)',
      credit: 'বাকি (credit)',
      summary: 'সারাংশ (summary)',
      payments: 'পেমেন্ট (payments)',
      top: 'শীর্ষ পণ্য (top)',
      transaction: 'লেনদেন (transaction)',
      increasing: 'বাড়তি খরচ (increasing)',
      insights: 'পরামর্শ (insights)',
      audit: 'অডিট (audit)',
      help: 'সাহায্য (help)',
    },
    controlOptions: {
      open: { title: 'খুলুন (Open)', hint: 'খুলুন — কী খুলবেন' },
      language: { title: 'ভাষা (Language)', hint: 'ভাষা — কোন ভাষা' },
      mode: { title: 'মোড (Mode)', hint: 'মোড — ডেমো বা আমার দোকান' },
      undo: { title: 'বাতিল (Undo)', hint: 'বাতিল — কোন কাজটি ফেরত নেবেন' },
    },
    controlUndoHint: 'সর্বশেষ সেভ করা ভয়েস এন্ট্রি বাতিল করে।',
    payments: { cash: 'নগদ', upi: 'ইউপিআই', card: 'কার্ড', credit: 'বাকি' },
  },
  ta: {
    panelTitle: 'வழிகாட்டப்பட்ட குரல் & செயல்',
    panelSubtitle: 'செயலைத் தேர்ந்தெடுக்கவும் அல்லது சொல்லவும் — வரிசை அவசியமில்லை. எந்த வரிசையிலும் பேசலாம்.',
    askActionPrompt:
      'நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்? புதிய விற்பனை, செலவு, புதிய பொருள், சரக்கு, விலை, வாடிக்கையாளர், கடன்/உதார், சரிபார் அல்லது கட்டுப்பாடு என சொல்லுங்கள்.',
    anyOrderHint: 'நிலையான வரிசை தேவையில்லை — எந்த வரிசையிலும் விவரங்களைச் சொல்லலாம்.',
    guideVoiceBtn: 'குரல் வழிகாட்டி',
    runActionBtn: 'செயல்படுத்து / முன்னோட்டம்',
    clearBtn: 'அழி',
    actionFieldLabel: 'செயல் (Action)',
    speakFieldHint: 'விடுபட்ட விவரங்களை மைக்கில் சொல்லுங்கள்',
    optionalTag: '(விருப்பம்)',
    actionTitles: {
      sale: 'புதிய விற்பனை',
      expense: 'செலவு',
      new_item: 'புதிய பொருள்',
      stock: 'சரக்கு செயல்',
      update_price: 'விலை மாற்றம்',
      customer: 'வாடிக்கையாளர் விவரம்',
      repayment: 'உதார் / கடன் (Udar)',
      check: 'சரிபார் (Check)',
      control: 'கட்டுப்பாடு (Control)',
    },
    actionKeywords: {
      sale: 'விற்பனை (sale)',
      expense: 'செலவு (expense)',
      new_item: 'புதிய பொருள் (new item)',
      stock: 'சரக்கு (stock)',
      update_price: 'விலை (price)',
      customer: 'வாடிக்கையாளர் (customer)',
      repayment: 'உதார் / கடன் (Udar)',
      check: 'பட்டியலிலிருந்து ஒரு விருப்பத்தைத் தேர்ந்தெடுக்கவும்',
      control: 'கட்டுப்பாடு (control)',
    },
    fieldLabels: {
      item: 'பொருள்',
      qty: 'அளவு',
      price: 'விலை / விற்பனை விலை',
      cost: 'அடக்க விலை (Cost)',
      amount: 'தொகை',
      category: 'வகை',
      note: 'குறிப்பு',
      payment: 'கட்டணம்',
      customer: 'வாடிக்கையாளர்',
      name: 'பெயர்',
      phone: 'போன்',
      target: 'சரிபார் விருப்பம்',
      controlSub: 'கட்டுப்பாடு விருப்பம்',
      controlVal: 'மதிப்பு',
    },
    fieldHints: {
      qty: '+n அல்லது -n (n என்பது சரக்கு அளவு)',
      cost: 'அடக்க விலை (Cost price)',
      price: 'விற்பனை விலை (Selling price)',
      payment: 'ரொக்கம், யுபிஐ, கார்டு போன்றவை',
    },
    checkOptions: {
      sales: 'விற்பனை (sales)',
      expenses: 'செலவுகள் (expenses)',
      profit: 'லாபம் (profit)',
      stock: 'சரக்கு (stock)',
      credit: 'கடன் (credit)',
      summary: 'சுருக்கம் (summary)',
      payments: 'கட்டணங்கள் (payments)',
      top: 'சிறந்தவை (top)',
      transaction: 'பரிவர்த்தனை (transaction)',
      increasing: 'உயரும் செலவு (increasing)',
      insights: 'பரிந்துரைகள் (insights)',
      audit: 'தணிக்கை (audit)',
      help: 'உதவி (help)',
    },
    controlOptions: {
      open: { title: 'திற (Open)', hint: 'திற — எதைத் திறக்க வேண்டும்' },
      language: { title: 'மொழி (Language)', hint: 'மொழி — எந்த மொழி' },
      mode: { title: 'முறை (Mode)', hint: 'முறை — டெமோ அல்லது என் கடை' },
      undo: { title: 'மீட்டமை (Undo)', hint: 'மீட்டமை — எந்தச் செயலை ரத்து செய்ய வேண்டும்' },
    },
    controlUndoHint: 'கடைசியாகச் சேமித்த குரல் பதிவை ரத்து செய்யும்.',
    payments: { cash: 'ரொக்கம்', upi: 'யுபிஐ', card: 'கார்டு', credit: 'கடன்' },
  },
  kn: {
    panelTitle: 'ಮಾರ್ಗದರ್ಶಿತ ಧ್ವನಿ ಮತ್ತು ಕ್ರಿಯೆ',
    panelSubtitle: 'ಕ್ರಿಯೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹೇಳಿ — ನಿಶ್ಚಿತ ಕ್ರಮ ಬೇಕಾಗಿಲ್ಲ. ವಿವರಗಳನ್ನು ಯಾವುದೇ ಕ್ರಮದಲ್ಲಿ ಹೇಳಿ.',
    askActionPrompt:
      'ನೀವು ಯಾವ ಕ್ರಿಯೆಯನ್ನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ? ಮಾರಾಟ, ವೆಚ್ಚ, ಹೊಸ ವಸ್ತು, ದಾಸ್ತಾನು, ಬೆಲೆ, ಗ್ರಾಹಕ, ಉಧಾರ್/ಸಾಲ, ಪರಿಶೀಲಿಸಿ ಅಥವಾ ನಿಯಂತ್ರಣ ಎಂದು ಹೇಳಿ.',
    anyOrderHint: 'ನಿಗದಿತ ಕ್ರಮ ಬೇಕಾಗಿಲ್ಲ — ಯಾವುದೇ ಕ್ರಮದಲ್ಲಿ ವಿವರಗಳನ್ನು ಹೇಳಿ ಅಥವಾ ಭರ್ತಿ ಮಾಡಿ.',
    guideVoiceBtn: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ',
    runActionBtn: 'ಪ್ರಿವ್ಯೂ / ಉಳಿಸಿ',
    clearBtn: 'ತೆರವುಗೊಳಿಸಿ',
    actionFieldLabel: 'ಕ್ರಿಯೆ (Action)',
    speakFieldHint: 'ಉಳಿದ ವಿವರಗಳನ್ನು ಮೈಕ್‌ನಲ್ಲಿ ಹೇಳಿ',
    optionalTag: '(ಐಚ್ಛಿಕ)',
    actionTitles: {
      sale: 'ಹೊಸ ಮಾರಾಟ',
      expense: 'ವೆಚ್ಚ',
      new_item: 'ಹೊಸ ವಸ್ತು',
      stock: 'ದಾಸ್ತಾನು ಕ್ರಿಯೆ',
      update_price: 'ಬೆಲೆ ನವೀಕರಣ',
      customer: 'ಗ್ರಾಹಕರ ವಿವರ',
      repayment: 'ಉಧಾರ್ / ಸಾಲ (Udar)',
      check: 'ಪರಿಶೀಲಿಸಿ (Check)',
      control: 'ನಿಯಂತ್ರಣ (Control)',
    },
    actionKeywords: {
      sale: 'ಮಾರಾಟ (sale)',
      expense: 'ವೆಚ್ಚ (expense)',
      new_item: 'ಹೊಸ ವಸ್ತು (new item)',
      stock: 'ದಾಸ್ತಾನು (stock)',
      update_price: 'ಬೆಲೆ (price)',
      customer: 'ಗ್ರಾಹಕ (customer)',
      repayment: 'ಉಧಾರ್ / ಸಾಲ (Udar)',
      check: 'ಪರಿಶೀಲನಾ ಪಟ್ಟಿಯಿಂದ ಒಂದು ಆಯ್ಕೆಮಾಡಿ',
      control: 'ನಿಯಂತ್ರಣ (control)',
    },
    fieldLabels: {
      item: 'ವಸ್ತು',
      qty: 'ಪ್ರಮಾಣ',
      price: 'ಬೆಲೆ / ಮಾರಾಟ ಬೆಲೆ',
      cost: 'ಖರೀದಿ ಬೆಲೆ (Cost)',
      amount: 'ಮೊತ್ತ',
      category: 'ವಿಭಾಗ',
      note: 'ಟಿಪ್ಪಣಿ',
      payment: 'ಪಾವತಿ',
      customer: 'ಗ್ರಾಹಕ',
      name: 'ಹೆಸರು',
      phone: 'ಫೋನ್',
      target: 'ಪರಿಶೀಲನೆ ಆಯ್ಕೆ',
      controlSub: 'ನಿಯಂತ್ರಣ ಆಯ್ಕೆ',
      controlVal: 'ಮೌಲ್ಯ',
    },
    fieldHints: {
      qty: '+n ಅಥವಾ -n (n ಎಂಬುದು ದಾಸ್ತಾನು ಪ್ರಮಾಣ)',
      cost: 'ಖರೀದಿ ಬೆಲೆ (Cost price)',
      price: 'ಮಾರಾಟ ಬೆಲೆ (Selling price)',
      payment: 'ನಗದು, ಯುಪಿಐ, ಕಾರ್ಡ್ ಇತ್ಯಾದಿ',
    },
    checkOptions: {
      sales: 'ಮಾರಾಟ (sales)',
      expenses: 'ವೆಚ್ಚ (expenses)',
      profit: 'ಲಾಭ (profit)',
      stock: 'ದಾಸ್ತಾನು (stock)',
      credit: 'ಸಾಲ (credit)',
      summary: 'ಸಾರಾಂಶ (summary)',
      payments: 'ಪಾವತಿಗಳು (payments)',
      top: 'ಟಾಪ್ ವಸ್ತುಗಳು (top)',
      transaction: 'ವಹಿವಾಟು (transaction)',
      increasing: 'ಹೆಚ್ಚುತ್ತಿರುವ ವೆಚ್ಚ (increasing)',
      insights: 'ಸಲಹೆಗಳು (insights)',
      audit: 'ಲೆಕ್ಕಪರಿಶೋಧನೆ (audit)',
      help: 'ಸಹಾಯ (help)',
    },
    controlOptions: {
      open: { title: 'ತೆರೆ (Open)', hint: 'ತೆರೆ — ಏನನ್ನು ತೆರೆಯಬೇಕು' },
      language: { title: 'ಭಾಷೆ (Language)', hint: 'ಭಾಷೆ — ಯಾವ ಭಾಷೆ' },
      mode: { title: 'ಮೋಡ್ (Mode)', hint: 'ಮೋಡ್ — ಡೆಮೊ ಅಥವಾ ನನ್ನ ಅಂಗಡಿ' },
      undo: { title: 'ಹಿಂತಿರುಗಿಸಿ (Undo)', hint: 'ಹಿಂತಿರುಗಿಸಿ — ಯಾವ ಕ್ರಿಯೆಯನ್ನು ರದ್ದು ಮಾಡಬೇಕು' },
    },
    controlUndoHint: 'ಕೊನೆಯದಾಗಿ ಉಳಿಸಿದ ಧ್ವನಿ ದಾಖಲೆಯನ್ನು ರದ್ದುಗೊಳಿಸುತ್ತದೆ.',
    payments: { cash: 'ನಗದು', upi: 'ಯುಪಿಐ', card: 'ಕಾರ್ಡ್', credit: 'ಸಾಲ' },
  },
  gu: {
    panelTitle: 'માર્ગદર્શિત વૉઇસ અને એક્શન બિલ્ડર',
    panelSubtitle: 'ક્રિયા પસંદ કરો અથવા બોલો — કોઈ ચોક્કસ ક્રમ જરૂરી નથી. કોઈપણ ક્રમમાં વિગતો આપો.',
    askActionPrompt:
      'તમે કઈ ક્રિયા કરવા માંગો છો? બોલો અથવા પસંદ કરો: વેચાણ, ખર્ચ, નવી વસ્તુ, સ્ટોક, કિંમત, ગ્રાહક, ઉધાર, તપાસો અથવા નિયંત્રણ.',
    anyOrderHint: 'ચોક્કસ ક્રમ જરૂરી નથી — કોઈપણ ક્રમમાં વિગતો બોલો અથવા ભરો.',
    guideVoiceBtn: 'વૉઇસ દ્વારા માર્ગદર્શન',
    runActionBtn: 'ચલાવો / પ્રીવ્યૂ',
    clearBtn: 'સાફ કરો',
    actionFieldLabel: 'ક્રિયા (Action)',
    speakFieldHint: 'બાકીની વિગતો માઇકથી બોલો',
    optionalTag: '(વૈકલ્પિક)',
    actionTitles: {
      sale: 'નવું વેચાણ',
      expense: 'ખર્ચ',
      new_item: 'નવી વસ્તુ',
      stock: 'સ્ટોક ક્રિયા',
      update_price: 'કિંમત બદલો',
      customer: 'ગ્રાહક વિગત',
      repayment: 'ઉધાર (Udar)',
      check: 'તપાસો (Check)',
      control: 'નિયંત્રણ (Control)',
    },
    actionKeywords: {
      sale: 'વેચાણ (sale)',
      expense: 'ખર્ચ (expense)',
      new_item: 'નવી વસ્તુ (new item)',
      stock: 'સ્ટોક (stock)',
      update_price: 'કિંમત (price)',
      customer: 'ગ્રાહક (customer)',
      repayment: 'ઉધાર (Udar)',
      check: 'યાદીમાંથી એક વિકલ્પ પસંદ કરો',
      control: 'નિયંત્રણ (control)',
    },
    fieldLabels: {
      item: 'વસ્તુ',
      qty: 'જથ્થો',
      price: 'કિંમત / વેચાણ કિંમત',
      cost: 'ખરીદ કિંમત (Cost)',
      amount: 'રકમ',
      category: 'શ્રેણી',
      note: 'નોંધ',
      payment: 'ચુકવણી',
      customer: 'ગ્રાહક',
      name: 'નામ',
      phone: 'ફોન',
      target: 'તપાસ વિકલ્પ',
      controlSub: 'નિયંત્રણ વિકલ્પ',
      controlVal: 'મૂલ્ય',
    },
    fieldHints: {
      qty: '+n કે -n (n સ્ટોકનો જથ્થો છે)',
      cost: 'ખરીદ કિંમત (Cost price)',
      price: 'વેચાણ કિંમત (Selling price)',
      payment: 'રોકડ, યુપીઆઈ, કાર્ડ વગેરે',
    },
    checkOptions: {
      sales: 'વેચાણ (sales)',
      expenses: 'ખર્ચ (expenses)',
      profit: 'નફો (profit)',
      stock: 'સ્ટોક (stock)',
      credit: 'ઉધાર (credit)',
      summary: 'સારાંશ (summary)',
      payments: 'ચુકવણી (payments)',
      top: 'ટોચની વસ્તુ (top)',
      transaction: 'વ્યવહાર (transaction)',
      increasing: 'વધતો ખર્ચ (increasing)',
      insights: 'સૂચનો (insights)',
      audit: 'ઓડિટ (audit)',
      help: 'મદદ (help)',
    },
    controlOptions: {
      open: { title: 'ખોલો (Open)', hint: 'ખોલો — શું ખોલવું છે' },
      language: { title: 'ભાષા (Language)', hint: 'ભાષા — કઈ ભાષા' },
      mode: { title: 'મોડ (Mode)', hint: 'મોડ — ડેમો અથવા મારી દુકાન' },
      undo: { title: 'પાછું (Undo)', hint: 'પાછું — કઈ ક્રિયા રદ કરવી છે' },
    },
    controlUndoHint: 'છેલ્લી સેવ કરેલી વૉઇસ એન્ટ્રી રદ કરે છે.',
    payments: { cash: 'રોકડ', upi: 'યુપીઆઈ', card: 'કાર્ડ', credit: 'ઉધાર' },
  },
}

export function getGuidedLangPack(language: LanguageCode): GuidedLangPack {
  return PACKS[language] ?? PACKS.en
}

export function buildGuidancePrompt(
  actionId: GuidedActionId,
  language: LanguageCode,
  missingKeys?: string[],
): string {
  const pack = getGuidedLangPack(language)
  const schema = GUIDED_ACTION_SCHEMAS.find((s) => s.id === actionId)
  if (!schema) return pack.askActionPrompt

  const actionTitle = pack.actionTitles[actionId]
  const fieldNames = schema.fields
    .filter((f) => f.key !== 'controlVal')
    .map((f) => {
      const hint = pack.fieldHints[f.key]
      return hint ? `${pack.fieldLabels[f.key]} (${hint})` : pack.fieldLabels[f.key]
    })

  const activeMissing =
    missingKeys && missingKeys.length > 0
      ? missingKeys
          .map((m) => {
            const rawKey = m.split(':')[0]
            return (pack.fieldLabels as Record<string, string | undefined>)[rawKey] ?? rawKey
          })
          .filter(Boolean)
      : []

  if (actionId === 'check') {
    const opts = CHECK_OPTION_IDS.map((id) => pack.checkOptions[id]).join(', ')
    if (language === 'te') return `${actionTitle}: ఏ ఆప్షన్ చెక్ చేయాలో చెప్పండి లేదా నొక్కండి — ${opts}`
    if (language === 'hi') return `${actionTitle}: कृपया एक विकल्प चुनें या बोलें — ${opts}`
    if (language === 'mr') return `${actionTitle}: कृपया यादीतून एक पर्याय निवडा किंवा बोला — ${opts}`
    if (language === 'bn') return `${actionTitle}: তালিকা থেকে একটি বিকল্প বলুন বা বাছুন — ${opts}`
    if (language === 'ta') return `${actionTitle}: பட்டியலிலிருந்து ஒன்றைச் சொல்லுங்கள் — ${opts}`
    if (language === 'kn') return `${actionTitle}: ಪಟ್ಟಿಯಿಂದ ಒಂದನ್ನು ಹೇಳಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ — ${opts}`
    if (language === 'gu') return `${actionTitle}: યાદીમાંથી એક વિકલ્પ બોલો અથવા પસંદ કરો — ${opts}`
    return `${actionTitle}: Choose or say one option — ${opts}.`
  }

  if (actionId === 'control') {
    const firstMissingKey = missingKeys?.[0]?.split(':')[0] ?? ''
    if (firstMissingKey === 'view') {
      if (language === 'te') return 'తెరువు — ఏ పేజీ తెరవాలి? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'hi') return 'खोलें — कौन-सा पेज खोलना है? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'mr') return 'उघडा — कोणते पृष्ठ उघडायचे? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'bn') return 'খুলুন — কোন পৃষ্ঠা খুলবেন? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'ta') return 'திற — எந்தப் பக்கத்தைத் திறக்க வேண்டும்? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'kn') return 'ತೆರೆ — ಯಾವ ಪುಟವನ್ನು ತೆರೆಯಬೇಕು? (overview, sales, inventory, expenses, customers, assistant, settings)'
      if (language === 'gu') return 'ખોલો — કયું પેજ ખોલવું છે? (overview, sales, inventory, expenses, customers, assistant, settings)'
      return 'Open — what would you like to open? (overview, sales, inventory, expenses, customers, assistant, settings)'
    }
    if (firstMissingKey === 'lang') {
      if (language === 'te') return 'భాష — ఏ భాష కావాలి? (English, తెలుగు, हिन्दी, मराठी, বাংলা, தமிழ், ಕನ್ನಡ, ગુજરાતી)'
      if (language === 'hi') return 'भाषा — कौन-सी भाषा चुननी है? (English, हिन्दी, తెలుగు, मराठी, বাংলা, தமிழ், ಕನ್ನಡ, ગુજરાતી)'
      return 'Language — which language? (English, Hindi, Telugu, Marathi, Bengali, Tamil, Kannada, Gujarati)'
    }
    if (firstMissingKey === 'mode') {
      if (language === 'te') return 'మోడ్ — ఏ మోడ్ కావాలి? (డెమో లేదా నా దుకాణం / demo or mine)'
      if (language === 'hi') return 'मोड — कौन-सा मोड? (डेमो या मेरी दुकान / demo or mine)'
      return 'Mode — which mode? (demo or mine)'
    }
    const opts = (['open', 'language', 'mode', 'undo'] as ControlSubOptionId[])
      .map((id) => pack.controlOptions[id].hint)
      .join(' · ')
    if (language === 'te') return `${actionTitle}: ఆప్షన్ మరియు వివరాలు చెప్పండి — ${opts}`
    if (language === 'hi') return `${actionTitle}: विकल्प और विवरण चुनें या बोलें — ${opts}`
    if (language === 'mr') return `${actionTitle}: पर्याय व तपशील बोला किंवा निवडा — ${opts}`
    if (language === 'bn') return `${actionTitle}: বিকল্প ও তথ্য বলুন বা বাছুন — ${opts}`
    if (language === 'ta') return `${actionTitle}: விருப்பத்தையும் மதிப்பையும் சொல்லுங்கள் — ${opts}`
    if (language === 'kn') return `${actionTitle}: ಆಯ್ಕೆ ಮತ್ತು ವಿವರ ಹೇಳಿ — ${opts}`
    if (language === 'gu') return `${actionTitle}: વિકલ્પ અને વિગત બોલો અથવા પસંદ કરો — ${opts}`
    return `${actionTitle}: Pick or say an option & its field — ${opts}.`
  }

  const fieldList = fieldNames.join(', ')
  if (language === 'te') {
    return activeMissing.length
      ? `${actionTitle} — దయచేసి ${activeMissing.join(', ')} చెప్పండి. అన్ని ఫీల్డ్‌లు (ఏ క్రమంలోనైనా): ${fieldList}.`
      : `${actionTitle}: దయచేసి ఈ వివరాలు ఏ క్రమంలోనైనా చెప్పండి — ${fieldList}.`
  }
  if (language === 'hi') {
    return activeMissing.length
      ? `${actionTitle} — कृपया ${activeMissing.join(', ')} बताएं। सभी विवरण (किसी भी क्रम में): ${fieldList}।`
      : `${actionTitle}: कृपया किसी भी क्रम में ये सभी विवरण बताएं — ${fieldList}।`
  }
  if (language === 'mr') {
    return activeMissing.length
      ? `${actionTitle} — कृपया ${activeMissing.join(', ')} सांगा. सर्व तपशील (कोणत्याही क्रमाने): ${fieldList}.`
      : `${actionTitle}: कृपया कोणत्याही क्रमाने तपशील सांगा — ${fieldList}.`
  }
  if (language === 'bn') {
    return activeMissing.length
      ? `${actionTitle} — অনুগ্রহ করে ${activeMissing.join(', ')} বলুন। সব তথ্য (যেকোনো ক্রমে): ${fieldList}।`
      : `${actionTitle}: অনুগ্রহ করে যেকোনো ক্রমে এই তথ্যগুলো বলুন — ${fieldList}।`
  }
  if (language === 'ta') {
    return activeMissing.length
      ? `${actionTitle} — தயவுசெய்து ${activeMissing.join(', ')} சொல்லுங்கள். அனைத்து விவரங்களும் (எந்த வரிசையிலும்): ${fieldList}.`
      : `${actionTitle}: எந்த வரிசையிலும் இந்த விவரங்களைச் சொல்லுங்கள் — ${fieldList}.`
  }
  if (language === 'kn') {
    return activeMissing.length
      ? `${actionTitle} — ದಯವಿಟ್ಟು ${activeMissing.join(', ')} ಹೇಳಿ. ಎಲ್ಲಾ ವಿವರಗಳು (ಯಾವುದೇ ಕ್ರಮದಲ್ಲಿ): ${fieldList}.`
      : `${actionTitle}: ದಯವಿಟ್ಟು ಯಾವುದೇ ಕ್ರಮದಲ್ಲಿ ಈ ವಿವರಗಳನ್ನು ಹೇಳಿ — ${fieldList}.`
  }
  if (language === 'gu') {
    return activeMissing.length
      ? `${actionTitle} — કૃપા કરીને ${activeMissing.join(', ')} જણાવો. બધી વિગતો (કોઈપણ ક્રમમાં): ${fieldList}.`
      : `${actionTitle}: કૃપા કરીને કોઈપણ ક્રમમાં આ વિગતો જણાવો — ${fieldList}.`
  }

  return activeMissing.length
    ? `${actionTitle} — please give ${activeMissing.join(', ')}. Relevant fields (any order): ${fieldList}.`
    : `${actionTitle} — tell me these details in any order: ${fieldList}.`
}

export type WizardFieldKey =
  | 'item'
  | 'qty'
  | 'price'
  | 'cost'
  | 'amount'
  | 'category'
  | 'note'
  | 'payment'
  | 'customer'
  | 'name'
  | 'phone'
  | 'target'
  | 'controlSub'
  | 'view'
  | 'lang'
  | 'mode'

export const FIELD_SEQUENCE_BY_ACTION: Record<GuidedActionId, WizardFieldKey[]> = {
  sale: ['item', 'qty', 'price', 'payment', 'customer'],
  expense: ['category', 'amount', 'note'],
  new_item: ['item', 'qty', 'price', 'cost'],
  stock: ['item', 'qty'],
  update_price: ['item', 'cost', 'price'],
  customer: ['name', 'phone'],
  repayment: ['customer', 'amount', 'payment'],
  check: ['target'],
  control: ['controlSub'],
}

const STEP_FIELD_QUESTIONS: Record<LanguageCode, Record<WizardFieldKey, string>> = {
  en: {
    item: 'Which item?',
    qty: 'What is the quantity?',
    price: 'What is the price?',
    cost: 'What is the cost price? (or say skip)',
    amount: 'What is the amount?',
    category: 'Which expense category? (rent, electricity, transportation, staff, or other)',
    note: 'Any note? (or say skip)',
    payment: 'Which payment method? (Cash, UPI, Card, or Credit)',
    customer: 'What is the customer name? (or say skip)',
    name: 'What is the customer name?',
    phone: 'What is the 10-digit phone number? (or say skip)',
    target: 'Which check option? (sales, expenses, profit, stock, credit, summary, payments, top, transaction, increasing, insights, audit, or help)',
    controlSub: 'Which control option? (Open, Language, Mode, or Undo)',
    view: 'What should I open? (overview, sales, inventory, expenses, customers, or settings)',
    lang: 'Which language? (English, Hindi, Telugu, Marathi, Bengali, Tamil, Kannada, or Gujarati)',
    mode: 'Which mode? (Demo or Mine)',
  },
  te: {
    item: 'ఏ వస్తువు (ఐటమ్)?',
    qty: 'సంఖ్య (క్వాంటిటీ) ఎంత?',
    price: 'ధర ఎంత?',
    cost: 'కొనుగోలు ధర ఎంత? (లేదా స్కిప్ చెప్పండి)',
    amount: 'మొత్తం (రూపాయలు) ఎంత?',
    category: 'ఖర్చు విభాగం ఏమిటి? (అద్దె, విద్యుత్, రవాణా, సిబ్బంది లేదా ఇతర)',
    note: 'ఏదైనా నోట్ ఉందా? (లేదా స్కిప్ చెప్పండి)',
    payment: 'చెల్లింపు విధానం ఏమిటి? (నగదు, యూపీఐ, కార్డ్ లేదా అప్పు)',
    customer: 'కస్టమర్ పేరు ఏమిటి? (లేదా స్కిప్ చెప్పండి)',
    name: 'కస్టమర్ పేరు ఏమిటి?',
    phone: 'ఫోన్ నంబర్ ఎంత? (లేదా స్కిప్ చెప్పండి)',
    target: 'ఏ ఆప్షన్ చెక్ చేయాలి? (అమ్మకాలు, ఖర్చులు, లాభం, స్టాక్, అప్పు, సారాంశం, చెల్లింపులు, టాప్, లావాదేవీలు, పెరుగుతున్న ఖర్చులు, సూచనలు, ఆడిట్ లేదా సహాయం)',
    controlSub: 'ఏ నియంత్రణ ఆప్షన్ కావాలి? (తెరువు, భాష, మోడ్ లేదా వెనక్కి)',
    view: 'ఏ పేజీ తెరవాలి? (అవలోకనం, అమ్మకాలు, స్టాక్, ఖర్చులు, అప్పు ఖాతా లేదా సెట్టింగ్స్)',
    lang: 'ఏ భాష కావాలి?',
    mode: 'ఏ మోడ్ కావాలి? (డెమో లేదా నా దుకాణం)',
  },
  hi: {
    item: 'कौन-सी वस्तु (आइटम) है?',
    qty: 'मात्रा (क्वांटिटी) कितनी है?',
    price: 'मूल्य (कीमत) कितना है?',
    cost: 'खरीद मूल्य कितना है? (या स्किप बोलें)',
    amount: 'राशि (रुपये) कितनी है?',
    category: 'खर्च की श्रेणी कौन-सी है? (किराया, बिजली, यातायात, स्टाफ या अन्य)',
    note: 'कोई नोट जोड़ना है? (या स्किप बोलें)',
    payment: 'भुगतान का तरीका? (नकद, यूपीआई, कार्ड या उधार)',
    customer: 'ग्राहक का नाम क्या है? (या स्किप बोलें)',
    name: 'ग्राहक का नाम क्या है?',
    phone: 'फ़ोन नंबर क्या है? (या स्किप बोलें)',
    target: 'जांच के लिए विकल्प बताएं (बिक्री, खर्च, लाभ, स्टॉक, उधार, सारांश, भुगतान, शीर्ष, लेनदेन, सुझाव, मदद)',
    controlSub: 'नियंत्रण विकल्प बताएं (खोलें, भाषा, मोड या वापस)',
    view: 'कौन-सा पेज खोलना है? (अवलोकन, बिक्री, स्टॉक, खर्च, उधार या सेटिंग्स)',
    lang: 'कौन-सी भाषा चुननी है?',
    mode: 'कौन-सा मोड? (डेमो या मेरी दुकान)',
  },
  mr: {
    item: 'कोणती वस्तू आहे?',
    qty: 'प्रमाण किती आहे?',
    price: 'किंमत किती आहे?',
    cost: 'खरेदी किंमत किती? (किंवा स्किप म्हणा)',
    amount: 'रक्कम किती आहे?',
    category: 'खर्चाची श्रेणी कोणती? (भाडे, वीज, प्रवास किंवा इतर)',
    note: 'काही नोंद आहे का? (किंवा स्किप म्हणा)',
    payment: 'पेमेंट पद्धत कोणती? (रोख, यूपीआय, कार्ड किंवा उधार)',
    customer: 'ग्राहकाचे नाव काय आहे? (किंवा स्किप म्हणा)',
    name: 'ग्राहकाचे नाव काय आहे?',
    phone: 'फोन नंबर काय आहे? (किंवा स्किप म्हणा)',
    target: 'तपासणी पर्याय निवडा (विक्री, खर्च, नफा, साठा, उधार, सारांश, व्यवहार, मदत)',
    controlSub: 'नियंत्रण पर्याय बोला (उघडा, भाषा, मोड किंवा मागे घ्या)',
    view: 'कोणते पृष्ठ उघडायचे?',
    lang: 'कोणती भाषा निवडावी?',
    mode: 'कोणता मोड? (डेमो किंवा माझे दुकान)',
  },
  bn: {
    item: 'কোন পণ্যটি?',
    qty: 'পরিমাণ কত?',
    price: 'দাম কত?',
    cost: 'কেনা দাম কত? (অথবা বাদ বলুন)',
    amount: 'কত টাকা?',
    category: 'খরচের বিভাগ কোনটি? (ভাড়া, বিদ্যুৎ, পরিবহন বা অন্যান্য)',
    note: 'কোনো নোট আছে? (অথবা বাদ বলুন)',
    payment: 'পেমেন্টের মাধ্যম কী? (নগদ, ইউপিআই, কার্ড বা বাকি)',
    customer: 'গ্রাহকের নাম কী? (অথবা বাদ বলুন)',
    name: 'গ্রাহকের নাম কী?',
    phone: 'ফোন নম্বর কত? (অথবা বাদ বলুন)',
    target: 'পরীক্ষার বিকল্প বলুন (বিক্রি, খরচ, লাভ, স্টক, বাকি, সারাংশ, লেনদেন, সাহায্য)',
    controlSub: 'নিয়ন্ত্রণ বিকল্প বলুন (খুলুন, ভাষা, মোড বা বাতিল)',
    view: 'কোন পৃষ্ঠা খুলব?',
    lang: 'কোন ভাষা নির্বাচন করবেন?',
    mode: 'কোন মোড? (ডেমো বা আমার দোকান)',
  },
  ta: {
    item: 'எந்தப் பொருள்?',
    qty: 'அளவு என்ன?',
    price: 'விலை என்ன?',
    cost: 'கொள்முதல் விலை என்ன? (அல்லது தவிர் சொல்லுங்கள்)',
    amount: 'தொகை எவ்வளவு?',
    category: 'செலவு வகை என்ன? (வாடகை, மின்சாரம், போக்குவரத்து, மற்றவை)',
    note: 'குறிப்பு ஏதேனும் உள்ளதா? (அல்லது தவிர் சொல்லுங்கள்)',
    payment: 'கட்டண முறை என்ன? (ரொக்கம், யுபிஐ, கார்டு, கடன்)',
    customer: 'வாடிக்கையாளர் பெயர் என்ன? (அல்லது தவிர் சொல்லுங்கள்)',
    name: 'வாடிக்கையாளர் பெயர் என்ன?',
    phone: 'தொலைபேசி எண் என்ன? (அல்லது தவிர் சொல்லுங்கள்)',
    target: 'எதைச் சரிபார்க்க வேண்டும்? (விற்பனை, செலவு, லாபம், சரக்கு, கடன், சுருக்கம், பரிவர்த்தனை, உதவி)',
    controlSub: 'கட்டுப்பாடு விருப்பம் என்ன? (திற, மொழி, முறை, மீட்டமை)',
    view: 'எந்தப் பக்கத்தைத் திறக்க வேண்டும்?',
    lang: 'எந்த மொழி வேண்டும்?',
    mode: 'எந்த முறை? (டெமோ அல்லது என் கடை)',
  },
  kn: {
    item: 'ಯಾವ ವಸ್ತು?',
    qty: 'ಪ್ರಮಾಣ ಎಷ್ಟು?',
    price: 'ಬೆಲೆ ಎಷ್ಟು?',
    cost: 'ಖರೀದಿ ಬೆಲೆ ಎಷ್ಟು? (ಅಥವಾ ಸ್ಕಿಪ್ ಹೇಳಿ)',
    amount: 'ಮೊತ್ತ ಎಷ್ಟು?',
    category: 'ವೆಚ್ಚದ ವಿಭಾಗ ಯಾವುದು? (ಬಾಡಿಗೆ, ವಿದ್ಯುತ್, ಸಾರಿಗೆ, ಇತರೆ)',
    note: 'ಯಾವುದೇ ಟಿಪ್ಪಣಿ ಇದೆಯೇ? (ಅಥವಾ ಸ್ಕಿಪ್ ಹೇಳಿ)',
    payment: 'ಪಾವತಿ ವಿಧಾನ ಯಾವುದು? (ನಗದು, ಯುಪಿಐ, ಕಾರ್ಡ್, ಸಾಲ)',
    customer: 'ಗ್ರಾಹಕರ ಹೆಸರು ಏನು? (ಅಥವಾ ಸ್ಕಿಪ್ ಹೇಳಿ)',
    name: 'ಗ್ರಾಹಕರ ಹೆಸರು ಏನು?',
    phone: 'ಫೋನ್ ಸಂಖ್ಯೆ ಏನು? (ಅಥವಾ ಸ್ಕಿಪ್ ಹೇಳಿ)',
    target: 'ಯಾವ ಆಯ್ಕೆಯನ್ನು ಪರಿಶೀಲಿಸಬೇಕು? (ಮಾರಾಟ, ವೆಚ್ಚ, ಲಾಭ, ದಾಸ್ತಾನು, ಸಾಲ, ಸಾರಾಂಶ, ವಹಿವಾಟು, ಸಹಾಯ)',
    controlSub: 'ನಿಯಂತ್ರಣ ಆಯ್ಕೆ ಹೇಳಿ (ತೆರೆ, ಭಾಷೆ, ಮೋಡ್, ಹಿಂತಿರುಗಿಸಿ)',
    view: 'ಯಾವ ಪುಟವನ್ನು ತೆರೆಯಬೇಕು?',
    lang: 'ಯಾವ ಭಾಷೆ ಬೇಕು?',
    mode: 'ಯಾವ ಮೋಡ್? (ಡೆಮೊ ಅಥವಾ ನನ್ನ ಅಂಗಡಿ)',
  },
  gu: {
    item: 'કઈ વસ્તુ છે?',
    qty: 'જથ્થો કેટલો છે?',
    price: 'કિંમત કેટલી છે?',
    cost: 'ખરીદ કિંમત કેટલી છે? (અથવા છોડો કહો)',
    amount: 'રકમ કેટલી છે?',
    category: 'ખર્ચની શ્રેણી કઈ છે? (ભાડું, વીજળી, પરિવહન, અન્ય)',
    note: 'કોઈ નોંધ છે? (અથવા છોડો કહો)',
    payment: 'ચુકવણી પદ્ધતિ કઈ છે? (રોકડ, યુપીઆઈ, કાર્ડ, ઉધાર)',
    customer: 'ગ્રાહકનું નામ શું છે? (અથવા છોડો કહો)',
    name: 'ગ્રાહકનું નામ શું છે?',
    phone: 'ફોન નંબર શું છે? (અથવા છોડો કહો)',
    target: 'કયો વિકલ્પ તપાસવો છે? (વેચાણ, ખર્ચ, નફો, સ્ટોક, ઉધાર, સારાંશ, વ્યવહાર, મદદ)',
    controlSub: 'નિયંત્રણ વિકલ્પ કહો (ખોલો, ભાષા, મોડ, પાછું)',
    view: 'કયું પેજ ખોલવું છે?',
    lang: 'કઈ ભાષા પસંદ કરવી છે?',
    mode: 'કયો મોડ? (ડેમો અથવા મારી દુકાન)',
  },
}

export function getDirectStepQuestion(
  actionId: GuidedActionId,
  fieldKey: WizardFieldKey,
  language: LanguageCode,
  includeActionPrefix = true,
): string {
  const pack = getGuidedLangPack(language)
  const qMap = STEP_FIELD_QUESTIONS[language] ?? STEP_FIELD_QUESTIONS.en
  const fieldQuestion = qMap[fieldKey] ?? STEP_FIELD_QUESTIONS.en[fieldKey]
  if (!includeActionPrefix) return fieldQuestion
  const prefix = `${pack.actionFieldLabel}: ${pack.actionTitles[actionId]}.`
  return `${prefix} ${fieldQuestion}`
}

export function getWrongLanguageWarning(language: LanguageCode): string {
  const map: Record<LanguageCode, string> = {
    en: 'Please enter details only in English (your selected website language).',
    te: 'దయచేసి వివరాలను మీరు ఎంచుకున్న తెలుగు భాషలోనే ఇవ్వండి.',
    hi: 'कृपया विवरण केवल चुनी गई हिन्दी भाषा में ही दर्ज करें।',
    mr: 'कृपया तपशील फक्त निवडलेल्या मराठी भाषेतच नोंदवा.',
    bn: 'অনুগ্রহ করে শুধুমাত্র নির্বাচিত বাংলা ভাষাতেই তথ্য দিন।',
    ta: 'தயவுசெய்து தேர்ந்தெடுக்கப்பட்ட தமிழ் மொழியில் மட்டுமே விவரங்களை உள்ளிடவும்.',
    kn: 'ದಯವಿಟ್ಟು ಆಯ್ಕೆಮಾಡಿದ ಕನ್ನಡ ಭಾಷೆಯಲ್ಲೇ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.',
    gu: 'કૃપા કરીને પસંદ કરેલી ગુજરાતી ભાષામાં જ વિગતો દાખલ કરો.',
  }
  return map[language] ?? map.en
}

export function isSkipAnswer(raw: string): boolean {
  return /^(skip|no|none|done|pass|nothing|next|leave|later|స్కిప్|వద్దు|లేదు|అయిపోయింది|తర్వాత|स्किप|नहीं|छोड़ो|आगे|हो गया|सोडा|पुढे|বাদ|থাক|தவிர்|இல்லை|ಬಿಡಿ|ಇಲ್ಲ|છોડો|નહીં)$/i.test(
    raw.trim(),
  )
}
