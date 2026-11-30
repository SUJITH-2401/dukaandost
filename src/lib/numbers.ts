/**
 * Universal Multilingual Number Normalizer & Parser for DukaanDost.
 * Supports arbitrary scale (1 to Infinity) across all 8 supported languages:
 * English (en), Hindi (hi), Marathi (mr), Bengali (bn), Tamil (ta), Telugu (te), Kannada (kn), Gujarati (gu),
 * covering native Unicode digits, native number words (0-99 irregulars + compound scales),
 * agglutinative stems, and common Hinglish/Tenglish/Tanglish/Banglish/Kanglish/Gujlish transliterations.
 */

const INDIC_DIGIT_BASES = [
  0x0966, // Devanagari (hi, mr)
  0x09e6, // Bengali (bn)
  0x0ae6, // Gujarati (gu)
  0x0be6, // Tamil (ta)
  0x0c66, // Telugu (te)
  0x0ce6, // Kannada (kn)
]

export function convertIndicDigits(input: string): string {
  let out = ''
  for (const ch of input) {
    const code = ch.charCodeAt(0)
    let replaced = false
    for (const base of INDIC_DIGIT_BASES) {
      if (code >= base && code <= base + 9) {
        out += String(code - base)
        replaced = true
        break
      }
    }
    if (!replaced) out += ch
  }
  return out
}

