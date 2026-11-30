import type { LanguageCode } from './types'

type GlossaryEntry = {
  en: string
  terms: Partial<Record<LanguageCode, string[]>>
}

const PRODUCT_GLOSSARY: GlossaryEntry[] = [
  // Common multi-word phrases & brands (ordered longest-first at lookup time)
  {
    en: 'Quick counter sale',
    terms: {
      hi: ['त्वरित काउंटर बिक्री', 'तुरंत बिक्री'],
      te: ['క్విక్ కౌంటర్ సేల్', 'త్వరిత అమ్మకం'],
      mr: ['त्वरित काउंटर विक्री'],
      bn: ['দ্রুত কাউন্টার বিক্রি'],
      ta: ['விரைவு விற்பனை'],
      kn: ['ತ್ವರಿತ ಮಾರಾಟ'],
      gu: ['ઝડપી વેચાણ'],
    },
  },
  {
    en: 'Good Day',
    terms: {
      hi: ['गुड डे'],
      te: ['గుడ్ డే', 'గుడ్డే'],
      mr: ['गुड डे'],
      bn: ['গুড ডে'],
      ta: ['குட் டே'],
      kn: ['ಗುಡ್ ಡೇ'],
      gu: ['ગુડ ડે'],
    },
  },
  {
    en: 'Parle-G',
    terms: {
      hi: ['पारले जी', 'पारले-जी', 'पारलेजी'],
      te: ['పార్లే జీ', 'పార్లే-జీ', 'పార్లేజీ'],
      mr: ['पार्ले जी'],
      bn: ['পার্লে জি'],
      ta: ['பார்லே ஜி'],
      kn: ['ಪಾರ್ಲೆ ಜಿ'],
      gu: ['પાર્લે જી'],
    },
  },
  {
    en: 'Tata Tea',
    terms: {
      hi: ['टाटा चाय', 'टाटा टी'],
      te: ['టాటా టీ', 'టాటా చాయ్'],
      mr: ['टाटा चहा'],
      bn: ['টাটা চা'],
      ta: ['டாடா டீ', 'டாடா தேநீர்'],
      kn: ['ಟಾಟಾ ಟೀ', 'ಟಾಟಾ ಚಹಾ'],
      gu: ['ટાટા ચા'],
    },
  },
  {
    en: 'Basmati Rice',
    terms: {
      hi: ['बासमती चावल'],
      te: ['బాస్మతి బియ్యం'],
      mr: ['बासमती तांदूळ'],
      bn: ['বাসমতি চাল'],
      ta: ['பாஸ்மதி அரிசி'],
      kn: ['ಬಾಸ್ಮತಿ ಅಕ್ಕಿ'],
      gu: ['બાસમતી ચોખા'],
    },
  },
  {
    en: 'Sunflower Oil',
    terms: {
      hi: ['सूरजमुखी तेल', 'सनफ्लावर ऑयल'],
      te: ['సన్‌ఫ్లవర్ ఆయిల్', 'సన్ ఫ్లవర్ ఆయిల్', 'సన్ ఫ్లవర్ నూనె'],
      mr: ['सूर्यफूल तेल'],
      bn: ['সূর্যমুখী তেল'],
      ta: ['சூரியகாந்தி எண்ணெய்'],
      kn: ['ಸೂರ್ಯಕಾಂತಿ ಎಣ್ಣೆ'],
      gu: ['સૂર્યમુખી તેલ'],
    },
  },
  {
    en: 'Dairy Milk',
    terms: {
      hi: ['डेयरी मिल्क'],
      te: ['డైరీ మిల్క్'],
      mr: ['डेअरी मिल्क'],
      bn: ['ডেয়ারি মিল্ক'],
      ta: ['டெய்ரி மில்க்'],
      kn: ['ಡೈರಿ ಮಿಲ್ಕ್'],
      gu: ['ડેરી મિલ્ક'],
    },
  },
  {
    en: 'Family Pack',
    terms: {
      hi: ['फैमिली पैक'],
      te: ['ఫ్యామిలీ ప్యాక్'],
      mr: ['फॅमिली पॅक'],
      bn: ['ফ্যামিলি প্যাক'],
      ta: ['பேமிலி பேக்'],
      kn: ['ಫ್ಯಾಮಿಲಿ ಪ್ಯಾಕ್'],
      gu: ['ફેમિલી પેક'],
    },
  },
  {
    en: 'Toor Dal',
    terms: {
      hi: ['तूर दाल', 'अरहर दाल'],
      te: ['కందిపప్పు', 'కంది పప్పు'],
      mr: ['तूर डाळ'],
      bn: ['অড়হর ডাল'],
      ta: ['துவரம் பருப்பு'],
      kn: ['ತೊಗರಿ ಬೇಳೆ'],
      gu: ['તુવેર દાળ'],
    },
  },
  {
    en: 'Turmeric Powder',
    terms: {
      hi: ['हल्दी पाउडर'],
      te: ['పసుపు పొడి'],
      mr: ['हळद पूड'],
      bn: ['হলুদ গুঁড়া'],
      ta: ['மஞ்சள் தூள்'],
      kn: ['ಅರಿಶಿನ ಪುಡಿ'],
      gu: ['હળદર પાવડર'],
    },
  },
  {
    en: 'Chilli Powder',
    terms: {
      hi: ['मिर्च पाउडर', 'लाल मिर्च पाउडर'],
      te: ['కారం పొడి', 'మిరపకాయ పొడి'],
      mr: ['मिरची पूड'],
      bn: ['মরিচ গুঁড়া'],
      ta: ['மிளகாய் தூள்'],
      kn: ['ಮೆಣಸಿನ ಪುಡಿ'],
      gu: ['મરચું પાવડર'],
    },
  },
  // Brands
  { en: 'Tata', terms: { hi: ['टाटा'], te: ['టాటా'], mr: ['टाटा'], bn: ['টাটা'], ta: ['டாடா'], kn: ['ಟಾಟಾ'], gu: ['ટાટા'] } },
  { en: 'Amul', terms: { hi: ['अमूल'], te: ['అమూల్'], mr: ['अमूल'], bn: ['আমূল'], ta: ['அமுல்'], kn: ['ಅಮುಲ್'], gu: ['અમૂલ'] } },
  { en: 'Fortune', terms: { hi: ['फॉर्च्यून'], te: ['ఫార్చ్యూన్'], mr: ['फॉर्च्यून'], bn: ['ফরচুন'], ta: ['பார்ச்சூன்'], kn: ['ಫಾರ್ಚೂನ್'], gu: ['ફોર્ચ્યુન'] } },
  { en: 'Dove', terms: { hi: ['डव'], te: ['డవ్'], mr: ['डव्ह'], bn: ['ডাভ'], ta: ['டவ்'], kn: ['ಡವ್'], gu: ['ડવ'] } },
  { en: 'Lux', terms: { hi: ['लक्स'], te: ['లక్స్'], mr: ['लक्स'], bn: ['লাক্স'], ta: ['லக்ஸ்'], kn: ['ಲಕ್ಸ್'], gu: ['લક્સ'] } },
  { en: 'Santoor', terms: { hi: ['संतूर'], te: ['సంతూర్'], mr: ['संतूर'], bn: ['সন্তুর'], ta: ['சந்தூர்'], kn: ['ಸಂತೂರ್'], gu: ['સંતૂર'] } },
  { en: 'Colgate', terms: { hi: ['कोलगेट'], te: ['కోల్గేట్', 'కోల్‌గేట్'], mr: ['कोलगेट'], bn: ['কোলগেট'], ta: ['கோல்கேட்'], kn: ['ಕೋಲ್ಗೇಟ್'], gu: ['કોલગેટ'] } },
  { en: 'Maggie', terms: { hi: ['मैगी'], te: ['మ్యాగీ', 'మాగీ'], mr: ['मॅगी'], bn: ['ম্যাগি'], ta: ['மேகி'], kn: ['ಮ್ಯಾಗಿ'], gu: ['મેગી'] } },
  { en: 'Britannia', terms: { hi: ['ब्रिटानिया'], te: ['బ్రిటానియా'], mr: ['ब्रिटानिया'], bn: ['ব্রিটানিয়া'], ta: ['பிரிட்டானியா'], kn: ['ಬ್ರಿಟಾನಿಯಾ'], gu: ['બ્રિટાનિયા'] } },
  { en: 'Lays', terms: { hi: ['लेज'], te: ['లేస్'], mr: ['लेज'], bn: ['লেজ'], ta: ['லேஸ்'], kn: ['ಲೇಸ್'], gu: ['લેઝ'] } },
  // Core grocery items & nouns
  {
    en: 'Biscuits',
    terms: {
      hi: ['बिस्कुट', 'बिस्किट'],
      te: ['బిస్కెట్లు', 'బిస్కెట్'],
      mr: ['बिस्कीट'],
      bn: ['বিস্কুট'],
      ta: ['பிஸ்கட்', 'பிஸ்கட்கள்'],
      kn: ['ಬಿಸ್ಕತ್ತು', 'ಬಿಸ್ಕತ್'],
      gu: ['બિસ્કિટ'],
    },
  },
  {
    en: 'Rice',
    terms: {
      hi: ['चावल'],
      te: ['బియ్యం', 'అన్నం'],
      mr: ['तांदूळ'],
      bn: ['চাল'],
      ta: ['அரிசி'],
      kn: ['ಅಕ್ಕಿ'],
      gu: ['ચોખા'],
    },
  },
  {
    en: 'Tea',
    terms: {
      hi: ['चाय', 'टी'],
      te: ['టీ', 'చాయ్'],
      mr: ['चहा'],
      bn: ['চা'],
      ta: ['தேநீர்', 'டீ'],
      kn: ['ಚಹಾ', 'ಟೀ'],
      gu: ['ચા'],
    },
  },
  {
    en: 'Milk',
    terms: {
      hi: ['दूध', 'मिल्क'],
      te: ['పాలు', 'పాల', 'మిల్క్'],
      mr: ['दूध', 'दुध'],
      bn: ['দুধ'],
      ta: ['பால்'],
      kn: ['ಹಾಲು'],
      gu: ['દૂધ'],
    },
  },
  {
    en: 'Oil',
    terms: {
      hi: ['तेल', 'ऑयल'],
      te: ['నూనె', 'ఆయిల్'],
      mr: ['तेल'],
      bn: ['তেল'],
      ta: ['எண்ணெய்'],
      kn: ['ಎಣ್ಣೆ'],
      gu: ['તેલ'],
    },
  },
  {
    en: 'Sugar',
    terms: {
      hi: ['चीनी', 'शक्कर'],
      te: ['పంచదార', 'చక్కెర', 'సక్కెర'],
      mr: ['साखर'],
      bn: ['চিনি'],
      ta: ['சர்க்கரை'],
      kn: ['ಸಕ್ಕರೆ'],
      gu: ['ખાંડ'],
    },
  },
  {
    en: 'Salt',
    terms: {
      hi: ['नमक'],
      te: ['ఉప్పు'],
      mr: ['मीठ'],
      bn: ['লবণ'],
      ta: ['உப்பு'],
      kn: ['ಉಪ್ಪು'],
      gu: ['મીઠું'],
    },
  },
  {
    en: 'Dal',
    terms: {
      hi: ['दाल'],
      te: ['పప్పు', 'పప్పులు'],
      mr: ['डाळ'],
      bn: ['ডাল'],
      ta: ['பருப்பு'],
      kn: ['ಬೇಳೆ'],
      gu: ['દાળ'],
    },
  },
  {
    en: 'Flour',
    terms: {
      hi: ['आटा'],
      te: ['పిండి', 'గోధుమ పిండి'],
      mr: ['पीठ'],
      bn: ['আটা'],
      ta: ['மாவு'],
      kn: ['ಹಿಟ್ಟು'],
      gu: ['લોટ'],
    },
  },
  {
    en: 'Soap',
    terms: {
      hi: ['साबुन', 'सोप'],
      te: ['సబ్బు', 'సోప్'],
      mr: ['साबण'],
      bn: ['সাবান'],
      ta: ['சோப்பு'],
      kn: ['ಸಾಬೂನು'],
      gu: ['સાબુ'],
    },
  },
  {
    en: 'Coffee',
    terms: { hi: ['कॉफी', 'कॉफ़ी'], te: ['కాఫీ'], mr: ['कॉफी'], bn: ['কফি'], ta: ['காபி'], kn: ['ಕಾಫಿ'], gu: ['કોફી'] },
  },
  { en: 'Butter', terms: { hi: ['मक्खन', 'बटर'], te: ['బటర్', 'వెన్న'], mr: ['लोणी'], bn: ['মাখন'], ta: ['வெண்ணெய்'], kn: ['ಬೆಣ್ಣೆ'], gu: ['માખણ'] } },
  { en: 'Bread', terms: { hi: ['ब्रेड'], te: ['బ్రెడ్'], mr: ['ब्रेड'], bn: ['পাউরুটি'], ta: ['பிரெட்'], kn: ['ಬ್ರೆಡ್'], gu: ['બ્રેડ'] } },
  { en: 'Ghee', terms: { hi: ['घी'], te: ['నెయ్యి', 'ఘీ'], mr: ['तूप'], bn: ['ঘি'], ta: ['நெய்'], kn: ['ತುಪ್ಪ'], gu: ['ઘી'] } },
  { en: 'Curd', terms: { hi: ['दही'], te: ['పెరుగు'], mr: ['दही'], bn: ['দই'], ta: ['தயிர்'], kn: ['ಮೊಸರು'], gu: ['દહીં'] } },
  { en: 'Eggs', terms: { hi: ['अंडे', 'अंडा'], te: ['గుడ్లు', 'కోడిగుడ్లు'], mr: ['अंडी'], bn: ['ডিম'], ta: ['முட்டை'], kn: ['ಮೊಟ್ಟೆ'], gu: ['ઈંડા'] } },
  { en: 'Chips', terms: { hi: ['चिप्स'], te: ['చిప్స్'], mr: ['चिप्स'], bn: ['চিপস'], ta: ['சிப்ஸ்'], kn: ['ಚಿಪ್ಸ್'], gu: ['ચિપ્સ'] } },
  { en: 'Noodles', terms: { hi: ['नूडल्स'], te: ['నూడిల్స్'], mr: ['नूडल्स'], bn: ['নুডলস'], ta: ['நூடுல்ஸ்'], kn: ['ನೂಡಲ್ಸ್'], gu: ['નૂડલ્સ'] } },
  { en: 'Chocolate', terms: { hi: ['चॉकलेट'], te: ['చాక్లెట్'], mr: ['चॉकलेट'], bn: ['চকলেট'], ta: ['சாக்லேட்'], kn: ['ಚಾಕೊಲೇಟ್'], gu: ['ચોકલેટ'] } },
  { en: 'Water', terms: { hi: ['पानी'], te: ['నీళ్లు', 'వాటర్'], mr: ['पाणी'], bn: ['পানি', 'জল'], ta: ['தண்ணீர்'], kn: ['ನೀರು'], gu: ['પાણી'] } },
  { en: 'Bottle', terms: { hi: ['बोतल'], te: ['బాటిల్'], mr: ['बाटली'], bn: ['বোতল'], ta: ['பாட்டில்'], kn: ['ಬಾಟಲಿ'], gu: ['બોટલ'] } },
  { en: 'Shampoo', terms: { hi: ['शैंपू'], te: ['షాంపూ'], mr: ['शॅम्पू'], bn: ['শ্যাম্পু'], ta: ['ஷாம்பூ'], kn: ['ಶಾಂಪೂ'], gu: ['શેમ્પૂ'] } },
  { en: 'Toothpaste', terms: { hi: ['टूथपेस्ट'], te: ['టూత్‌పేస్ట్', 'పేస్ట్'], mr: ['टूथपेस्ट'], bn: ['টুথপেস্ট'], ta: ['பற்பசை'], kn: ['ಟೂತ್‌ಪೇಸ್ಟ್'], gu: ['ટૂથપેસ્ટ'] } },
  { en: 'Detergent', terms: { hi: ['सर्फ', 'डिटर्जेंट'], te: ['సర్ఫ్', 'డిటర్జెంట్'], mr: ['सर्फ'], bn: ['সার্ফ'], ta: ['சலவை தூள்'], kn: ['ಡಿಟರ್ಜೆಂಟ್'], gu: ['ડિટર્જન્ટ'] } },
  { en: 'Turmeric', terms: { hi: ['हल्दी'], te: ['పసుపు'], mr: ['हळद'], bn: ['হলুদ'], ta: ['மஞ்சள்'], kn: ['ಅರಿಶಿನ'], gu: ['હળદર'] } },
  { en: 'Onion', terms: { hi: ['प्याज', 'प्याज़'], te: ['ఉల్లిపాయలు', 'ఉల్లిపాయ'], mr: ['कांदा'], bn: ['পেঁয়াজ'], ta: ['வெங்காயம்'], kn: ['ಈರುಳ್ಳಿ'], gu: ['ડુંગળી'] } },
  { en: 'Potato', terms: { hi: ['आलू'], te: ['బంగాళాదుంప', 'బంగాళాదుంపలు', 'ఆలుగడ్డ'], mr: ['बटाटा'], bn: ['আলু'], ta: ['உருளைக்கிழங்கு'], kn: ['ಆಲೂಗಡ್ಡೆ'], gu: ['બટાકા'] } },
  { en: 'Tomato', terms: { hi: ['टमाटर'], te: ['టమాటా', 'టొమాటో'], mr: ['टोमॅटो'], bn: ['টমেটো'], ta: ['தக்காளி'], kn: ['ಟೊಮೇಟೊ'], gu: ['ટામેટા'] } },
  { en: 'Jaggery', terms: { hi: ['गुड़'], te: ['బెల్లం'], mr: ['गूळ'], bn: ['গুড়'], ta: ['வெல்லம்'], kn: ['ಬೆಲ್ಲ'], gu: ['ગોળ'] } },
  { en: 'Honey', terms: { hi: ['शहद'], te: ['తేనె'], mr: ['मध'], bn: ['মধু'], ta: ['தேன்'], kn: ['ಜೇನುतुಪ್ಪ', 'ಜೇನು'], gu: ['મધ'] } },
  { en: 'Masala', terms: { hi: ['मसाला'], te: ['మసాలా'], mr: ['मसाला'], bn: ['মসলা'], ta: ['மசாலா'], kn: ['ಮಸಾಲಾ'], gu: ['મસાલા'] } },
  { en: 'Powder', terms: { hi: ['पाउडर'], te: ['పొడి', 'పౌడర్'], mr: ['पावडर'], bn: ['গুঁড়া'], ta: ['தூள்'], kn: ['ಪುಡಿ'], gu: ['પાવડર'] } },
  { en: 'Pickle', terms: { hi: ['अचार'], te: ['పచ్చడి'], mr: ['लोणचे'], bn: ['আচার'], ta: ['ஊறுகாய்'], kn: ['ಉಪ್ಪಿನಕಾಯಿ'], gu: ['અથાણું'] } },
  { en: 'Sweets', terms: { hi: ['मिठाई', 'स्वीट्स'], te: ['స్వీట్స్', 'మిఠాయి'], mr: ['मिठाई'], bn: ['মিষ্টি'], ta: ['இனிப்பு'], kn: ['ಸಿಹಿತಿಂಡಿ'], gu: ['મીઠાઈ'] } },
  { en: 'Gold', terms: { hi: ['गोल्ड'], te: ['గోల్డ్'], mr: ['गोल्ड'], bn: ['গোল্ড'], ta: ['கோல்ட்'], kn: ['ಗೋಲ್ಡ್'], gu: ['ગೋલ્ડ'] } },
  { en: 'Pack', terms: { hi: ['पैक'], te: ['ప్యాక్'], mr: ['पॅक'], bn: ['প্যাক'], ta: ['பேக்'], kn: ['ಪ್ಯಾಕ್'], gu: ['પેક'] } },
  { en: 'Packet', terms: { hi: ['पैकेट'], te: ['ప్యాకెట్'], mr: ['पॅकेट'], bn: ['প্যাকেট'], ta: ['பாக்கெட்'], kn: ['ಪ್ಯಾಕೆಟ್'], gu: ['પેકેટ'] } },
  { en: 'Matchbox', terms: { hi: ['माचिस'], te: ['అగ్గిపెట్టె'], mr: ['काडीपेटी'], bn: ['দিয়াশলাই'], ta: ['தீப்பெட்டி'], kn: ['ಬೆಂಕಿಪೊಟ್ಟಣ'], gu: ['માચીસ'] } },
  { en: 'Agarbatti', terms: { hi: ['अगरबत्ती'], te: ['అగరబత్తి'], mr: ['अगरबत्ती'], bn: ['ধূপ'], ta: ['ஊதுபத்தி'], kn: ['ಅಗರಬತ್ತಿ'], gu: ['અગરબત્તી'] } },
]

