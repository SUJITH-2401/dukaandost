import { answerPeriodSummary, answerProfitQuery, generateBusinessInsights, getExpenseTrends, getTopProducts } from './insights'
import { getStructuredUiCopy } from './localizedTemplates'
import { localizeProductName } from './productDisplay'
import {
  findBestProductMatch,
  formatMoney,
  getCustomerBalances,
  getDates,
  localDateIso,
  offsetLocalDateIso,
  productMatches,
} from './storage'
import type { LanguageCode, ParsedVoiceCommand, WorkspaceData } from './types'

interface SiteTopic {
  id: string
  keywords: RegExp
  answer: Partial<Record<LanguageCode, string>> & { en: string }
  suggestedView?: 'overview' | 'sales' | 'inventory' | 'expenses' | 'customers' | 'assistant' | 'settings'
}

const SITE_TOPICS: SiteTopic[] = [
  {
    id: 'capabilities',
    keywords:
      /(what can you do|help|features|capabilities|commands|how to use|guide|menu|modules|pages|about dukaandost|who are you|what is dukaandost|क्या कर सकते|मदद|సహాయం|ఏమి చేయగలవు|काय करू शकतो|की করতে পারো|என்ன செய்ய முடியும்|ಏನು ಮಾಡಬಹುದು|શું કરી શકો)/i,
    answer: {
      en: 'I am DukaanDost — your voice-first shop partner. This website has 7 sections: Overview (KPIs, 7-day chart, insights), Voice Dost (8-language voice commands), Sales, Inventory (products, stock & new items), Expenses, Udhaar / Credit, and Settings (8 languages, JSON/CSV export, Demo vs My Shop). Speak any sale, expense, item, navigation, or question!',
      hi: 'मैं दुकानदोस्त हूँ — आपका वॉइस बिजनेस पार्टनर। इस वेबसाइट में 7 हिस्से हैं: अवलोकन, वॉइस दोस्त (8 भाषाएँ), बिक्री, स्टॉक/इन्वेंटरी, खर्च, उधार खाता, और सेटिंग्स (JSON/CSV बैकअप, डेमो/मेरा डेटा)। कोई भी काम बोलकर करें!',
      te: 'నేను దుకాణ్‌దోస్త్ — మీ వాయిస్ వ్యాపార సహాయకుడిని. ఇందులో 7 విభాగాలు ఉన్నాయి: అవలోకనం, వాయిస్ దోస్త్ (8 భాషలు), అమ్మకాలు, స్టాక్/ఇన్వెంటరీ, ఖర్చులు, అప్పు ఖాతా, మరియు సెట్టింగ్స్. ఏ పని అయినా మాట్లాడి చేయండి!',
      mr: 'मी दुकानदोस्त आहे — तुमचा आवाज व्यवसाय साथीदार. येथे ७ विभाग आहेत: आढावा, व्हॉइस दोस्त, विक्री, साठा, खर्च, उधारी खाते आणि सेटिंग्ज. कोणतेही काम बोलून करा!',
      bn: 'আমি দোকানদোস্ত — আপনার ভয়েস বিজনেস পার্টনার। এখানে ৭টি অংশ আছে: ওভারভিউ, ভয়েস দোস্ত, বিক্রি, স্টক, খরচ, বাকি খাতা ও সেটিংস। যেকোনো কাজ বলেই করুন!',
      ta: 'நான் துகான்தோஸ்ட் — உங்கள் குரல் வணிகத் துணை. இதில் 7 பகுதிகள் உள்ளன: மேலோட்டம், குரல் தோஸ்த், விற்பனை, சரக்கு, செலவுகள், கடன் கணக்கு மற்றும் அமைப்புகள்!',
      kn: 'ನಾನು ದುಕಾನ್‌ದೋಸ್ತ್ — ನಿಮ್ಮ ಧ್ವನಿ ವ್ಯಾಪಾರ ಸಹಾಯಕ. ಇಲ್ಲಿ 7 ವಿಭಾಗಗಳಿವೆ: ಅವಲೋಕನ, ವಾಯ್ಸ್ ದೋಸ್ತ್, ಮಾರಾಟ, ದಾಸ್ತಾನು, ವೆಚ್ಚಗಳು, ಸಾಲ ಖಾತೆ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು!',
      gu: 'હું દુકાનદોસ્ત છું — તમારો વૉઇસ બિઝનેસ પાર્ટનર. અહીં 7 વિભાગો છે: ઝાંખી, વૉઇસ દોસ્ત, વેચાણ, સ્ટોક, ખર્ચ, ઉધાર ખાતું અને સેટિંગ્સ!',
    },
  },
  {
    id: 'profit_logic',
    keywords: /(how does .*profit|explain .*profit|gross profit|cogs|purchase cost|profit unavailable|why.*profit|net operating|\bprofit\b)/i,
    suggestedView: 'inventory',
    answer: {
      en: 'DukaanDost never fakes accounting profit. Gross Profit = Sales − COGS, and Net Operating Profit = Gross Profit − Expenses. If purchase cost is missing in Inventory or a sale is unitemized, it shows Net After Expenses instead.',
      hi: 'दुकानदोस्त कभी गलत मुनाफा नहीं दिखाता। सकल लाभ = बिक्री − खरीद लागत (COGS), और शुद्ध लाभ = सकल लाभ − खर्च। खरीद मूल्य न होने पर खर्च के बाद शुद्ध राशि दिखती है।',
      te: 'దుకాణ్‌దోస్త్ అంచనా లాభం చూపదు. స్థూల లాభం = అమ్మకాలు − కొనుగోలు ఖర్చు (COGS). కొనుగోలు ధర లేకపోతే ఖర్చుల తర్వాత నికర మొత్తం చూపిస్తుంది.',
    },
  },
  {
    id: 'demo_vs_mine',
    keywords: /\b(demo|my shop|my data|workspace|separate|sample data|reset)\b/i,
    suggestedView: 'settings',
    answer: {
      en: 'Demo workspace and My shop workspace are stored separately in your browser so testing never affects your real books. Switch anytime in the header or reset in Settings.',
      hi: 'डेमो और मेरा कार्यक्षेत्र ब्राउज़र में अलग-अलग सहेजे जाते हैं। ऊपर हेडर से कभी भी स्विच करें या सेटिंग्स में रीसेट करें।',
      te: 'డెమో మరియు నా దుకాణం డేటా వేర్వేరుగా బ్రౌజర్‌లో నిల్వ చేయబడతాయి. పై హెర్డర్ నుండి మార్చుకోవచ్చు.',
    },
  },
  {
    id: 'privacy_offline',
    keywords: /\b(privacy|safe|offline|local|stored|cloud|supabase|internet|microphone|recording|audio|security)\b/i,
    suggestedView: 'settings',
    answer: {
      en: 'DukaanDost is 100% local-first in your browser — no raw voice audio is ever recorded or stored, no bank/UPI passwords are asked, and every write previews first.',
      hi: 'दुकानदोस्त ब्राउज़र में पूरी तरह लोकल-फर्स्ट है — आवाज़ की रिकॉर्डिंग सेव नहीं होती और हर बदलाव से पहले पुष्टि ली जाती है।',
      te: 'దుకాణ్‌దోస్త్ బ్రౌజర్‌లో లోకల్-ఫస్ట్‌గా పనిచేస్తుంది — వాయిస్ ఆడియో సేవ్ చేయబడదు, ప్రతి ఎంట్రీ ముందు నిర్ధారణ అడుగుతుంది.',
    },
  },
  {
    id: 'backup_export',
    keywords: /\b(backup|export|download|csv|json|excel|report)\b/i,
    suggestedView: 'settings',
    answer: {
      en: 'Download a JSON backup or CSV ledger anytime from Settings → Data controls, or say “Export CSV” / “Download backup”.',
      hi: 'सेटिंग्स से कभी भी JSON बैकअप या CSV डाउनलोड करें, या बोलें "Export CSV"।',
      te: 'సెట్టింగ్స్ నుండి JSON బ్యాకప్ లేదా CSV ఎప్పుడైనా డౌన్‌లోడ్ చేయండి, లేదా "Export CSV" అని చెప్పండి.',
    },
  },
  {
    id: 'udhaar_help',
    keywords: /\b(udhaar|udhar|credit khata|khata|repayment|partial payment|customer balance)\b/i,
    suggestedView: 'customers',
    answer: {
      en: 'In Udhaar / Credit, customer balances automatically reconcile completed credit sales minus repayments. Say “Raju paid 100 rupees” to record a repayment.',
      hi: 'उधार खाते में ग्राहकों का बकाया अपने-आप जुड़ता-घटता है। बोलें: "राजू ने 100 रुपये दिए"।',
      te: 'అప్పు ఖాతాలో కస్టమర్ల బాకీ లెక్కలు ఆటోమేటిక్‌గా అప్‌డేట్ అవుతాయి. "Raju paid 100 rupees" అని చెప్పండి.',
    },
  },
  {
    id: 'void_undo',
    keywords: /\b(void|undo|mistake|wrong|reverse|cancel transaction|audit)\b/i,
    suggestedView: 'sales',
    answer: {
      en: 'You can void any sale, expense, or repayment — voiding an itemized sale restores stock and keeps an audit trail. Say “Undo last” to reverse your last voice entry.',
      hi: 'आप किसी भी प्रविष्टि को Void कर सकते हैं — इससे स्टॉक वापस जुड़ता है। बोलें "Undo last" या "पिछला हटाओ"।',
      te: 'మీరు ఏ ఎంట్రీనైనా Void చేయవచ్చు — స్టాక్ తిరిగి జమ అవుతుంది. "Undo last" అని చెప్పండి.',
    },
  },
  {
    id: 'languages_info',
    keywords: /\b(language|languages|telugu|hindi|marathi|bengali|tamil|kannada|gujarati|numbers)\b/i,
    suggestedView: 'settings',
    answer: {
      en: 'DukaanDost understands all 8 languages (English, हिन्दी, తెలుగు, मराठी, বাংলা, தமிழ், ಕನ್ನಡ, ગુજરાતી) and numbers from 1 to infinity.',
      hi: 'दुकानदोस्त 8 भारतीय भाषाओं और 1 से अनंत तक की सभी संख्याओं को समझता है।',
      te: 'దుకాణ్‌దోస్త్ 8 భాషలను మరియు 1 నుండి అనంతం వరకు అన్ని సంఖ్యలను అర్థం చేసుకుంటుంది.',
    },
  },
]