// Pre-tokenization expansions for fused/colloquial compounds across Indic scripts
const FUSED_REPLACEMENTS: [RegExp, string][] = [
  // Fractions
  [/వందన్నర|vandannara/gi, ' 150 '],
  [/వెయ్యిన్నర|veyyinnara/gi, ' 1500 '],
  [/లక్షన్నర|lakshannara/gi, ' 150000 '],
  [/डेढ़|dedh/gi, ' 1.5 '],
  [/ढाई|अढ़ाई|dhai/gi, ' 2.5 '],
  [/అర\b|half\b/gi, ' 0.5 '],
  [/పాతిక|quarter\b/gi, ' 25 '],
  [/డజను|dozen\b/gi, ' 12 '],

  // Telugu fused hundreds
  [/రెండొందల[ు]?|ఇరువందల[ు]?|rendondal[au]?/gi, ' 2 hundred '],
  [/మూడొందల[ు]?|moodondal[au]?/gi, ' 3 hundred '],
  [/నాలుగొందల[ు]?|నాల్గొందల[ు]?|naalugondal[au]?/gi, ' 4 hundred '],
  [/ఐదొందల[ు]?|అయిదొందల[ు]?|aidondal[au]?/gi, ' 5 hundred '],
  [/ఆరొందల[ు]?|aarondal[au]?/gi, ' 6 hundred '],
  [/ఏడొందల[ు]?|edondal[au]?/gi, ' 7 hundred '],
  [/ఎనిమిదొందల[ు]?|enimidondal[au]?/gi, ' 8 hundred '],
  [/తొమ్మిదొందల[ు]?|tommidondal[au]?/gi, ' 9 hundred '],
  [/ఒకటొంద[లు]?/g, ' 1 hundred '],

  // Tamil fused hundreds & thousands
  [/இருநூறு|இருநூற்று|irunooru|irunootru/gi, ' 2 hundred '],
  [/முந்நூறு|முந்நூற்று|munnooru/gi, ' 3 hundred '],
  [/நானூறு|நானூற்று|naanooru/gi, ' 4 hundred '],
  [/ஐந்நூறு|ஐநூறு|ஐந்நூற்று|ainooru/gi, ' 5 hundred '],
  [/அறுநூறு|அறுநூற்று|arunooru/gi, ' 6 hundred '],
  [/எழுநூறு|எழுநூற்று|ezhunooru/gi, ' 7 hundred '],
  [/எண்ணூறு|எண்ணூற்று|ennooru/gi, ' 8 hundred '],
  [/தொள்ளாயிரம்|தொள்ளாயிரத்து|thollayiram/gi, ' 9 hundred '],
  [/இரண்டாயிரம்|இரண்டாயிரத்து|irandayiram/gi, ' 2 thousand '],
  [/மூவாயிரம்|மூவாயிரத்து|மூன்றாயிரம்|moovayiram/gi, ' 3 thousand '],
  [/நாலாயிரம்|நான்காயிரம்|நாலாயிரத்து|naalayiram/gi, ' 4 thousand '],
  [/ஐயாயிரம்|ஐந்தாயிரம்|ஐயாயிரத்து|aiyayiram/gi, ' 5 thousand '],
  [/ஆறாயிரம்|ஆறாயிரத்து|aarayiram/gi, ' 6 thousand '],
  [/ஏழாயிரம்|ஏழாயிரத்து|ezhayiram/gi, ' 7 thousand '],
  [/எட்டாயிரம்|எட்டாயிரத்து|ettayiram/gi, ' 8 thousand '],
  [/ஒன்பதாயிரம்|ஒன்பதாயிரத்து|onbadayiram/gi, ' 9 thousand '],

  // Kannada fused hundreds
  [/ಇನ್ನೂರು|ಇನ್ನೂರ|innooru/gi, ' 2 hundred '],
  [/ಮುನ್ನೂರು|ಮುನ್ನೂರ|munnooru/gi, ' 3 hundred '],
  [/ನಾನ್ನೂರು|ನಾನ್ನೂರ|naannooru/gi, ' 4 hundred '],
  [/ಐನೂರು|ಐನೂರ|ainooru/gi, ' 5 hundred '],
  [/ಆರುನೂರು|ಆರ್ನೂರು|aarunooru/gi, ' 6 hundred '],
  [/ಏಳುನೂರು|ಏಳ್ನೂರು|elunooru/gi, ' 7 hundred '],
  [/ಎಂಟುನೂರು|ಎಂಟುನ್ನೂರು|entunooru/gi, ' 8 hundred '],
  [/ಒಂಬೈನೂರು|ಒಂಬತ್ತುನೂರು|ombainooru/gi, ' 9 hundred '],

  // Marathi & Gujarati & Bengali fused hundreds
  [/एकशे|शंभर/g, ' 1 hundred '],
  [/दोनशे/g, ' 2 hundred '],
  [/तीनशे/g, ' 3 hundred '],
  [/चारशे/g, ' 4 hundred '],
  [/पाचशे|पांचशे/g, ' 5 hundred '],
  [/सहाशे/g, ' 6 hundred '],
  [/सातशे/g, ' 7 hundred '],
  [/आठशे/g, ' 8 hundred '],
  [/नऊशे/g, ' 9 hundred '],
  [/બસો/g, ' 2 hundred '],
  [/ત્રણસો/g, ' 3 hundred '],
  [/ચારસો/g, ' 4 hundred '],
  [/પાંચસો/g, ' 5 hundred '],
  [/છસો/g, ' 6 hundred '],
  [/સાતસો/g, ' 7 hundred '],
  [/આઠસો/g, ' 8 hundred '],
  [/નવસો/g, ' 9 hundred '],
  [/একশো|একশ/g, ' 1 hundred '],
  [/দুইশো|দুশো|দুশ/g, ' 2 hundred '],
  [/তিনশো|তিনশ/g, ' 3 hundred '],
  [/চারশো|চারশ/g, ' 4 hundred '],
  [/পাঁচশো|পাঁচশ/g, ' 5 hundred '],
  [/ছয়শো|ছশো/g, ' 6 hundred '],
  [/সাতশো|সাতশ/g, ' 7 hundred '],
  [/আটশো|আটশ/g, ' 8 hundred '],
  [/নয়শো|নশো/g, ' 9 hundred '],

  // Split agglutinative stems in Telugu/Tamil/Kannada when glued without space (longest match first!)
  [/(నూట|వెయ్యి|వేలు|వేల|లక్షలు|లక్షల|కోట్లు|కోట్ల|వందలు|వందల)/g, ' $1 '],
  [/(ఇరవై|ముప్పై|నలభై|యాభై|అరవై|డెబ్బై|ఎనభై|తొంభై)(?=[ఒరమూనాఐఆఏఎత])/g, '$1 '],
  [/(ఇరవయ్య|ముప్పయ్య|నలభయ్య|యాభయ్య|అరవయ్య|డెబ్బయ్య|ఎనభయ్య|తొంభయ్య)(?=[ఒరమూనాఐఆఏఎత])/g, '$1 '],
  [/இருபத்தொன்று/g, ' 21 '], [/இருபத்திரண்டு/g, ' 22 '], [/இருபத்துமூன்று/g, ' 23 '], [/இருபத்துநான்கு/g, ' 24 '], [/இருபத்தைந்து/g, ' 25 '],
  [/இருபத்தாறு/g, ' 26 '], [/இருபத்தேழு/g, ' 27 '], [/இருபத்தெட்டு/g, ' 28 '], [/இருபத்தொன்பது/g, ' 29 '],
  [/முப்பத்தைந்து/g, ' 35 '], [/நாற்பத்தைந்து/g, ' 45 '], [/ஐம்பத்தைந்து/g, ' 55 '],
  [/ಇಪ್ಪತ್ತೈದು/g, ' 25 '], [/ಮೂವತ್ತೈದು/g, ' 35 '], [/ನಲವತ್ತೈದು/g, ' 45 '], [/ಐವತ್ತೈದು/g, ' 55 '],
  [/(இருபத்து|முப்பத்து|நாற்பத்து|ஐம்பத்து|அறுபத்து|எழுபத்து|எண்பத்து|தொண்ணூற்று)/g, ' $1 '],
  [/(ಇಪ್ಪತ್ತ|ಮೂವತ್ತ|ನಲವತ್ತ|ಐವತ್ತ|ಅರವತ್ತ|ಎಪ್ಪತ್ತ|ಎಂಬತ್ತ|ತೊಂಬತ್ತ)/g, ' $1 '],
  [/(ಸಾವಿರದ|ಸಾವಿರ|ಲಕ್ಷ|ಕೋಟಿ)/g, ' $1 '],
  [/(ஆயிரத்து|ஆயிரம்|லட்சம்|இலட்சம்|கோடி)/g, ' $1 '],
]

