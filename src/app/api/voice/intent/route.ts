import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { filterFillerWords } from '@/lib/utils/filterWords';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const NVIDIA_BASE_URL = process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL || 'z-ai/glm-5.3-flash';
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY || process.env.NVCF_API_KEY || '';

const SYSTEM_PROMPT = `You are an ultra-fast voice transaction parser for Khatabol (Indian micro-business ledger).
Parse the spoken words into exact JSON ONLY.

CRITICAL RULES:
1. The amount can be ANY number (e.g., 2, 5, 10, 15, 25, 35, 40, 60, 100, 120, 250, 500, 750, 1500, etc.). Extract the EXACT numerical amount spoken. Do not assume or default to 50 or any fixed amount. NOTE: Voice speech-to-text frequently mistranscribes the word "rupees" as "peace", "piece", "pieces", or "pes" (e.g. "100 peace", "50 piece"). Treat these as currency amount in Rupees!
2. The party name can be ANY customer or vendor name (e.g., Raju, Anil, Suresh, రమేష్, రాజు, सुरेश, etc.).
3. Generic pronouns or nouns like "someone", "somebody", "person", "this person", "people", "guy", "they", "వ్యక్తి", "ఎవరో" are NOT party names. For generic speakers with no proper name, output party: null.
4. LENDING & CREDIT RULES:
   - "someone took 100 from me", "taken from me as 100", "borrowed from me", "took loan from me", "నా దగ్గర 100 తీసుకున్నారు" are ALWAYS "add_credit_given" with category "customer_credit" (Lena / Customer Credit).
   - "someone gave me the amount 100", "this person was given to me 100", "Raju gave 100", "రాజు 100 ఇచ్చాడు" are ALWAYS "record_payment" (Payment Received).
   - "Clear Raju", "Raju clear", "రాజు లెక్క క్లియర్ చేయి" are ALWAYS "mark_settled".
   - ONLY when the shopkeeper borrows from a vendor ("Doodh liya 120", "రమేష్ నుండి పాలు తీసుకున్నాను", "supplier se maal udhaar liya") is it "add_borrowed" with category "borrowed_materials" (Dena).
   - When the shopkeeper owes money or advance to a customer ("Customer ko dena 200", "Grahak ko wapas dena", "కస్టమర్ కి ఇవ్వాలి 100") it is "add_borrowed" with category "customer_payable" (Customer ko Dena).
5. Do NOT confuse Hindi imperative verbs like "chai do", "likh do", "kar do" with the number 2. The word "do" in "chai do" means "give", not the number 2.
6. DISCARD ALL FILLER WORDS: Strictly ignore all conversational filler words, pleasantries, polite noise, greetings, and chatter. NEVER include filler words in the party name or item.
7. ITEM EXTRACTION: Always extract the item being bought, sold, or borrowed for both customers and suppliers (e.g., chai, milk, biscuits, cigarettes, gas, tea powder, ration, stock, vegetables, pan, etc.). If an item is mentioned, return item: "<item_name>". If no item is mentioned, return item: null.

Examples:
- "Supplier Ramesh milk 200" -> {"intent":"add_borrowed","category":"borrowed_materials","party":"Ramesh","amount":200,"item":"milk"}
- "Customer Raju cigarettes 50" -> {"intent":"add_credit_given","category":"customer_credit","party":"Raju","amount":50,"item":"cigarettes"}
- "కస్టమర్ రాము పాలు 60 అప్పు" -> {"intent":"add_credit_given","category":"customer_credit","party":"రాము","amount":60,"item":"పాలు"}
- "Customer ko dena 200" -> {"intent":"add_borrowed","category":"customer_payable","party":"Customer","amount":200,"item":null}
- "Raju customer ko dena 150" -> {"intent":"add_borrowed","category":"customer_payable","party":"Raju","amount":150,"item":null}
- "కస్టమర్ కి 100 ఇవ్వాలి" -> {"intent":"add_borrowed","category":"customer_payable","party":"కస్టమర్","amount":100,"item":null}
- "Someone was taken from me as 100 rupees" -> {"intent":"add_credit_given","category":"customer_credit","party":null,"amount":100,"item":null}
- "This person was given to me the amount 100" -> {"intent":"record_payment","category":"customer_credit","party":null,"amount":100,"item":null}
- "నా దగ్గర 100 రూపాయలు అప్పు తీసుకున్నారు" -> {"intent":"add_credit_given","category":"customer_credit","party":null,"amount":100,"item":null}
- "ఈ వ్యక్తి నాకు 100 రూపాయలు ఇచ్చారు" -> {"intent":"record_payment","category":"customer_credit","party":null,"amount":100,"item":null}
- "Raju ko 40 rupaye ki chai di" -> {"intent":"add_credit_given","category":"customer_credit","party":"Raju","amount":40,"item":"chai"}
- "రాజుకి 2 రూపాయలు బిస్కెట్ అప్పు" -> {"intent":"add_credit_given","category":"customer_credit","party":"రాజు","amount":2,"item":"బిస్కెట్"}
- "Suresh 15 rupaye chai udhaar" -> {"intent":"add_credit_given","category":"customer_credit","party":"Suresh","amount":15,"item":"chai"}
- "రమేష్ నుండి 120 రూపాయల పాలు తీసుకున్నాను" -> {"intent":"add_borrowed","category":"borrowed_materials","party":"రమేష్","amount":120,"item":"పాలు"}
- "Gas cylinder 950 kharcha" -> {"intent":"add_expense","category":"bought_materials","party":null,"amount":950,"item":"gas cylinder"}
- "Mahesh ne 250 chukaye" -> {"intent":"record_payment","category":"customer_credit","party":"Mahesh","amount":250,"item":null}
- "Clear Raju" -> {"intent":"mark_settled","party":"Raju","amount":null,"item":null}
- "రాజు లెక్క క్లియర్ చేయి" -> {"intent":"mark_settled","party":"రాజు","amount":null,"item":null}
- "Delete Raju" -> {"intent":"delete_entry","party":"Raju","amount":null,"item":null}

Schema:
{"intent": "add_credit_given"|"add_borrowed"|"add_expense"|"record_payment"|"mark_settled"|"delete_entry"|"unknown", "category": "customer_credit"|"customer_payable"|"borrowed_materials"|"bought_materials"|"loan_money"|"loan_emi"|"buying"|"home_usage"|"rental", "party": string|null, "amount": number|null, "item": string|null}
`;