function pickLang(map: Partial<Record<LanguageCode, string>> & { en: string }, language: LanguageCode): string {
  return map[language] ?? map.en
}

export function answerSiteTopic(
  rawText: string,
  language: LanguageCode,
): { text: string; view?: SiteTopic['suggestedView'] } | null {
  for (const topic of SITE_TOPICS) {
    if (topic.keywords.test(rawText)) {
      return { text: pickLang(topic.answer, language), view: topic.suggestedView }
    }
  }
  return null
}

export function answerAdvancedQuery(
  command: ParsedVoiceCommand,
  workspace: WorkspaceData,
  language: LanguageCode,
): string {
  const period = command.periodKey
  const { start, end } = getDates(period)
  const today = localDateIso()

  if (command.intent === 'daily_summary') {
    if (language === 'mr' || language === 'bn' || language === 'ta' || language === 'kn' || language === 'gu') {
      const m = calculateLocalizedSummary(workspace, start, end, language)
      if (m) return m
    }
    return answerPeriodSummary(workspace, period, language)
  }

  if (command.intent === 'check_profit') {
    return answerProfitQuery(workspace, period, language)
  }

  if (command.intent === 'payment_breakdown') {
    const completed = workspace.sales.filter(
      (s) => s.status === 'completed' && s.saleDate >= start && s.saleDate <= end,
    )
    const buckets: Record<string, number> = { cash: 0, upi: 0, card: 0, credit: 0, other: 0 }
    for (const s of completed) {
      buckets[s.paymentMethod] = (buckets[s.paymentMethod] ?? 0) + s.total
    }
    const repayments = workspace.creditPayments
      .filter((p) => p.status === 'completed' && p.paymentDate >= start && p.paymentDate <= end)
      .reduce((sum, p) => sum + p.amount, 0)
    if (language === 'te') {
      return `చెల్లింపు వివరాలు (${period}): నగదు ${formatMoney(buckets.cash)}, UPI ${formatMoney(buckets.upi)}, కార్డ్ ${formatMoney(buckets.card)}, అప్పు ${formatMoney(buckets.credit)}. తిరిగి వచ్చిన అప్పు: ${formatMoney(repayments)}.`
    }
    if (language === 'hi') {
      return `भुगतान विवरण (${period}): नकद ${formatMoney(buckets.cash)}, UPI ${formatMoney(buckets.upi)}, कार्ड ${formatMoney(buckets.card)}, उधार ${formatMoney(buckets.credit)}। उधार वसूली: ${formatMoney(repayments)}।`
    }
    return `Payment breakdown (${period}): Cash ${formatMoney(buckets.cash)}, UPI ${formatMoney(buckets.upi)}, Card ${formatMoney(buckets.card)}, Credit (Udhaar) ${formatMoney(buckets.credit)}, Other ${formatMoney(buckets.other)}. Udhaar repayments collected: ${formatMoney(repayments)}.`
  }

  if (command.intent === 'shop_insights') {
    const insights = generateBusinessInsights(workspace)
    if (!insights.length) {
      return pickLang(
        {
          en: 'Everything in your shop looks balanced right now — no urgent alerts!',
          hi: 'आपकी दुकान में सब कुछ संतुलित है — कोई जरूरी चेतावनी नहीं है!',
          te: 'మీ దుకాణంలో అన్నీ బాగున్నాయి — ప్రస్తుతం అలర్ట్స్ ఏమీ లేవు!',
        },
        language,
      )
    }
    return `${language === 'te' ? 'దుకాణం సూచనలు' : language === 'hi' ? 'दुकान के सुझाव' : 'Shop insights'} (${insights.length}): ${insights.map((i, idx) => `${idx + 1}) ${i.title} — ${i.detail}`).join(' ')}`
  }

  if (command.intent === 'audit_history') {
    const logs = workspace.auditLogs.slice(0, 6)
    if (!logs.length) {
      const moves = workspace.inventoryMovements.slice(0, 5)
      if (!moves.length) return 'No audit or stock movement entries recorded yet.'
      return `Recent stock movements: ${moves
        .map((m) => `${localizeProductName(m.productName, language)} (${m.quantity >= 0 ? `+${m.quantity}` : m.quantity} · ${m.reason})`)
        .join('; ')}.`
    }
    return `Recent audit log: ${logs.map((l) => `${l.entityType} ${l.action}: ${l.detail}`).join(' · ')}.`
  }

  if (command.intent === 'check_sales') {
    const completed = workspace.sales.filter(
      (sale) => sale.status === 'completed' && sale.saleDate >= start && sale.saleDate <= end,
    )
    const total = completed.reduce((sum, sale) => sum + sale.total, 0)
    const cashUpi = completed.filter((s) => s.paymentMethod !== 'credit').reduce((sum, s) => sum + s.total, 0)
    return pickLang(
      {
        en: `Sales (${period}): ${formatMoney(total)} across ${completed.length} sale${completed.length === 1 ? '' : 's'} (${formatMoney(cashUpi)} collected directly).`,
        hi: `बिक्री (${period}): कुल ${formatMoney(total)} (${completed.length} लेन-देन, सीधे प्राप्त ${formatMoney(cashUpi)})।`,
        te: `అమ్మకాలు (${period}): మొత్తం ${formatMoney(total)} (${completed.length} లావాదేవీలు, నేరుగా వచ్చినది ${formatMoney(cashUpi)}).`,
        mr: `विक्री (${period}): एकूण ${formatMoney(total)} (${completed.length} व्यवहार).`,
        bn: `বিক্রি (${period}): মোট ${formatMoney(total)} (${completed.length}টি লেনদেন)।`,
        ta: `விற்பனை (${period}): மொத்தம் ${formatMoney(total)} (${completed.length} பதிவுகள்).`,
        kn: `ಮಾರಾಟ (${period}): ಒಟ್ಟು ${formatMoney(total)} (${completed.length} ವಹಿವಾಟುಗಳು).`,
        gu: `વેચાણ (${period}): કુલ ${formatMoney(total)} (${completed.length} વ્યવહારો).`,
      },
      language,
    )
  }

  if (command.intent === 'check_expenses') {
    const completed = workspace.expenses.filter(
      (expense) => expense.status === 'completed' && expense.expenseDate >= start && expense.expenseDate <= end,
    )
    const total = completed.reduce((sum, expense) => sum + expense.amount, 0)
    const byCat = new Map<string, number>()
    for (const e of completed) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount)
    const topCats = Array.from(byCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c, amt]) => `${c} ${formatMoney(amt)}`)
      .join(', ')
    return pickLang(
      {
        en: `Expenses (${period}): ${formatMoney(total)} across ${completed.length} record${completed.length === 1 ? '' : 's'}${topCats ? ` (${topCats})` : ''}.`,
        hi: `खर्च (${period}): कुल ${formatMoney(total)} (${completed.length} प्रविष्टियाँ${topCats ? ` — ${topCats}` : ''})।`,
        te: `ఖర్చులు (${period}): మొత్తం ${formatMoney(total)} (${completed.length} నమోదులు${topCats ? ` — ${topCats}` : ''}).`,
        mr: `खर्च (${period}): एकूण ${formatMoney(total)} (${completed.length} नोंदी).`,
        bn: `খরচ (${period}): মোট ${formatMoney(total)} (${completed.length}টি খরচ)।`,
        ta: `செலவுகள் (${period}): மொத்தம் ${formatMoney(total)} (${completed.length} பதிவுகள்).`,
        kn: `ವೆಚ್ಚಗಳು (${period}): ಒಟ್ಟು ${formatMoney(total)} (${completed.length} ದಾಖಲೆಗಳು).`,
        gu: `ખર્ચ (${period}): કુલ ${formatMoney(total)} (${completed.length} નોંધો).`,
      },
      language,
    )
  }

  if (command.intent === 'check_stock') {
    const active = workspace.products.filter((p) => !p.archived)
    if (command.productName) {
      const match =
        findBestProductMatch(active, command.productName) ??
        active.find((p) => productMatches(p, command.productName))
      if (match) {
        const displayName = localizeProductName(match.name, language)
        const margin =
          match.purchaseCost !== null
            ? ` · Cost ${formatMoney(match.purchaseCost)}, margin ${formatMoney(match.sellingPrice - match.purchaseCost)}`
            : ''
        const lowNote = match.stock <= match.minimumStock ? ' (LOW STOCK)' : ''
        if (language === 'hi') {
          return `${displayName}: स्टॉक ${match.stock}, बिक्री मूल्य ${formatMoney(match.sellingPrice)} (न्यूनतम ${match.minimumStock})${lowNote}।`
        }
        if (language === 'te') {
          return `${displayName}: స్టాక్ ${match.stock}, ధర ${formatMoney(match.sellingPrice)} (కనీసం ${match.minimumStock})${lowNote}.`
        }
        return `${displayName}: ${match.stock} in stock, selling price ${formatMoney(match.sellingPrice)} (min ${match.minimumStock})${margin}${lowNote}.`
      }
    }
    if (/(all|list|full|every|catalog|catalogue|items|అన్ని|సరుకు|सभी|सब|पूर्ण|সব|அனைத்து|ಎಲ್ಲಾ|બધા)/i.test(command.rawSegment)) {
      if (!active.length) return 'Your inventory catalog is currently empty.'
      return `Inventory (${active.length}): ${active
        .map((p) => `${localizeProductName(p.name, language)}: ${p.stock} @ ${formatMoney(p.sellingPrice)}`)
        .join('; ')}.`
    }
    const low = active.filter((p) => p.stock <= p.minimumStock)
    return pickLang(
      {
        en: low.length
          ? `${low.length} low-stock item${low.length > 1 ? 's' : ''}: ${low.map((p) => `${localizeProductName(p.name, 'en')} (${p.stock} left)`).join(', ')}. Total active products: ${active.length}.`
          : `All ${active.length} active products are above minimum stock.`,
        hi: low.length
          ? `${low.length} उत्पाद कम स्टॉक में हैं: ${low.map((p) => `${localizeProductName(p.name, 'hi')} (${p.stock} शेष)`).join(', ')}। कुल उत्पाद: ${active.length}।`
          : `सभी ${active.length} उत्पादों का स्टॉक ठीक है।`,
        te: low.length
          ? `${low.length} ఉత్పత్తులు తక్కువ స్టాక్‌లో ఉన్నాయి: ${low.map((p) => `${localizeProductName(p.name, 'te')} (${p.stock} మిగిలాయి)`).join(', ')}. మొత్తం ఉత్పత్తులు: ${active.length}.`
          : `మొత్తం ${active.length} ఉత్పత్తుల స్టాక్ సరిపడా ఉంది.`,
      },
      language,
    )
  }

  if (command.intent === 'top_products') {
    const top = getTopProducts(workspace, offsetLocalDateIso(29), today)
    if (!top.length) {
      return pickLang(
        {
          en: 'No itemized sales recorded in the last 30 days yet.',
          hi: 'पिछले 30 दिनों में अभी कोई वस्तुवार बिक्री दर्ज नहीं है।',
          te: 'గత 30 రోజుల్లో వస్తువుల వారీగా అమ్మకాలు ఇంకా నమోదు కాలేదు.',
        },
        language,
      )
    }
    const list = top
      .slice(0, 5)
      .map((item, idx) => `${idx + 1}. ${localizeProductName(item.productName, language)} (${item.quantity} · ${formatMoney(item.revenue)})`)
      .join('; ')
    if (language === 'te') return `అత్యధికంగా అమ్ముడైన ఉత్పత్తులు: ${list}.`
    if (language === 'hi') return `सबसे अधिक बिकने वाले उत्पाद: ${list}।`
    return `Top sellers (last 30 days): ${list}.`
  }

  if (command.intent === 'recent_transactions') {
    const count = Math.min(10, Math.max(1, command.quantity ?? 5))
    const combined = [
      ...workspace.sales
        .filter((s) => s.status === 'completed')
        .map((s) => ({
          date: s.createdAt,
          label: `${s.items.map((i) => localizeProductName(i.productName, language)).join(', ')} (+${formatMoney(s.total)}, ${s.paymentMethod})`,
        })),
      ...workspace.expenses
        .filter((e) => e.status === 'completed')
        .map((e) => ({
          date: e.createdAt,
          label: `${e.description} (−${formatMoney(e.amount)}, ${e.category})`,
        })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, count)
    if (!combined.length) return 'No completed transactions recorded yet.'
    return `${language === 'te' ? 'ఇటీవలి లావాదేవీలు' : language === 'hi' ? 'हाल के लेन-देन' : `Last ${combined.length} transactions`}: ${combined.map((c, i) => `${i + 1}) ${c.label}`).join(' · ')}`
  }

  if (command.intent === 'increasing_expenses') {
    const { increasing } = getExpenseTrends(
      workspace,
      offsetLocalDateIso(6),
      today,
      offsetLocalDateIso(13),
      offsetLocalDateIso(7),
    )
    if (!increasing.length) {
      return pickLang(
        {
          en: 'No expense categories are higher this week compared to last week.',
          hi: 'पिछले सप्ताह की तुलना में इस सप्ताह कोई खर्च श्रेणी नहीं बढ़ी है।',
          te: 'గత వారంతో పోలిస్తే ఈ వారం ఏ ఖర్చు విభాగమూ పెరగలేదు.',
        },
        language,
      )
    }
    return `${language === 'te' ? 'పెరుగుతున్న ఖర్చులు' : language === 'hi' ? 'बढ़ते खर्च' : 'Increasing expenses'}: ${increasing
      .slice(0, 3)
      .map((e) => `${e.category}: ${formatMoney(e.recent)} vs ${formatMoney(e.previous)}`)
      .join('; ')}.`
  }

  if (command.intent === 'check_credit') {
    const allBalances = getCustomerBalances(workspace)
    if (command.customerName) {
      const custMatch = allBalances.find((b) =>
        b.customer.name.toLowerCase().includes(command.customerName.toLowerCase()),
      )
      if (custMatch) {
        return `${custMatch.customer.name}: ${formatMoney(custMatch.outstanding)} (${language === 'te' ? 'బాకీ' : language === 'hi' ? 'बकाया' : 'outstanding'} · total credit ${formatMoney(custMatch.totalCreditSales)}, repaid ${formatMoney(custMatch.totalRepaid)}).`
      }
    }
    const due = allBalances.filter((b) => b.outstanding > 0)
    if (!due.length) {
      return pickLang(
        {
          en: 'No customers currently have pending credit (udhaar) balances.',
          hi: 'अभी किसी ग्राहक पर कोई बकाया उधार नहीं है।',
          te: 'ప్రస్తుతం ఏ కస్టమర్‌కూ అప్పు బాకీ లేదు.',
        },
        language,
      )
    }
    const total = due.reduce((s, b) => s + b.outstanding, 0)
    const items = due.map((b) => `${b.customer.name} (${formatMoney(b.outstanding)})`).join(', ')
    if (language === 'te') return `మొత్తం రావాల్సిన అప్పు ${formatMoney(total)} (${due.length} మంది): ${items}.`
    if (language === 'hi') return `कुल बकाया उधार ${formatMoney(total)} (${due.length} ग्राहक): ${items}।`
    return `Total pending udhaar is ${formatMoney(total)} across ${due.length} customer${due.length > 1 ? 's' : ''}: ${items}.`
  }

  if (command.intent === 'search_product') {
    const found = workspace.products.filter((p) => !p.archived && productMatches(p, command.productName))
    return found.length
      ? found
          .map((p) => {
            const margin =
              p.purchaseCost !== null
                ? `, cost ${formatMoney(p.purchaseCost)} (margin ${formatMoney(p.sellingPrice - p.purchaseCost)})`
                : ''
            return `${localizeProductName(p.name, language)} — ${p.stock} in stock @ ${formatMoney(p.sellingPrice)}${margin}`
          })
          .join('; ')
      : `No active product matched “${localizeProductName(command.productName, language)}”.`
  }

  if (command.intent === 'site_help') {
    const topic = answerSiteTopic(command.note || command.rawSegment, language)
    if (topic) return topic.text
    return pickLang(SITE_TOPICS[0].answer, language)
  }

  return ''
}