// Complete 0-99 atoms across all 8 languages + romanized variants
const ATOMS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,

  // Hindi (Devanagari 0-99 complete)
  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9,
  दस: 10, ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19,
  बीस: 20, इक्कीस: 21, बाईस: 22, तेईस: 23, चौबीस: 24, पच्चीस: 25, छब्बीस: 26, सत्ताईस: 27, अट्ठाईस: 28, उनतीस: 29,
  तीस: 30, इकतीस: 31, बत्तीस: 32, तैंतीस: 33, चौंतीस: 34, पैंतीस: 35, छत्तीस: 36, सैंतीस: 37, अड़तीस: 38, उनतालीस: 39,
  चालीस: 40, इकतालीस: 41, बयालीस: 42, तैंतालीस: 43, चौवालीस: 44, पैंतालीस: 45, छियालीस: 46, सैंतालीस: 47, अड़तालीस: 48, उनचास: 49,
  पचास: 50, इक्यावन: 51, बावन: 52, तिरपन: 53, चौवन: 54, पचपन: 55, छप्पन: 56, सत्तावन: 57, अट्ठावन: 58, उनसठ: 59,
  साठ: 60, इकसठ: 61, बासठ: 62, तिरसठ: 63, चौंसठ: 64, पैंसठ: 65, छियासठ: 66, सड़सठ: 67, अड़सठ: 68, उनहत्तर: 69,
  सत्तर: 70, इकहत्तर: 71, बहत्तर: 72, तिहत्तर: 73, चौहत्तर: 74, पचहत्तर: 75, छिहत्तर: 76, सतहत्तर: 77, अठहत्तर: 78, उनासी: 79,
  अस्सी: 80, इक्यासी: 81, बयासी: 82, तिरासी: 83, चौरासी: 84, पचासी: 85, छियासी: 86, सत्तासी: 87, अठासी: 88, नवासी: 89,
  नब्बे: 90, इक्यानवे: 91, बानवे: 92, तिरानवे: 93, चौरानवे: 94, पचानवे: 95, छियानवे: 96, सत्तानवे: 97, अट्ठानवे: 98, निन्यानवे: 99,

  // Hinglish
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, cheh: 6, chhe: 6, saat: 7, aath: 8, nau: 9,
  das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19,
  bees: 20, ikkis: 21, bais: 22, teis: 23, chaubis: 24, pachis: 25, pachchis: 25, chabbis: 26, sattais: 27, athais: 28, untis: 29,
  tees: 30, iktis: 31, battis: 32, taintis: 33, chauntis: 34, paintis: 35, chattis: 36, saintis: 37, adtis: 38, untalis: 39,
  chalis: 40, iktalis: 41, bayalis: 42, taintalis: 43, chauwalis: 44, paintalis: 45, chiyalis: 46, saintalis: 47, adtalis: 48, unchas: 49,
  pachas: 50, ikyawan: 51, bawan: 52, tirpan: 53, chauwan: 54, pachpan: 55, chappan: 56, sattawan: 57, athawan: 58, unsath: 59,
  saath: 60, iksath: 61, basath: 62, tirsath: 63, chaunsath: 64, painsath: 65, chiyasath: 66, sadsath: 67, adsath: 68, unhattar: 69,
  sattar: 70, ikhattar: 71, bahattar: 72, tihattar: 73, chauhattar: 74, pachhattar: 75, chihhattar: 76, sathattar: 77, athhattar: 78, unasi: 79,
  assi: 80, ikyasi: 81, bayasi: 82, tirasi: 83, chaurasi: 84, pachasi: 85, chiyasi: 86, sattasi: 87, athasi: 88, nawasi: 89,
  nabbe: 90, ikyanwe: 91, banwe: 92, tiranwe: 93, chauranwe: 94, pachanwe: 95, chiyanwe: 96, sattanwe: 97, athanwe: 98, ninyanwe: 99,

  // Marathi (Devanagari unique additions)
  दोन: 2, सहा: 6, दहा: 10, अकरा: 11, बारा: 12, तेरा: 13, चौदा: 14, पंधरा: 15, सोळा: 16, सतरा: 17, अठरा: 18, एकोणीस: 19,
  वीस: 20, एकवीस: 21, बावीस: 22, तेवीस: 23, चोवीस: 24, पंचवीस: 25, सव्वीस: 26, सत्तावीस: 27, अठ्ठावीस: 28, एकोणतीस: 29,
  एकतीस: 31, तेहतीस: 33, सदतीस: 37, एकोणचाळीस: 39, चाळीस: 40, एकेचाळीस: 41, बेचाळीस: 42, त्रेचाळीस: 43, चव्वेचाळीस: 44, पंचेचाळीस: 45, शेहेचाळीस: 46, सत्तेचाळीस: 47, अठ्ठेचाळीस: 48, एकोणपन्नास: 49,
  पन्नास: 50, एकावन्न: 51, बावन्न: 52, त्रेपन्न: 53, चोपन्न: 54, पंचावन्न: 55, सत्तेपन्नास: 57, अठ्ठावन्न: 58, एकोणसाठ: 59,
  एकसष्ट: 61, बासष्ट: 62, त्रेसष्ट: 63, चौसष्ट: 64, पासष्ट: 65, सहासष्ट: 66, सदुसष्ट: 67, अडुसष्ट: 68, एकोणसत्तर: 69,
  एकाहत्तर: 71, बाहत्तर: 72, त्र्याहत्तर: 73, चौऱ्याहत्तर: 74, पंच्याहत्तर: 75, शहात्तर: 76, सत्त्याहत्तर: 77, अठ्ठ्याहत्तर: 78, एकोणऐंशी: 79,
  ऐंशी: 80, ब्याऐंशी: 82, त्र्याऐंशी: 83, चौऱ्याऐंशी: 84, पंच्याऐंशी: 85, शहाऐंशी: 86, सत्त्याऐंशी: 87, अठ्ठ्याऐंशी: 88, एकोणनव्वद: 89,
  नव्वद: 90, एक्याण्णव: 91, ब्याण्णव: 92, त्र्याण्णव: 93, चौऱ्याण्णव: 94, पंच्याण्णव: 95, शहाण्णव: 96, सत्त्याण्णव: 97, अठ्ठ्याण्णव: 98, नव्व्याण्णव: 99,

  // Bengali (0-99 complete + Banglish core)
  শূন্য: 0, এক: 1, দুই: 2, দু: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, ছয়: 6, ছ: 6, সাত: 7, আট: 8, নয়: 9, নয়: 9,
  দশ: 10, এগারো: 11, বারো: 12, তেরো: 13, চোদ্দ: 14, পনেরো: 15, ষোলো: 16, সতেরো: 17, আঠারো: 18, উনিশ: 19,
  বিশ: 20, কুড়ি: 20, একুশ: 21, বাইশ: 22, তেইশ: 23, চব্বিশ: 24, পঁচিশ: 25, ছাব্বিশ: 26, সাতাশ: 27, আটাশ: 28, ঊনত্রিশ: 29,
  ত্রিশ: 30, একত্রিশ: 31, বত্রিশ: 32, তেত্রিশ: 33, চৌত্রিশ: 34, পঁয়ত্রিশ: 35, ছত্রিশ: 36, সাঁইত্রিশ: 37, আটত্রিশ: 38, ঊনচল্লিশ: 39,
  চল্লিশ: 40, একচল্লিশ: 41, বিয়াল্লিশ: 42, তেতাল্লিশ: 43, চুয়াল্লিশ: 44, পঁয়তাল্লিশ: 45, ছেচল্লিশ: 46, সাতচল্লিশ: 47, আটচল্লিশ: 48, ঊনপঞ্চাশ: 49,
  পঞ্চাশ: 50, একান্ন: 51, বাহান্ন: 52, তিপ্পান্ন: 53, চুয়ান্ন: 54, পঞ্চান্ন: 55, ছাপ্পান্ন: 56, সাতান্ন: 57, আটান্ন: 58, ঊনষাট: 59,
  ষাট: 60, একষট্টি: 61, বাষট্টি: 62, তেষট্টি: 63, চৌষট্টি: 64, পঁয়ষট্টি: 65, ছেষট্টি: 66, সাতষট্টি: 67, আটষট্টি: 68, ঊনসত্তর: 69,
  সত্তর: 70, একাত্তর: 71, বাহাত্তর: 72, তিয়াত্তর: 73, চুয়াত্তর: 74, পঁচাত্তর: 75, ছিয়াত্তর: 76, সাতাত্তর: 77, আটাত্তর: 78, ঊনআশি: 79,
  আশি: 80, একাশি: 81, বিরাশি: 82, তিরাশি: 83, চুরাশি: 84, পঁচাশি: 85, ছিয়াশি: 86, সাতাশি: 87, আটাশি: 88, ঊননব্বই: 89,
  নব্বই: 90, একানব্বই: 91, বিরানব্বই: 92, তিরানব্বই: 93, চুরানব্বই: 94, পঁচানব্বই: 95, ছিয়ানব্বই: 96, সাতানব্বই: 97, আটানব্বই: 98, নিরানব্বই: 99,
  dui: 2, tin: 3, choy: 6, dosh: 10, ponchash: 50,

  // Tamil (atoms + agglutinative tens prefixes)
  பூஜ்ஜியம்: 0, ஒன்று: 1, ஒரு: 1, ஒன்னு: 1, இரண்டு: 2, இரு: 2, ரெண்டு: 2, மூன்று: 3, மூணு: 3, நான்கு: 4, நாலு: 4,
  ஐந்து: 5, அஞ்சு: 5, ஆறு: 6, ஏழு: 7, எட்டு: 8, ஒன்பது: 9,
  பத்து: 10, பதினொன்று: 11, பன்னிரண்டு: 12, பதிமூன்று: 13, பதினான்கு: 14, பதினைந்து: 15, பதினாறு: 16, பதினேழு: 17, பதினெட்டு: 18, பத்தொன்பது: 19,
  இருபது: 20, இருபத்து: 20, முப்பது: 30, முப்பத்து: 30, நாற்பது: 40, நாற்பத்து: 40, ஐம்பது: 50, ஐம்பத்து: 50,
  அறுபது: 60, அறுபத்து: 60, எழுபது: 70, எழுபத்து: 70, எண்பது: 80, எண்பத்து: 80, தொண்ணூறு: 90, தொண்ணூற்று: 90,
  onnu: 1, rendu_ta: 2, moonu: 3, naalu: 4, anju: 5, aaru_ta: 6, ezhu: 7, ettu: 8, onbadhu: 9, pathu: 10, irupadhu: 20, aimbadhu: 50,

  // Telugu (complete + colloquial + inflected + Tenglish)
  సున్నా: 0, ఒక: 1, ఒకటి: 1, ఒక్క: 1, ఒకటో: 1, రెండు: 2, రెండూ: 2, రెండో: 2, మూడు: 3, మూడూ: 3, మూడో: 3,
  నాలుగు: 4, నాలుగూ: 4, నాల్గు: 4, ఐదు: 5, ఐదూ: 5, అయిదు: 5, ఆరు: 6, ఆరూ: 6, ఏడు: 7, ఏడూ: 7, ఎనిమిది: 8, తొమ్మిది: 9,
  పది: 10, పదకొండు: 11, పన్నెండు: 12, పదమూడు: 13, పద్నాలుగు: 14, పదిహేను: 15, పదహారు: 16, పదిహేడు: 17, పద్దెనిమిది: 18, పంతొమ్మిది: 19,
  ఇరవై: 20, ఇరువై: 20, ఇరవయి: 20, ముప్పై: 30, ముప్పయి: 30, నలభై: 40, నలభయి: 40,
  యాభై: 50, యాభయి: 50, యభై: 50, అరవై: 60, అరవయి: 60, డెబ్బై: 70, డెబ్బయి: 70, ఎనభై: 80, ఎనభయి: 80, తొంభై: 90, తొంభయి: 90,
  oka: 1, okati: 1, okka: 1, rendu: 2, moodu: 3, naalugu: 4, nalugu: 4, aidu: 5, ayidu: 5, aaru: 6, edu: 7, enimidi: 8, tommidi: 9,
  padi: 10, padakondu: 11, pannendu: 12, padamoodu: 13, padnalugu: 14, padihenu: 15, padaharu: 16, padihedu: 17, paddenimidi: 18, pantommidi: 19,
  iravai: 20, iruvai: 20, muppai: 30, nalabhai: 40, yabhai: 50, aravai: 60, debbai: 70, enabhai: 80, tombhai: 90,

  // Kannada (complete + Kanglish)
  ಸೊನ್ನೆ: 0, ಒಂದು: 1, ಎರಡು: 2, ಮೂರು: 3, ನಾಲ್ಕು: 4, ಐದು: 5, ಆರು: 6, ಏಳು: 7, ಎಂಟು: 8, ಒಂಬತ್ತು: 9,
  ಹತ್ತು: 10, ಹನ್ನೊಂದು: 11, ಹನ್ನೆರಡು: 12, ಹದಿಮೂರು: 13, ಹದಿನಾಲ್ಕು: 14, ಹದಿನೈದು: 15, ಹದಿನಾರು: 16, ಹದಿನೇಳು: 17, ಹದಿನೆಂಟು: 18, ಹತ್ತೊಂಬತ್ತು: 19,
  ಇಪ್ಪತ್ತು: 20, ಇಪ್ಪತ್ತ: 20, ಮೂವತ್ತು: 30, ಮೂವತ್ತ: 30, ನಲವತ್ತು: 40, ನಲವತ್ತ: 40, ಐವತ್ತು: 50, ಐವತ್ತ: 50,
  ಅರವತ್ತು: 60, ಅರವತ್ತ: 60, ಎಪ್ಪತ್ತು: 70, ಎಪ್ಪತ್ತ: 70, ಎಂಬತ್ತು: 80, ಎಂಬತ್ತ: 80, ತೊಂಬತ್ತು: 90, ತೊಂಬತ್ತ: 90,
  ondu: 1, eradu: 2, mooru: 3, nalku: 4, aidu_kn: 5, aaru_kn: 6, elu: 7, entu: 8, ombattu: 9, hattu: 10, ippattu: 20, aivattu: 50,

  // Gujarati (complete)
  શૂન્ય: 0, એક: 1, બે: 2, ત્રણ: 3, ચાર: 4, પાંચ: 5, છ: 6, સાત: 7, આઠ: 8, નવ: 9,
  દસ: 10, અગિયાર: 11, બાર: 12, તેર: 13, ચૌદ: 14, પંદર: 15, સોળ: 16, સત્તર: 17, અઢાર: 18, ઓગણીસ: 19,
  વીસ: 20, એકવીસ: 21, બાવીસ: 22, ત્રેવીસ: 23, ચોવીસ: 24, પચીસ: 25, છવીસ: 26, સત્તાવીસ: 27, અઠ્ઠાવીસ: 28, ઓગણત્રીસ: 29,
  ત્રીસ: 30, એકત્રીસ: 31, બત્રીસ: 32, તેત્રીસ: 33, ચોત્રીસ: 34, પાંત્રીસ: 35, છત્રીસ: 36, સાડત્રીસ: 37, આડત્રીસ: 38, ઓગણચાલીસ: 39,
  ચાલીસ: 40, એકતાલીસ: 41, બેતાલીસ: 42, તેતાલીસ: 43, ચુમ્માલીસ: 44, પિસ્તાલીસ: 45, છેતાલીસ: 46, સુડતાલીસ: 47, અડતાલીસ: 48, ઓગણપચાસ: 49,
  પચાસ: 50, એકાવન: 51, બાવન: 52, ત્રેપન: 53, ચોપન: 54, પંચાવન: 55, છપ્પન: 56, સત્તાવન: 57, અઠ્ઠાવન: 58, ઓગણસાઠ: 59,
  સાઠ: 60, એકસઠ: 61, બાસઠ: 62, ત્રેસઠ: 63, ચોસઠ: 64, પાંસઠ: 65, છાસઠ: 66, સડસઠ: 67, અડસઠ: 68, અગણોસિત્તેર: 69,
  સિત્તેર: 70, એકોતેર: 71, બોતેર: 72, તોતેર: 73, ચુમોતેર: 74, પંચોતેર: 75, છોતેર: 76, સિત્યોતેર: 77, ઇઠ્યોતેર: 78, ઓગણ્યાએંસી: 79,
  એંસી: 80, એક્યાસી: 81, બ્યાસી: 82, ત્યાસી: 83, ચોર્યાસી: 84, પંચાસી: 85, છ્યાસી: 86, સત્યાસી: 87, અઠ્યાસી: 88, નેવ્યાસી: 89,
  નેવું: 90, એકાણું: 91, બાણું: 92, ત્રાણું: 93, ચોરાણું: 94, પંચાણું: 95, છન્નું: 96, સત્તાણું: 97, અઠ્ઠાણું: 98, નવ્વાણું: 99,
}