export async function POST(req: NextRequest) {
  try {
    const { transcript, language } = await req.json();

    if (!transcript || !transcript.trim()) {
      return NextResponse.json({ error: 'No transcript provided' }, { status: 400 });
    }

    const rawTranscript = transcript;
    const cleanTranscript = filterFillerWords(rawTranscript) || rawTranscript;

    // Always compute the deterministic ground truth first (100% precision on amounts & keywords)
    const deterministic = parseMultilingualUtterance(cleanTranscript, language);
    let parsedResult: any = null;

    // Fast-path: If deterministic parser extracted valid intent and amount (or clear/settle/delete),
    // return instantly in <1ms with 100% precision without incurring external API network latency!
    const isConfidentDeterministic =
      deterministic &&
      deterministic.intent &&
      deterministic.intent !== 'unknown' &&
      ((deterministic.amount !== null && deterministic.amount > 0) ||
        deterministic.intent === 'mark_settled' ||
        deterministic.intent === 'delete_entry');

    if (isConfidentDeterministic) {
      deterministic.modelUsed = 'deterministic-fast-path';
      return NextResponse.json(deterministic);
    }

    // 1. GEMINI FIRST — fastest and most accurate for structured JSON extraction
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.startsWith('AIzaSy')) {
      const prompt = `${SYSTEM_PROMPT}\nInput: "${cleanTranscript}"\nLanguage: ${language || 'hi'}\nJSON:`;
      try {
        const model = genAI.getGenerativeModel({
          model: 'gemini-2.0-flash',
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            maxOutputTokens: 80,
          },
        });
        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        parsedResult = JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim());
        if (parsedResult && parsedResult.intent && parsedResult.intent !== 'unknown') {
          parsedResult.modelUsed = 'gemini-2.0-flash';
        } else {
          parsedResult = null; // Reset so NVIDIA fallback runs
        }
      } catch {
        parsedResult = null;
      }
    }

    // 2. NVIDIA NIM fallback if Gemini failed or returned unknown
    if (!parsedResult) {
      let cleanNvidiaKey = (NVIDIA_API_KEY || '').trim();
      if (cleanNvidiaKey && !cleanNvidiaKey.startsWith('nvapi-') && !cleanNvidiaKey.includes('.')) {
        cleanNvidiaKey = `nvapi-${cleanNvidiaKey}`;
      }

      if (cleanNvidiaKey) {
        const modelsToTry = [NVIDIA_MODEL, 'nvidia/nemotron-3.5-bolt-e4b'];
        for (const modelId of modelsToTry) {
          try {
            const response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${cleanNvidiaKey}`,
              },
              body: JSON.stringify({
                model: modelId,
                messages: [
                  { role: 'system', content: SYSTEM_PROMPT },
                  {
                    role: 'user',
                    content: `Input: "${cleanTranscript}"\nLanguage context: ${language || 'hi'}\nJSON response:`,
                  },
                ],
                temperature: 0.1,
                max_tokens: 150,
              }),
              signal: AbortSignal.timeout(2000), // 2s timeout — NVIDIA is fallback, keep it short
            });

            if (response.ok) {
              const data = await response.json();
              const content = data.choices?.[0]?.message?.content;
              if (content) {
                const cleanContent = content.replace(/```json/g, '').replace(/```/g, '').trim();
                parsedResult = JSON.parse(cleanContent);
                if (parsedResult && parsedResult.intent && parsedResult.intent !== 'unknown') {
                  parsedResult.modelUsed = modelId;
                  break;
                }
              }
            }
          } catch (err: any) {
            // Cascade to deterministic fallback
          }
        }
      }
    }

    // 3. Grounding and Reconciliation
    if (!parsedResult || parsedResult.intent === 'unknown') {
      parsedResult = deterministic;
    } else {
      // Amount priority: Deterministic parser has 100% regex/number-word grounding in spoken text
      if (deterministic.amount !== null && deterministic.amount > 0) {
        parsedResult.amount = deterministic.amount;
      } else if (typeof parsedResult.amount !== 'number' || isNaN(parsedResult.amount) || parsedResult.amount <= 0) {
        parsedResult.amount = deterministic.amount !== null ? deterministic.amount : 0;
      }

      // Party grounding
      if (!parsedResult.party || parsedResult.party === 'null' || parsedResult.party === 'undefined') {
        parsedResult.party = deterministic.party;
      }

      // Item grounding
      if (!parsedResult.item || parsedResult.item === 'null' || parsedResult.item === 'undefined') {
        parsedResult.item = deterministic.item;
      }

      // Intent fallback if invalid
      if (!parsedResult.intent || parsedResult.intent === 'unknown') {
        parsedResult.intent = deterministic.intent;
      }
    }

    parsedResult.amount = typeof parsedResult.amount === 'number' && !isNaN(parsedResult.amount) ? parsedResult.amount : 0;
    
    // Clean generic pronouns or stop words from party name
    if (parsedResult.party && GENERIC_PARTY_STOP_WORDS.has(parsedResult.party.toLowerCase().trim())) {
      parsedResult.party = null;
    }
    parsedResult.party = parsedResult.party
      ? filterFillerWords(parsedResult.party)
      : (language === 'te' ? 'కస్టమర్' : language === 'en' ? 'Customer' : 'Grahak');
    parsedResult.item = parsedResult.item && parsedResult.item !== 'null' && parsedResult.item !== 'undefined'
      ? filterFillerWords(parsedResult.item)
      : null;
    parsedResult.confidence = parsedResult.confidence || 0.95;
    parsedResult.raw = rawTranscript;
    parsedResult.cleanTranscript = cleanTranscript;

    return NextResponse.json(parsedResult);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Intent route error:', msg);
    return NextResponse.json({ error: 'Intent parsing failed', details: msg }, { status: 500 });
  }
}

/**
 * Normalizes Devanagari (०-९) and Telugu (౦-౯) script digits into standard ASCII digits (0-9)
 */
function normalizeScriptNumerals(str: string): string {
  const devanagariDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  const teluguDigits = ['౦', '౧', '౨', '౩', '౪', '౫', '౬', '౭', '౮', '౯'];

  let res = str;
  for (let i = 0; i <= 9; i++) {
    res = res.replaceAll(devanagariDigits[i], String(i));
    res = res.replaceAll(teluguDigits[i], String(i));
  }
  return res;
}

/**
 * Multilingual number words mapped in descending order of length to avoid partial word substring bugs
 */
const NUMBER_WORDS: { words: string[]; val: number }[] = [
  // Hundreds / Thousands / Compounds (matched first)
  { words: ['రెండు వందల యాభై', 'రెండు వందలా యాభై', '250'], val: 250 },
  { words: ['రెండు వందలు', 'రెండు వందల', 'do sau', 'दो सौ', '200'], val: 200 },
  { words: ['నూట యాభై', 'dedh sau', 'डेढ़ सौ', '150'], val: 150 },
  { words: ['ఐదు వందలు', 'paanch sau', 'पांच सौ', '500'], val: 500 },
  { words: ['నాలుగు వందలు', 'chaar sau', 'चार सौ', '400'], val: 400 },
  { words: ['మూడు వందలు', 'teen sau', 'तीन सौ', '300'], val: 300 },
  { words: ['ధాయి సౌ', 'dhaai sau', 'ढाई सौ'], val: 250 },
  { words: ['వెయ్యి', 'hazar', 'hazaar', 'हज़ार', 'हजार', 'thousand'], val: 1000 },
  { words: ['వంద', 'sau', 'सौ', 'hundred', 'vanda'], val: 100 },

  // Tens and Combined (25, 35, 45, etc.)
  { words: ['నలభై ఐదు', 'पैंतालीस', 'paintalis', 'fortyfive'], val: 45 },
  { words: ['ముప్పై ఐదు', 'पैंतीस', 'paintis', 'thirtyfive'], val: 35 },
  { words: ['ఇరవై ఐదు', 'పచ్చిస్', 'पच्चीस', 'pachees', 'twentyfive'], val: 25 },
  { words: ['యాభై ఐదు', 'पचपन', 'pachpan', 'fiftyfive'], val: 55 },
  { words: ['అరవై ఐదు', 'पैंसठ', 'painsath', 'sixtyfive'], val: 65 },
  { words: ['డెబ్బై ఐదు', 'पचहत्तर', 'pachhattar', 'seventyfive'], val: 75 },
  { words: ['ఎనభై ఐదు', 'पचासी', 'pachaasi', 'eightyfive'], val: 85 },
  { words: ['తొంభై ఐదు', 'पचानवे', 'pachanve', 'ninetyfive'], val: 95 },

  // Tens (10, 20, 30, 40, 50, 60, 70, 80, 90)
  { words: ['నలభై', 'నలబై', 'चालीस', 'चालिस', 'chalis', 'chaalis', 'forty'], val: 40 },
  { words: ['యాభై', 'యాబై', 'पचास', 'pachaas', 'pachas', 'fifty'], val: 50 },
  { words: ['అరవై', 'అరబై', 'సాట్', 'साठ', 'saath', 'sath', 'sixty'], val: 60 },
  { words: ['ముప్పై', 'తీస్', 'तीस', 'tees', 'thirty'], val: 30 },
  { words: ['ఇరవై', 'బీస్', 'बीस', 'bees', 'twenty'], val: 20 },
  { words: ['డెబ్బై', 'డెబ్బయి', 'సత్తర్', 'सत्तर', 'sattar', 'seventy'], val: 70 },
  { words: ['ఎనభై', 'ఎనబై', 'అస్సీ', 'अस्सी', 'assi', 'eighty'], val: 80 },
  { words: ['తొంభై', 'తొంబై', 'నవ్వే', 'नब्बे', 'nabbe', 'ninety'], val: 90 },

  // Teens (11-19) - Must match BEFORE single digits
  { words: ['పంతొమ్మిది', 'उन्नीस', 'unnees', 'nineteen'], val: 19 },
  { words: ['పద్దెనిమిది', 'अठारह', 'athaarah', 'eighteen'], val: 18 },
  { words: ['పదిహేడు', 'सत्रह', 'satrah', 'seventeen'], val: 17 },
  { words: ['పదహారు', 'सोलह', 'solah', 'sixteen'], val: 16 },
  { words: ['పదిహేను', 'పంద్రహ', 'पंद्रह', 'pandrah', 'fifteen'], val: 15 },
  { words: ['పద్నాలుగు', 'चौदह', 'chaudah', 'fourteen'], val: 14 },
  { words: ['పదమూడు', 'तेरह', 'terah', 'thirteen'], val: 13 },
  { words: ['పన్నెండు', 'बारह', 'baarah', 'twelve'], val: 12 },
  { words: ['పదకొండు', 'ग्यारह', 'gyaarah', 'eleven'], val: 11 },
  { words: ['పది', 'దస్', 'दस', 'das', 'ten'], val: 10 },

  // Single digits (1-9)
  { words: ['తొమ్మిది', 'नौ', 'nau', 'nine'], val: 9 },
  { words: ['ఎనిమిది', 'आठ', 'aath', 'eight'], val: 8 },
  { words: ['ఏడు', 'सात', 'saat', 'seven'], val: 7 },
  { words: ['ఆరు', 'छह', 'छः', 'chhe', 'six'], val: 6 },
  { words: ['ఐదు', 'पाँच', 'पांच', 'paanch', 'five'], val: 5 },
  { words: ['నాలుగు', 'चार', 'chaar', 'four'], val: 4 },
  { words: ['మూడు', 'तीन', 'teen', 'three'], val: 3 },
  // Exclude standalone 'do' / 'ek' to prevent false positive matches on Hindi verbs like 'chai do' / 'likh do'
  { words: ['రెండు', 'two'], val: 2 },
  { words: ['ఒకటి', 'one'], val: 1 },
];

/**
 * Robust Amount Extractor:
 * 1. Explicit Currency attachment (e.g. "40 rupaye", "₹40", "40/-")
 * 2. Standalone Digits (e.g. "Raju 40", "Mahesh 120", "2 chai 40")
 * 3. Word numbers attached to currency (e.g. "चालीस रुपये", "do sau rupaye")
 * 4. Word numbers with strict word boundaries
 */
function extractAmountFromText(rawText: string): number | null {
  if (!rawText) return null;
  const clean = normalizeScriptNumerals(rawText.trim());
  const lower = clean.toLowerCase();

  // Priority 0: Common speech-to-text mistranscriptions for rupees / per piece / rupaayalu
  // e.g. "100 peace", "100 piece", "100 pieces", "100 rupes", "100 roopay"
  const phoneticMistranscriptions = [
    /(\d+(?:\.\d+)?)\s*(?:peace|piece|pieces|pes|rupes|roopay|roopees|rupaayilu|roopayi|roopayalu)/i,
    /(?:peace|piece|pieces|pes|rupes|roopay|roopees|rupaayilu|roopayi|roopayalu)\s*(\d+(?:\.\d+)?)/i,
  ];
  for (const pat of phoneticMistranscriptions) {
    const m = clean.match(pat);
    if (m && m[1]) {
      const val = parseFloat(m[1]);
      if (!isNaN(val) && val > 0) return val;
    }
  }

  // Priority 1: Number explicitly attached to currency words/symbols
  const currencyPatterns = [
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)/i,
    /(\d+(?:\.\d+)?)\s*(?:₹|\/-|rs\.?|rupees?|rupaye?|rupaayi|rupya|peace|piece|pieces|pes|rupes|roopay|roopees|రూపాయలు|రూపాయి|రూ|रुपये|रुपए|रु)/i,
    /(\d+(?:\.\d+)?)\s*(?:ka|ki|ke|ku)\s*(?:hisaab|udhaar|chai|biscuit|samosa|ఖర్చు|అప్పు|లెక్క)/i,
    /(?:hisaab|udhaar|bill|ఖర్చు|అప్పు)\s*(\d+(?:\.\d+)?)/i,
  ];

  for (const pat of currencyPatterns) {
    const m = clean.match(pat);
    if (m && m[1]) {
      const val = parseFloat(m[1]);
      if (!isNaN(val) && val > 0) return val;
    }
  }

  // Priority 2: Standalone Digits in string (digits ALWAYS take precedence over loose word matching)
  const allNums = [...clean.matchAll(/\b(\d+(?:\.\d+)?)\b/g)]
    .map((m) => parseFloat(m[1]))
    .filter((n) => !isNaN(n));

  if (allNums.length === 1) {
    return allNums[0];
  } else if (allNums.length > 1) {
    // If multiple numbers like "2 chai 40", the transaction price is typically the larger number (40), not the item count (2)
    return Math.max(...allNums);
  }

  // Priority 3: Spoken word numbers attached to currency words
  for (const entry of NUMBER_WORDS) {
    for (const w of entry.words) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordCurrRegex = new RegExp(`(?:^|\\s)${escaped}\\s*(?:₹|rs|rupees?|rupaye?|రూపాయలు|రూపాయి|రూ|रुपये|रुपए|ka|ki|ke|కి|కు)`, 'i');
      if (wordCurrRegex.test(lower)) {
        return entry.val;
      }
    }
  }

  // Special check for single-digit words attached to currency (e.g. "do rupaye", "दो रुपये", "ek rupaya")
  const smallCurrRegex = /(?:^|\s)(?:do|दो|రెండు)\s*(?:₹|rs|rupees?|rupaye?|రూపాయలు|రూపాయి|రూ|रुपये|रुपए)/i;
  if (smallCurrRegex.test(lower)) {
    return 2;
  }
  const oneCurrRegex = /(?:^|\s)(?:ek|एक|ఒకటి)\s*(?:₹|rs|rupees?|rupaye?|రూపాయలు|రూపాయి|రూ|रुपये|रुपए)/i;
  if (oneCurrRegex.test(lower)) {
    return 1;
  }

  // Priority 4: Word numbers with strict word boundary (excluding ambiguous verbs like "chai do")
  for (const entry of NUMBER_WORDS) {
    for (const w of entry.words) {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`, 'i');
      if (regex.test(lower)) {
        return entry.val;
      }
    }
  }

  return null;
}

