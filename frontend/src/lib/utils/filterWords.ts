/**
 * Utility to filter conversational filler words, chit-chat, and polite noise
 * from voice transcriptions in Indian micro-business accounting (Khatabol).
 * 
 * Ensures that transcripts only retain the core economic information
 * (party, item, quantity, amount, intent) instead of conversational chatter.
 */

const FILLER_PATTERNS: RegExp[] = [
  // Hindi / Urdu / Hinglish conversational fillers
  /\b(bhaiya|bhai|bhaya|bhaai|suno|arre|arey|are|zara|ek\s+kaam\s+karo|likh\s+lo|likh\s+do|likho|likh\s+dena|likh\s+dijiye|jaldi\s+se|jaldi|matlab|acha|achha|haan\s+bhai|theek\s+hai|ji|bol\s+raha\s+hoon|yeh\s+jo|woh|kripya|please|bolo|sunna|dekho|arre\s+yaar|yaar|bhi\s+likh\s+lo)\b/gi,
  /\b(भैया|भाई|सुनो|अरे|ज़रा|जरा|एक\s+काम\s+करो|लिख\s+लो|लिख\s+दो|लिखो|लिख\s+लीजिए|जल्दी\s+से|जल्दी|मतलब|अच्छा|ठीक\s+है|जी|कृपया|प्लीज|बोलो|सुनना|देखो|यार|भी\s+लिख\s+लो)\b/gi,

  // Telugu conversational fillers
  /\b(andi|garu|vinandi|oka\s+sari|cheppandi|choodandi|dayachesi|mari|alaage|konchem|ivvandi|raayandi|raasuko|raasi\s+pettu|kooda\s+raayandi)\b/gi,
  /\b(అండి|గారు|వినండి|ఒకసారి|ఒక\s+సారి|చెప్పండి|చూడండి|దయచేసి|మరి|అలాగే|కొంచెం|ఇవ్వండి|రాయండి|రాసుకో|రాసి\s+పెట్టు|కూడా\s+రాయండి)\b/gi,

  // English conversational fillers
  /\b(please\s+note\s+down|note\s+down|write\s+down|can\s+you|could\s+you|would\s+you|just|like|um|uh|basically|actually|you\s+know|hey|hello|hi|bro|okay|so\s+basically|i\s+mean|kind\s+of|as\s+well)\b/gi,
];

/**
 * Strips conversational filler phrases while preserving critical financial words
 */
export function filterFillerWords(text: string): string {
  if (!text || typeof text !== 'string') return '';
  let cleaned = text;

  for (const pattern of FILLER_PATTERNS) {
    cleaned = cleaned.replace(pattern, ' ');
  }

  // Normalize multiple spaces and remove stray punctuation at boundaries
  return cleaned
    .replace(/\s+/g, ' ')
    .replace(/^[,.\s\-]+|[,.\s\-]+$/g, '')
    .trim();
}