const HUNDRED_WORDS = new Set([
  'hundred', 'hundreds',
  'सौ', 'sau', 'शे', 'शत', 'শো', 'শত',
  'நூறு', 'நூற்று', 'nooru', 'nootru',
  'వంద', 'వందలు', 'వందల', 'నూరు', 'నూట', 'నూటా', 'vanda', 'vandalu', 'vandala', 'nooru_te', 'noota',
  'ನೂರು', 'ನೂರಾ', 'nooru_kn',
  'સો', 'so',
])

const SCALES: Record<string, number> = {
  // 10^3
  thousand: 1e3, thousands: 1e3,
  हजार: 1e3, हज़ार: 1e3, hazaar: 1e3, hazar: 1e3, hajar: 1e3,
  হাজার: 1e3,
  ஆயிரம்: 1e3, ஆயிரத்து: 1e3, aayiram: 1e3, ayiram: 1e3,
  వెయ్యి: 1e3, వేయి: 1e3, వేలు: 1e3, వేల: 1e3, veyyi: 1e3, veyi: 1e3, velu: 1e3, vela: 1e3,
  ಸಾವಿರ: 1e3, ಸಾವಿರದ: 1e3, saavira: 1e3, savira: 1e3,
  હજાર: 1e3,

  // 10^5
  lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5,
  लाख: 1e5, लाखों: 1e5,
  লক্ষ: 1e5, লাখ: 1e5, lokkho: 1e5,
  லட்சம்: 1e5, இலட்சம்: 1e5, லட்சத்து: 1e5, latcham: 1e5,
  లక్ష: 1e5, లక్షలు: 1e5, లక్షల: 1e5, laksha: 1e5, lakshalu: 1e5, lakshala: 1e5,
  ಲಕ್ಷ: 1e5, ಲಕ್ಷದ: 1e5,
  લાખ: 1e5,

  // 10^6
  million: 1e6, millions: 1e6, मिलियन: 1e6, మిలియన్: 1e6, మిలియన్లు: 1e6,

  // 10^7
  crore: 1e7, crores: 1e7,
  करोड़: 1e7, करोड़ों: 1e7, karod: 1e7,
  कोटी: 1e7, koti: 1e7,
  কোটি: 1e7,
  கோடி: 1e7, kodi: 1e7,
  కోటి: 1e7, కోట్లు: 1e7, కోట్ల: 1e7, kotlu: 1e7, kotla: 1e7,
  ಕೋಟಿ: 1e7,
  કરોડ: 1e7,

  // 10^9 (Arab / Billion)
  billion: 1e9, billions: 1e9, अरब: 1e9, arab: 1e9, अब्जा: 1e9, अब्ज: 1e9, బిలియన్: 1e9, అరబ్: 1e9, பில்லியன்: 1e9,

  // 10^11 (Kharab)
  kharab: 1e11, खरब: 1e11, ఖరబ్: 1e11,

  // 10^12 (Trillion)
  trillion: 1e12, trillions: 1e12, ट्रिलियन: 1e12, ట్రిలియన్: 1e12,

  // 10^13 (Neel), 10^15 (Padma / Quadrillion), 10^17 (Shankh), 10^18 (Quintillion)
  neel: 1e13, नील: 1e13,
  quadrillion: 1e15, padma: 1e15, पद्म: 1e15,
  shankh: 1e17, शंख: 1e17,
  quintillion: 1e18,
  sextillion: 1e21,
  septillion: 1e24,
  octillion: 1e27,
  nonillion: 1e30,
  decillion: 1e33,
}