// Shared Brahmic Unicode block bases for Devanagari, Bengali, Gujarati, Tamil, Telugu, Kannada
const INDIC_BLOCKS = [0x0900, 0x0980, 0x0a80, 0x0b80, 0x0c00, 0x0c80]

const IND_VOWELS: Record<number, string> = {
  0x05: 'a', 0x06: 'aa', 0x07: 'i', 0x08: 'ee', 0x09: 'u', 0x0a: 'oo',
  0x0b: 'ru', 0x0e: 'e', 0x0f: 'e', 0x10: 'ai', 0x11: 'o', 0x12: 'o', 0x13: 'o', 0x14: 'au',
}

const MATRAS: Record<number, string> = {
  0x3e: 'aa', 0x3f: 'i', 0x40: 'ee', 0x41: 'u', 0x42: 'oo', 0x43: 'ru',
  0x46: 'e', 0x47: 'e', 0x48: 'ai', 0x4a: 'o', 0x4b: 'o', 0x4c: 'au', 0x45: 'ae', 0x49: 'aw',
}

const CONSONANTS: Record<number, string> = {
  0x15: 'k', 0x16: 'kh', 0x17: 'g', 0x18: 'gh', 0x19: 'ng',
  0x1a: 'ch', 0x1b: 'chh', 0x1c: 'j', 0x1d: 'jh', 0x1e: 'ny',
  0x1f: 't', 0x20: 'th', 0x21: 'd', 0x22: 'dh', 0x23: 'n',
  0x24: 't', 0x25: 'th', 0x26: 'd', 0x27: 'dh', 0x28: 'n', 0x29: 'n',
  0x2a: 'p', 0x2b: 'ph', 0x2c: 'b', 0x2d: 'bh', 0x2e: 'm',
  0x2f: 'y', 0x30: 'r', 0x31: 'r', 0x32: 'l', 0x33: 'l', 0x34: 'zh',
  0x35: 'v', 0x36: 'sh', 0x37: 'sh', 0x38: 's', 0x39: 'h',
  0x58: 'q', 0x59: 'kh', 0x5a: 'gh', 0x5b: 'z', 0x5c: 'r', 0x5d: 'rh', 0x5e: 'f', 0x5f: 'y',
}

