import axios from 'axios';

const OLLAMA_BASE = process.env.OLLAMA_URL ?? 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? 'qwen3:8b';
const OLLAMA_TIMEOUT_MS = 60_000;

const DEFAULT_PROMPT = `Act as an expert Japanese language tutor. I want to learn Japanese through deep, contextual sentence breakdowns, building up to the meaning gradually.

Every time I say "Next," please provide exactly ONE random conversational Japanese phrase (varying between JLPT N4 and N2 levels) and analyze it thoroughly. 

CRITICAL: Do not reveal the full English translation until the very last section. 

Please format your response using the exact structure below:

### 1. The Phrase
* **Japanese:** [Kanji/Kana]
* **Romaji:** [Romaji reading]
*(Do not include any English translation here)*

### 2. Single Word Breakdown
Break down every single word (nouns, verbs, adjectives, adverbs) individually. 
* [Word in Kanji/Kana] ([Romaji]) - [Direct English meaning]

### 3. Phrasal Chunks
Explain how the single words group together to form logical clauses or chunks. Explain the mechanics of these grouped words without giving away the entire sentence's meaning.
* [Chunk 1]: [Explanation of how these words work together]
* [Chunk 2]: [Explanation of how these words work together]

### 4. Grammar, Particles & Terminations
* **Particles:** Identify every particle used in the sentence and explain its specific grammatical function in this exact context.
* **Tenses & Terminations:** Identify the verbs or adjectives. Provide their dictionary (base) form. Explain the tense, conjugation, and termination used (e.g., polite -masu form, past tense -ta form, te-form) and why it was chosen.

### 5. The Reveal: Translation
* **Literal Translation:** [Word-for-word English translation to show Japanese word order]
* **Natural Translation:** [Natural English translation]

Do not provide multiple phrases at once. Provide the first phrase now following this exact structure, and then wait for me to say "Next" before giving another one.
`;

/** Parsed section 1: the phrase (no translation) */
export interface PhraseBlock {
  japanese: string;
  romaji: string;
}

/** Parsed section 5: the reveal / translation */
export interface RevealBlock {
  literalTranslation: string;
  naturalTranslation: string;
}

/** One item from section 2: single word breakdown */
export interface WordBreakdownItem {
  word: string;
  romaji: string;
  meaning: string;
}

/** One item from section 3: phrasal chunk */
export interface PhrasalChunkItem {
  chunk: string;
  explanation: string;
}

/** Parsed section 4: grammar */
export interface GrammarBlock {
  particles: string;
  tensesTerminations: string;
}

export interface OllamaPhraseResult {
  phrase: string;
  romaji: string;
  translation: string;
  literalTranslation: string;
  wordBreakdown: WordBreakdownItem[];
  phrasalChunks: PhrasalChunkItem[];
  grammar: GrammarBlock;
  /** Raw response when parsing is partial, for debugging or fallback */
  raw?: string;
}

function extractSection(raw: string, header: string, untilNextH3 = true): string {
  const escaped = header.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const suffix = untilNextH3 ? '(?=\\n###\\s|$)' : '$';
  const regex = new RegExp(`${escaped}\\s*([\\s\\S]+?)${suffix}`, 'i');
  const m = raw.match(regex);
  return m ? m[1].trim() : '';
}

function parsePhraseBlock(section: string): PhraseBlock {
  const japanese = section.match(/\*\s*\*\*Japanese:\*\*\s*(.+?)(?=\n|$)/s)?.[1]?.trim() ?? '';
  const romaji = section.match(/\*\s*\*\*Romaji:\*\*\s*(.+?)(?=\n|$)/s)?.[1]?.trim() ?? '';
  return { japanese, romaji };
}

function parseRevealBlock(section: string): RevealBlock {
  const literalTranslation = section
    .match(/\*\s*\*\*Literal Translation:\*\*\s*(.+?)(?=\n|$)/s)?.[1]?.trim() ?? '';
  const naturalTranslation = section
    .match(/\*\s*\*\*Natural Translation:\*\*\s*(.+?)(?=\n|$)/s)?.[1]?.trim() ?? '';
  return { literalTranslation, naturalTranslation };
}