const TENS_VALUES = new Set([20, 30, 40, 50, 60, 70, 80, 90])

function isNumberWordToken(tk: string): boolean {
  return tk in ATOMS || HUNDRED_WORDS.has(tk) || tk in SCALES
}

function isNumericLiteral(tk: string): boolean {
  return /^\d+(?:\.\d+)?$/.test(tk)
}

function parseTokenRun(seq: string[]): number[] {
  // Parse a contiguous sequence of number tokens into one or more numbers
  // without merging unrelated adjacent standalone numbers (e.g. "two five" -> [2, 5])
  const results: number[] = []
  let total = 0
  let group = 0
  let lastScale = Infinity
  let lastGroupSource: 'none' | 'unit' | 'tens' | 'hundred' | 'literal' = 'none'

  const flush = () => {
    const val = total + group
    if (val > 0 || (results.length === 0 && total === 0 && group === 0)) {
      results.push(val)
    }
    total = 0
    group = 0
    lastScale = Infinity
    lastGroupSource = 'none'
  }

  for (const tk of seq) {
    if (isNumericLiteral(tk)) {
      const val = Number(tk)
      const isRoundHundred = val >= 100 && val < 1000 && val % 100 === 0
      const isRoundThousand = val >= 1000 && val % 1000 === 0
      if (isRoundThousand && (group === 0 || total === 0)) {
        const factor = group === 0 ? val : group * val
        total += factor
        group = 0
        lastScale = 1000
        lastGroupSource = 'none'
      } else if (group === 0 && (total === 0 || val < lastScale)) {
        group = val
        lastGroupSource = isRoundHundred ? 'hundred' : 'literal'
      } else {
        flush()
        if (isRoundThousand) {
          total += val
          lastScale = 1000
        } else {
          group = val
          lastGroupSource = isRoundHundred ? 'hundred' : 'literal'
        }
      }
      continue
    }

    if (tk in ATOMS) {
      const val = ATOMS[tk]
      if (val === 0 && total === 0 && group === 0 && lastGroupSource === 'none') {
        results.push(0)
        continue
      }
      if (group === 0) {
        group = val
        lastGroupSource = TENS_VALUES.has(val) ? 'tens' : 'unit'
      } else if (lastGroupSource === 'tens' && val >= 1 && val <= 9) {
        group += val
        lastGroupSource = 'unit'
      } else if (lastGroupSource === 'hundred' && val >= 1 && val <= 99) {
        group += val
        lastGroupSource = TENS_VALUES.has(val) ? 'tens' : 'unit'
      } else {
        // Two unrelated unit/tens numbers (e.g. "two five") -> keep separate
        flush()
        group = val
        lastGroupSource = TENS_VALUES.has(val) ? 'tens' : 'unit'
      }
      continue
    }

    if (HUNDRED_WORDS.has(tk)) {
      if (group === 0) {
        group = 100
        lastGroupSource = 'hundred'
      } else if (group < 100) {
        group = group * 100
        lastGroupSource = 'hundred'
      } else {
        flush()
        group = 100
        lastGroupSource = 'hundred'
      }
      continue
    }

    if (tk in SCALES) {
      const scale = SCALES[tk]
      if (scale > lastScale && total > 0 && group === 0) {
        // Ascending scale after flushed scale (e.g., "five lakh two crore" -> combine or flush; usually Indian phrasing is descending)
        total = total * scale
      } else {
        const factor = group === 0 ? 1 : group
        total += factor * scale
      }
      group = 0
      lastScale = scale
      lastGroupSource = 'none'
    }
  }

  if (total > 0 || group > 0 || lastGroupSource !== 'none') {
    results.push(total + group)
  }
  return results
}

function formatParsedNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value)
  if (Math.abs(value) < 1e21) {
    return value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 6 })
  }
  return String(value)
}

/**
 * Normalizes every number in any of the 8 supported languages (1 to Infinity, including decimals,
 * native digits, native number words, and romanized forms) into standard ASCII numeric tokens.
 */
export function normalizeSpokenNumbers(raw: string): string {
  let text = convertIndicDigits(raw)
  // Remove grouping commas inside numbers (1,25,000 or 2,500)
  text = text.replace(/(?<=\d),(?=\d)/g, '')

  for (const [pattern, replacement] of FUSED_REPLACEMENTS) {
    text = text.replace(pattern, replacement)
  }

  // Handle "infinity" / "अनंत" / "అనంతం" explicitly if spoken
  text = text.replace(/\b(infinity|अनंत|అనంతం)\b/gi, ' Infinity ')

  // Strip English/Indic joiners inside numbers ("two hundred and fifty", "రెండు వేల మరియు ఐదు")
  const tokens = text.split(/\s+/).filter(Boolean)
  const out: string[] = []
  let i = 0

  while (i < tokens.length) {
    const rawTk = tokens[i]
    const clean = rawTk.replace(/^[₹.,!?।]+|[.,!?।]+$/g, '').toLowerCase()
    const isNum = isNumberWordToken(clean) || isNumericLiteral(clean)

    if (!isNum) {
      out.push(rawTk)
      i += 1
      continue
    }

    // Preserve leading ₹ symbol if attached to first token
    const leadingCurrency = rawTk.match(/^₹/)?.[0] ?? ''

    // Collect contiguous number tokens (allowing "and" bridge inside English compound numbers like "two hundred and fifty")
    let j = i
    const seq: string[] = []
    let hasWordNumber = isNumberWordToken(clean)

    while (j < tokens.length) {
      const tkClean = tokens[j].replace(/^[₹.,!?।]+|[.,!?।]+$/g, '').toLowerCase()
      const nextClean =
        j + 1 < tokens.length ? tokens[j + 1].replace(/^[₹.,!?।]+|[.,!?।]+$/g, '').toLowerCase() : ''
      const nextIsNum = nextClean !== '' && (isNumberWordToken(nextClean) || isNumericLiteral(nextClean))
      if (isNumberWordToken(tkClean) || isNumericLiteral(tkClean)) {
        if (isNumberWordToken(tkClean)) hasWordNumber = true
        seq.push(tkClean)
        j += 1
      } else if (
        tkClean === 'and' &&
        seq.length > 0 &&
        nextIsNum &&
        (SCALES[seq[seq.length - 1]] !== undefined || HUNDRED_WORDS.has(seq[seq.length - 1]))
      ) {
        j += 1
      } else {
        break
      }
    }

    if (!hasWordNumber) {
      out.push(rawTk)
      i += 1
      continue
    }

    // Preserve trailing punctuation from the last token if any
    const lastRaw = tokens[j - 1]
    const trailingPunct = lastRaw.match(/[.,!?।]+$/)?.[0] ?? ''
    const parsedNums = parseTokenRun(seq)
    if (parsedNums.length > 0) {
      for (let k = 0; k < parsedNums.length; k += 1) {
        const prefix = k === 0 ? leadingCurrency : ''
        const suffix = k === parsedNums.length - 1 ? trailingPunct : ''
        out.push(`${prefix}${formatParsedNumber(parsedNums[k])}${suffix}`)
      }
    }
    i = j
  }

  return out.join(' ').replace(/\s+/g, ' ').trim()
}