function getIndicOffset(ch: string): { base: number; offset: number } | null {
  const code = ch.charCodeAt(0)
  for (const base of INDIC_BLOCKS) {
    if (code >= base && code <= base + 0x7f) {
      return { base, offset: code - base }
    }
  }
  return null
}

/**
 * Deterministic syllable-by-syllable Brahmic script transliterator into clean Romanized English.
 */
export function transliterateIndicToEnglish(input: string): string {
  if (!/[^\x00-\x7F]/.test(input)) return input
  const chars = Array.from(input)
  let out = ''

  for (let i = 0; i < chars.length; i += 1) {
    const cur = getIndicOffset(chars[i])
    if (!cur) {
      out += chars[i]
      continue
    }
    const off = cur.offset

    // Indic numerals 0-9 (offset 0x66 - 0x6F)
    if (off >= 0x66 && off <= 0x6f) {
      out += String(off - 0x66)
      continue
    }

    if (off === 0x02) {
      out += 'n'
      continue
    }
    if (off === 0x03) {
      out += 'h'
      continue
    }
    if (IND_VOWELS[off] !== undefined) {
      out += IND_VOWELS[off]
      continue
    }

    const cons = CONSONANTS[off]
    if (cons !== undefined) {
      out += cons
      const next = i + 1 < chars.length ? getIndicOffset(chars[i + 1]) : null
      if (next && next.base === cur.base) {
        if (next.offset === 0x4d) {
          // Virama / Halant suppresses inherent vowel
          i += 1
          continue
        }
        if (MATRAS[next.offset] !== undefined) {
          out += MATRAS[next.offset]
          i += 1
          continue
        }
      }
      // South Indian Brahmic scripts (Telugu/Kannada) pronounce final inherent 'a' unless virama suppresses it
      const isWordEnd = !next
      const keepTrailingA = isWordEnd && (cur.base === 0x0c00 || cur.base === 0x0c80)
      if (!isWordEnd || keepTrailingA) {
        out += 'a'
      }
      continue
    }

    if (MATRAS[off] !== undefined) {
      out += MATRAS[off]
    }
  }

  return out
    .replace(/aa/g, 'a')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ''))
    .join(' ')
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Translates any stored product name to English (using dictionary first, then phonetic transliteration).
 */