function calculateLocalizedSummary(
  workspace: WorkspaceData,
  start: string,
  end: string,
  language: LanguageCode,
): string {
  const sales = workspace.sales
    .filter((s) => s.status === 'completed' && s.saleDate >= start && s.saleDate <= end)
    .reduce((sum, s) => sum + s.total, 0)
  const expenses = workspace.expenses
    .filter((e) => e.status === 'completed' && e.expenseDate >= start && e.expenseDate <= end)
    .reduce((sum, e) => sum + e.amount, 0)
  const net = sales - expenses
  const map: Partial<Record<LanguageCode, string>> = {
    mr: `एकूण विक्री ${formatMoney(sales)}, खर्च ${formatMoney(expenses)}, आणि खर्चानंतर निव्वळ शिल्लक ${formatMoney(net)}.`,
    bn: `মোট বিক্রি ${formatMoney(sales)}, খরচ ${formatMoney(expenses)}, এবং খরচের পর নিট ${formatMoney(net)}।`,
    ta: `மொத்த விற்பனை ${formatMoney(sales)}, செலவுகள் ${formatMoney(expenses)}, நிகர தொகை ${formatMoney(net)}.`,
    kn: `ಒಟ್ಟು ಮಾರಾಟ ${formatMoney(sales)}, ವೆಚ್ಚ ${formatMoney(expenses)}, ನಿವ್ವಳ ಉಳಿಕೆ ${formatMoney(net)}.`,
    gu: `કુલ વેચાણ ${formatMoney(sales)}, ખર્ચ ${formatMoney(expenses)}, અને ચોખ્ખી રકમ ${formatMoney(net)}.`,
  }
  return map[language] ?? ''
}

export function intelligentFallbackReply(
  rawText: string,
  _workspace: WorkspaceData,
  language: LanguageCode,
): { text: string; suggestedView?: SiteTopic['suggestedView'] } {
  return {
    text: getStructuredUiCopy(language).rejectMessage(rawText),
  }
}