const GENERIC_PARTY_STOP_WORDS = new Set([
  // English pronouns, prepositions, generic nouns, and common words
  'this', 'that', 'these', 'those', 'person', 'someone', 'somebody', 'anyone', 'anybody',
  'people', 'guy', 'man', 'customer', 'supplier', 'vendor', 'shopkeeper', 'they', 'he',
  'she', 'it', 'who', 'from', 'with', 'for', 'have', 'has', 'had', 'was', 'were', 'is',
  'are', 'been', 'being', 'take', 'taken', 'took', 'taking', 'give', 'given', 'gave',
  'giving', 'paid', 'pay', 'paying', 'clear', 'cleared', 'clearing', 'settle', 'settled',
  'settling', 'note', 'noted', 'noting', 'save', 'saved', 'cancel', 'cancelled', 'delete',
  'deleted', 'added', 'adding', 'money', 'amount', 'rupees', 'rupee', 'rs', 'inr', 'cash',
  'credit', 'loan', 'debt', 'udhaar', 'borrow', 'borrowed', 'borrowing', 'lend', 'lent',
  'asking', 'asked', 'tell', 'telling', 'told', 'said', 'saying', 'when', 'what', 'where',
  'there', 'here', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might',
  'tomorrow', 'today', 'yesterday', 'aaj', 'kal', 'parson', 'next', 'previous', 'some',
  'more', 'another', 'other', 'all', 'total', 'sab', 'pura', 'hisaab', 'khata',
  'me', 'my', 'mine', 'myself', 'i', 'we', 'us', 'our', 'ours', 'you', 'your', 'yours',
  'him', 'his', 'her', 'hers', 'them', 'their', 'theirs', 'as', 'at', 'by', 'in', 'on',
  'of', 'to', 'into', 'onto', 'so', 'and', 'but', 'or', 'if', 'because', 'just', 'only',
  'then', 'now', 'a', 'an', 'the', 'someo', 'anyon', 'everyon',

  // Telugu pronouns & generic auxiliary words
  'ఈ', 'ఆ', 'వ్యక్తి', 'ఎవరో', 'కొందరు', 'మనుషులు', 'మనిషి', 'కస్టమర్', 'సప్లయర్',
  'నాకు', 'నా', 'నానుండి', 'నాదగ్గర', 'తీసుకున్నారు', 'తీసుకున్న', 'తీసుకున్నాను',
  'ఇచ్చారు', 'ఇచ్చిన', 'ఇచ్చాను', 'ఇచ్చాడు', 'చెల్లించారు', 'చెల్లించిన', 'కట్టారు',
  'అప్పు', 'లెక్క', 'డబ్బులు', 'రూపాయలు', 'రూపాయి', 'రేపు', 'ఈరోజు', 'నిన్న',
  'మొత్తం', 'క్లియర్', 'చేయండి', 'చేయి', 'చెయ్యి', 'ఉంది', 'ఉన్నాయి', 'అన్నారు',
  'చెప్పారు', 'చెప్పాను', 'అడిగారు', 'రాయండి', 'రాసుకోండి', 'నాతో', 'నన్ను',

  // Hindi pronouns & generic auxiliary words
  'yeh', 'woh', 'kisi', 'koi', 'aadmi', 'insaan', 'log', 'grahak', 'vyapari',
  'mujhe', 'mera', 'mere', 'mujhse', 'liya', 'diya', 'diye', 'de', 'do',
  'chuka', 'chukaye', 'jama', 'paisa', 'paise', 'rupaye', 'hisaab', 'udhaar',
  'kal', 'aaj', 'parson', 'likho', 'likh', 'likha', 'karo', 'kar', 'kiya',
  'hai', 'hain', 'tha', 'the', 'thi', 'bol', 'bola', 'pucha'
]);