export function translateProductToEnglish(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || !/[^\x00-\x7F]/.test(trimmed)) return trimmed

  let working = trimmed
  // Apply longest multi-word glossary aliases across all Indic languages -> English
  const replacements: { pattern: string; en: string }[] = []
  for (const entry of PRODUCT_GLOSSARY) {
    for (const list of Object.values(entry.terms)) {
      if (!list) continue
      for (const term of list) {
        replacements.push({ pattern: term, en: entry.en })
      }
    }
  }
  replacements.sort((a, b) => b.pattern.length - a.pattern.length)

  for (const { pattern, en } of replacements) {
    const re = new RegExp(`(^|[\\s,.;:!?()\\-/])${escapeReg(pattern)}(?=$|[\\s,.;:!?()\\-/])`, 'gi')
    working = working.replace(re, `$1${en}`)
  }

  // Transliterate any remaining non-ASCII Indic tokens into Romanized English
  if (/[^\x00-\x7F]/.test(working)) {
    working = working
      .split(/\s+/)
      .map((tok) => (/[^\x00-\x7F]/.test(tok) ? transliterateIndicToEnglish(tok) : tok))
      .join(' ')
  }

  return working.replace(/\s+/g, ' ').trim()
}

const LANG_SCRIPT_RANGES: Partial<Record<LanguageCode, RegExp>> = {
  hi: /[\u0900-\u097F]/,
  mr: /[\u0900-\u097F]/,
  bn: /[\u0980-\u09FF]/,
  gu: /[\u0A80-\u0AFF]/,
  ta: /[\u0B80-\u0BFF]/,
  te: /[\u0C00-\u0C7F]/,
  kn: /[\u0C80-\u0CFF]/,
}