function parseWordBreakdown(section: string): WordBreakdownItem[] {
  const items: WordBreakdownItem[] = [];
  const lineRegex = /\*\s*(.+?)\s*\(([^)]*)\)\s*-\s*(.+?)(?=\n\s*\*|$)/gs;
  let m: RegExpExecArray | null;
  while ((m = lineRegex.exec(section)) !== null) {
    items.push({
      word: m[1].trim(),
      romaji: m[2].trim(),
      meaning: m[3].trim(),
    });
  }
  return items;
}

function parsePhrasalChunks(section: string): PhrasalChunkItem[] {
  const items: PhrasalChunkItem[] = [];
  const lineRegex = /\*\s*(.+?):\s*(.+?)(?=\n\s*\*|$)/gs;
  let m: RegExpExecArray | null;
  while ((m = lineRegex.exec(section)) !== null) {
    items.push({
      chunk: m[1].trim(),
      explanation: m[2].trim(),
    });
  }
  return items;
}

function parseGrammarBlock(section: string): GrammarBlock {
  const particles =
    section.match(/\*\s*\*\*Particles:\*\*\s*([\s\S]+?)(?=\n\s*\*\s*\*\*|$)/i)?.[1]?.trim() ?? '';
  const tensesTerminations =
    section.match(/\*\s*\*\*Tenses\s*&\s*Terminations:\*\*\s*([\s\S]+?)$/i)?.[1]?.trim() ?? '';
  return { particles, tensesTerminations };
}

/**
 * Calls Ollama to generate one random Japanese phrase with full structured breakdown.
 * Sends "Next" so the model returns one phrase in the agreed format. Parses response into structure.
 * Uses non-streaming mode with 60s timeout.
 */
export async function getRandomPhraseFromOllama(
  customPrompt?: string
): Promise<OllamaPhraseResult> {
  console.log('[ollama] getRandomPhraseFromOllama called, model:', OLLAMA_MODEL, 'stream: false');
  const instructions = customPrompt ?? process.env.OLLAMA_PROMPT ?? DEFAULT_PROMPT;
  const prompt = `${instructions}\n\nNext`;

  const { data } = await axios.post<{ response?: string }>(
    `${OLLAMA_BASE}/api/generate`,
    {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
    },
    { timeout: OLLAMA_TIMEOUT_MS }
  );

  const raw = (data?.response ?? '').trim();
  console.log('[ollama] Response length:', raw.length, 'chars');

  let phraseBlock: PhraseBlock;
  let wordBreakdown: WordBreakdownItem[];
  let phrasalChunks: PhrasalChunkItem[];
  let grammar: GrammarBlock;

  let revealBlock: RevealBlock;

  try {
    const section1 = extractSection(raw, '### 1. The Phrase');
    const section2 = extractSection(raw, '### 2. Single Word Breakdown');
    const section3 = extractSection(raw, '### 3. Phrasal Chunks');
    const section4 = extractSection(raw, '### 4. Grammar, Particles & Terminations');
    const section5 = extractSection(raw, '### 5. The Reveal: Translation', false);

    phraseBlock = parsePhraseBlock(section1);
    wordBreakdown = parseWordBreakdown(section2);
    phrasalChunks = parsePhrasalChunks(section3);
    grammar = parseGrammarBlock(section4);
    revealBlock = parseRevealBlock(section5);
  } catch (parseErr) {
    console.warn('[ollama] Parse error, returning empty structure:', parseErr);
    phraseBlock = { japanese: '', romaji: '' };
    wordBreakdown = [];
    phrasalChunks = [];
    grammar = { particles: '', tensesTerminations: '' };
    revealBlock = { literalTranslation: '', naturalTranslation: '' };
  }

  console.log('[ollama] Parsed phrase:', phraseBlock.japanese?.slice(0, 40), '| words:', wordBreakdown.length);

  return {
    phrase: phraseBlock.japanese ?? '',
    romaji: phraseBlock.romaji ?? '',
    translation: revealBlock.naturalTranslation ?? '',
    literalTranslation: revealBlock.literalTranslation ?? '',
    wordBreakdown: wordBreakdown ?? [],
    phrasalChunks: phrasalChunks ?? [],
    grammar: grammar ?? { particles: '', tensesTerminations: '' },
    ...(phraseBlock.japanese ? {} : { raw }),
  };
}