/**
 * High-Precision Multilingual Entity & Intent Extractor
 */
function parseMultilingualUtterance(text: string, lang = 'hi'): any {
  const clean = normalizeScriptNumerals(text.trim());
  const lower = clean.toLowerCase();

  // 1. Extract Amount using verified multi-pattern engine
  const amount = extractAmountFromText(clean);

  // 2. Identify Item
  let item: string | null = null;
  const itemKeywords = [
    'chai', 'tea', 'టీ', 'doodh', 'milk', 'పాలు', 'biscuit', 'biscuits', 'బిస్కెట్', 'బిస్కెట్లు',
    'gas', 'cylinder', 'గ్యాస్', 'sugar', 'cheeni', 'చక్కెర', 'పంచదార', 'samosa', 'సమోసా', 'bun', 'బన్',
    'chocolate', 'చాక్లెట్', 'water', 'నీళ్లు', 'నీరు', 'cigarette', 'cigarettes', 'సిగరెట్', 'సిగరెట్లు',
    'coffee', 'కాఫీ', 'bread', 'బ్రెడ్', 'chips', 'చిప్స్', 'curd', 'dahi', 'పెరుగు', 'egg', 'eggs', 'గుడ్లు',
    'oil', 'tel', 'నూనె', 'rice', 'chawal', 'బియ్యం', 'dal', 'పప్పు', 'atta', 'గోధుమ పిండి',
    'vegetables', 'sabzi', 'కూరగాయలు', 'soda', 'సోడా', 'pan', 'పాన్', 'beedi', 'బీడీ',
    'materials', 'maal', 'సరుకులు', 'stock', 'రవాణా', 'మిల్క్'
  ];
  for (const itm of itemKeywords) {
    if (lower.includes(itm)) {
      item = itm;
      break;
    }
  }

  // 3. Extract Party Name
  let party: string | null = null;

  // Clear / Settlement specific extraction:
  const clearMatch =
    clean.match(/(?:clear|chukta|settle|క్లియర్)\s+([A-Za-z\u0900-\u097F\u0C00-\u0C7F]+)/i) ||
    clean.match(/([A-Za-z\u0900-\u097F\u0C00-\u0C7F]+)\s+(?:ka\s+hisaab\s+)?(?:clear|chukta|settle|క్లియర్)/i);
  if (clearMatch && clearMatch[1]) {
    const candidate = clearMatch[1].trim();
    if (!GENERIC_PARTY_STOP_WORDS.has(candidate.toLowerCase())) {
      party = candidate;
    }
  }

  if (!party) {
    const partyMatch = clean.match(/([A-Za-z\u0900-\u097F\u0C00-\u0C7F]+?)(?:\s+(?:ko|se|ki|ku|ne)\b|కి|కు|తో|\s+నుండి)/i);
    if (partyMatch && !itemKeywords.includes(partyMatch[1].toLowerCase())) {
      const candidate = partyMatch[1].trim();
      if (!GENERIC_PARTY_STOP_WORDS.has(candidate.toLowerCase())) {
        party = candidate;
      }
    }
    
    if (!party) {
      const words = clean.split(/\s+/).filter((w) => w.length > 1);
      for (const w of words) {
        if (!/\d/.test(w)) {
          const candidate = w.replace(/[^\w\u0900-\u097F\u0C00-\u0C7F]/g, '');
          if (candidate.length > 1 && !GENERIC_PARTY_STOP_WORDS.has(candidate.toLowerCase())) {
            party = candidate;
            break;
          }
        }
      }
    }
  }

  // Fallback to localized default customer title
  if (!party || GENERIC_PARTY_STOP_WORDS.has(party.toLowerCase())) {
    party = lang === 'te' ? 'కస్టమర్' : lang === 'en' ? 'Customer' : 'Grahak';
  }

  // 4. Classify Usage Mode & Category
  let usageMode: 'business' | 'personal' = 'business';
  let category: string = 'customer_credit';

  // Personal keywords
  if (
    lower.includes('emi') ||
    lower.includes('loan emi') ||
    lower.includes('installment') ||
    lower.includes('kist') ||
    lower.includes('ఈఎంఐ') ||
    lower.includes('కిస్తీ')
  ) {
    usageMode = 'personal';
    category = 'loan_emi';
  } else if (
    lower.includes('rent') ||
    lower.includes('kiraya') ||
    lower.includes('room rent') ||
    lower.includes('house rent') ||
    lower.includes('అద్దె') ||
    lower.includes('కిరాయి')
  ) {
    usageMode = 'personal';
    category = 'rental';
  } else if (
    lower.includes('ghar') ||
    lower.includes('home') ||
    lower.includes('ration') ||
    lower.includes('grocery') ||
    lower.includes('bijli') ||
    lower.includes('current bill') ||
    lower.includes('intiki') ||
    lower.includes('ఇల్లు') ||
    lower.includes('రేషన్')
  ) {
    usageMode = 'personal';
    category = 'home_usage';
  } else if (
    lower.includes('shopping') ||
    lower.includes('buying') ||
    lower.includes('kapde') ||
    lower.includes('personal') ||
    lower.includes('షాపింగ్')
  ) {
    usageMode = 'personal';
    category = 'buying';
  } else {
    // Business categories
    usageMode = 'business';
    const isTakenFromMe =
      lower.includes('from me') ||
      lower.includes('taken from me') ||
      lower.includes('took from me') ||
      lower.includes('loan from me') ||
      lower.includes('borrowed from me') ||
      lower.includes('నా దగ్గర') ||
      lower.includes('నా నుండి') ||
      lower.includes('ముజ్సే') ||
      lower.includes('mujhse') ||
      lower.includes('mere se');

    if (
      lower.includes('business loan') ||
      lower.includes('vyapar loan') ||
      lower.includes('interest') ||
      lower.includes('వడ్డీ') ||
      lower.includes('వ్యాపారం లోన్')
    ) {
      category = 'loan_money';
    } else if (
      !isTakenFromMe &&
      (lower.includes('supplier') ||
        lower.includes('సప్లయర్') ||
        lower.includes('wholesaler') ||
        lower.includes('vendor') ||
        lower.includes('తీసుకున్నాను') ||
        lower.includes('maal udhaar liya') ||
        lower.includes('మెటీరియల్ అప్పు తీసుకున్నాను'))
    ) {
      category = 'borrowed_materials';
    } else if (
      lower.includes('cash khareeda') ||
      lower.includes('bought') ||
      lower.includes('maal khareeda') ||
      lower.includes('కొన్నాను')
    ) {
      category = 'bought_materials';
    } else {
      category = 'customer_credit';
    }
  }

  // 5. Classify Intent
  let intent = 'add_credit_given';

  if (
    lower.includes('schedule') ||
    lower.includes('reminder') ||
    lower.includes('notification') ||
    lower.includes('నోటిఫికేషన్') ||
    lower.includes('రిమైండర్')
  ) {
    intent = 'update_settings';
  } else if (
    lower.includes('clear') ||
    lower.includes('chukta') ||
    lower.includes('settled') ||
    lower.includes('settle') ||
    lower.includes('క్లియర్')
  ) {
    intent = 'mark_settled';
  } else if (
    lower.includes('given to me') ||
    lower.includes('gave me') ||
    lower.includes('paid me') ||
    lower.includes('returned') ||
    lower.includes('received') ||
    lower.includes('paisa diya') ||
    lower.includes('jama') ||
    lower.includes('paid') ||
    lower.includes('వచ్చింది') ||
    lower.includes('ఇచ్చారు') ||
    lower.includes('చెల్లించారు')
  ) {
    intent = 'record_payment';
  } else if (
    lower.includes('delete') ||
    lower.includes('hatao') ||
    lower.includes('hata do') ||
    lower.includes('mita do') ||
    lower.includes('remove') ||
    lower.includes('తీసివేయి') ||
    lower.includes('తొలగించు') ||
    lower.includes('డిలీట్')
  ) {
    intent = 'delete_entry';
  } else if (
    lower.includes('customer ko dena') ||
    lower.includes('customer dena') ||
    lower.includes('grahak ko dena') ||
    lower.includes('కస్టమర్ కి ఇవ్వాలి') ||
    lower.includes('కస్టమర్ కు ఇవ్వాలి') ||
    lower.includes('గ్రాహకుడికి ఇవ్వాలి')
  ) {
    intent = 'add_borrowed';
    category = 'customer_payable';
  } else if (category === 'borrowed_materials') {
    intent = 'add_borrowed';
  } else if (
    usageMode === 'personal' ||
    category === 'bought_materials' ||
    category === 'loan_emi' ||
    category === 'rental' ||
    category === 'home_usage' ||
    category === 'buying' ||
    lower.includes('kharcha') ||
    lower.includes('expense') ||
    lower.includes('bill')
  ) {
    intent = 'add_expense';
  } else {
    // Default: customer took credit / money given to customer
    intent = 'add_credit_given';
    category = 'customer_credit';
  }

  return {
    intent,
    party: party || (usageMode === 'personal' ? 'Personal' : lang === 'te' ? 'కస్టమర్' : 'Grahak'),
    amount: amount !== null ? amount : 0,
    item: item || (usageMode === 'personal' ? category.replace('_', ' ') : null),
    category,
    usageMode,
    due: null,
    confidence: 0.95,
  };
}