/**
 * Displays a product name in the user's currently selected UI language.
 * - Switching to English translates Telugu/Hindi/etc. product names into English cleanly.
 * - Switching to an Indic language translates known English/other-script product terms into that language while preserving native words already in that script.
 */
export function localizeProductName(name: string, language: LanguageCode): string {
  const trimmed = name.trim()
  if (!trimmed) return ''

  if (language === 'en') {
    return /[^\x00-\x7F]/.test(trimmed) ? translateProductToEnglish(trimmed) : trimmed
  }

  const targetScriptRe = LANG_SCRIPT_RANGES[language]
  const sortedEntries = [...PRODUCT_GLOSSARY].sort((a, b) => b.en.length - a.en.length)

  // If the stored name already contains characters in the active Indic script, keep those tokens intact
  // and translate only remaining ASCII / other-script tokens cleanly word-by-word.
  if (targetScriptRe && targetScriptRe.test(trimmed)) {
    return trimmed
      .split(/\s+/)
      .map((tok) => {
        if (targetScriptRe.test(tok)) return tok
        const engTok = /[^\x00-\x7F]/.test(tok) ? translateProductToEnglish(tok) : tok
        for (const entry of sortedEntries) {
          const targetTerms = entry.terms[language]
          if (targetTerms?.length && entry.en.toLowerCase() === engTok.toLowerCase()) {
            return targetTerms[0]
          }
        }
        return tok
      })
      .join(' ')
      .trim()
  }

  const englishForm = /[^\x00-\x7F]/.test(trimmed) ? translateProductToEnglish(trimmed) : trimmed
  let working = englishForm
  for (const entry of sortedEntries) {
    const targetTerms = entry.terms[language]
    if (!targetTerms?.length) continue
    const re = new RegExp(`\\b${escapeReg(entry.en)}\\b`, 'gi')
    working = working.replace(re, targetTerms[0])
  }

  return working.replace(/\s+/g, ' ').trim()
}

/**
 * Checks that entered details match the user's currently selected website language.
 * Known catalog/glossary products are automatically translated into the selected script first.
 */
export function checkTextMatchesSelectedLanguage(
  rawText: string,
  language: LanguageCode,
  options: { strictIndic?: boolean } = {},
): { ok: boolean; normalized: string } {
  const trimmed = rawText.trim()
  if (!trimmed) return { ok: true, normalized: '' }

  // Pure numbers, signed stock adjustments (+10, -2), phone numbers, currency digits
  if (/^[+-]?\d+(?:[.,]\d+)?(?:\s*(?:kg|g|gm|ml|l|pcs|₹|rs\.?))?$/i.test(trimmed)) {
    return { ok: true, normalized: trimmed }
  }

  if (language === 'en') {
    const hasForeign = /[^\x00-\x7F₹–—‘’“”·]/.test(trimmed)
    if (hasForeign) return { ok: false, normalized: trimmed }
    return { ok: true, normalized: trimmed }
  }

  // Reject characters belonging to a different Indic Unicode block than selected language
  const targetRange = LANG_SCRIPT_RANGES[language]
  for (const [otherLang, range] of Object.entries(LANG_SCRIPT_RANGES) as Array<[LanguageCode, RegExp]>) {
    if (otherLang === language) continue
    // Hindi & Marathi share Devanagari
    if ((language === 'hi' && otherLang === 'mr') || (language === 'mr' && otherLang === 'hi')) continue
    if (range.test(trimmed) && !(targetRange && targetRange.test(trimmed))) {
      return { ok: false, normalized: trimmed }
    }
  }

  const normalized = localizeProductName(trimmed, language)

  if (options.strictIndic) {
    // Strip standard measurement/unit/currency tokens before checking for stray Latin letters
    const withoutUnits = normalized.replace(/\b(?:\d+(?:kg|g|gm|ml|l|pcs)?|upi|qr|rs)\b/gi, '').trim()
    if (/[A-Za-z]{2,}/.test(withoutUnits) && !(targetRange && targetRange.test(withoutUnits))) {
      return { ok: false, normalized }
    }
  }

  return { ok: true, normalized }
}
