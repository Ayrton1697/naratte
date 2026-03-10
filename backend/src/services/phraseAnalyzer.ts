import { WordAnalysis } from './japaneseParser';

export interface PhraseGroup {
  id: string;
  startIndex: number;
  endIndex: number;
  words: WordAnalysis[];
  japaneseText: string;
  explanation: string;
  grammarPattern?: string;
  meaning: string;
  level: number; // 0 = word, 1 = phrase, 2 = clause, 3 = sentence
}

export interface ProgressiveAnalysis {
  text: string;
  words: WordAnalysis[];
  phrases: PhraseGroup[];
  finalMeaning: string;
}

/**
 * Identifies grammar patterns and creates phrase groupings
 */
export function analyzePhrases(words: WordAnalysis[], text: string): ProgressiveAnalysis {
  const phrases: PhraseGroup[] = [];
  
  // Build deterministic level-1 groups that cover all words in order
  let i = 0;
  while (i < words.length) {
    const word = words[i];

    // Pattern: Companion expression "X と 一緒 に"
    if (i + 3 < words.length && !word.isParticle &&
        words[i + 1].word === 'と' &&
        words[i + 2].word === '一緒' &&
        words[i + 3].word === 'に') {
      const groupWords = [words[i], words[i + 1], words[i + 2], words[i + 3]];
      phrases.push(buildPhraseGroup(groupWords, i, 'Companion Expression', buildCompanionExplanation(groupWords)));
      i += 4;
      continue;
    }

    // Pattern: Noun + Particle (e.g., "友達と", "映画を")
    // Skip verb + て (te-form) and other conjugation helpers so we don't mislabel things like して
    if (
      i + 1 < words.length &&
      !word.isParticle &&
      !word.partOfSpeech.includes('動詞') &&
      words[i + 1].isParticle &&
      words[i + 1].word !== 'て'
    ) {
      const groupWords = [word, words[i + 1]];
      phrases.push(buildPhraseGroup(groupWords, i, 'Noun + Particle', buildNounParticleExplanation(word, words[i + 1])));
      i += 2;
      continue;
    }

    // Pattern: Verb predicate with auxiliaries/endings (e.g., 見ました)
    if (isVerbLike(word)) {
      const verbPhrase = extractVerbPhrase(words, i);
      phrases.push(verbPhrase);
      i += verbPhrase.words.length;
      continue;
    }

    // Fallback: keep single-word groups so every token is explained
    phrases.push(buildPhraseGroup([word], i, 'Word', buildSingleWordExplanation(word)));
    i += 1;
  }
  
  // Build clause-level phrases (combining smaller phrases)
  const clauses = buildClauses(phrases, words, text);
  
  // Build sentence-level meaning
  const finalMeaning = buildFinalMeaning(clauses, words, text);
  
  return {
    text,
    words,
    phrases: [...phrases, ...clauses],
    finalMeaning,
  };
}

function buildNounParticleExplanation(noun: WordAnalysis, particle: WordAnalysis): string {
  const particleName = particle.word;
  const explanations: Record<string, string> = {
    'は': `Particle interaction: ${noun.word} + は marks "${noun.word}" as the sentence topic`,
    'が': `Particle interaction: ${noun.word} + が marks "${noun.word}" as the grammatical subject`,
    'を': `Particle interaction: ${noun.word} + を marks "${noun.word}" as the direct object`,
    'に': noun.word === '一緒'
      ? 'Particle interaction: 一緒に means "together (with someone)" and modifies how the action is done'
      : `Particle interaction: ${noun.word} + に marks direction, destination, location, or time`,
    'で': `Particle interaction: ${noun.word} + で marks where the action happens`,
    'の': `Particle interaction: ${noun.word} + の links nouns (ownership/description)`,
    'と': `Particle interaction: ${noun.word} + と means "and/with" (listing or companion)`,
    'から': `Particle interaction: ${noun.word} + から marks starting point or source`,
    'まで': `Particle interaction: ${noun.word} + まで marks endpoint/limit`,
  };
  
  const core = explanations[particleName] ||
    `Particle interaction: ${noun.word} + ${particleName}`;
  return `${buildWordMeaningLine([noun, particle])}\n${core}`;
}

function buildNounParticleMeaning(noun: WordAnalysis, particle: WordAnalysis): string {
  return `${noun.meaning} [${particle.particleExplanation || particle.word}]`;
}

function buildCompanionExplanation(words: WordAnalysis[]): string {
  const [person, toParticle, issho, niParticle] = words;
  const wordMeanings = `Word meanings: ${person.word}${person.romaji ? ` (${person.romaji})` : ''}: ${person.meaning} | ${toParticle.word}${toParticle.romaji ? ` (${toParticle.romaji})` : ''}: with/and (companion marker) | ${issho.word}${issho.romaji ? ` (${issho.romaji})` : ''}: together | ${niParticle.word}${niParticle.romaji ? ` (${niParticle.romaji})` : ''}: adverbial marker in 一緒に`;
  return `${wordMeanings}\nParticle interaction: "${person.word}と一緒に" means doing the action together with ${person.meaning}. Here, に is part of the fixed expression 一緒に (adverbial use), not a direction marker.`;
}

function buildSingleWordExplanation(word: WordAnalysis): string {
  return `${buildWordMeaningLine([word])}\nRole: this standalone word contributes meaning to the sentence and is grouped alone for clarity.`;
}

function buildPhraseGroup(
  groupWords: WordAnalysis[],
  startTokenIndex: number,
  grammarPattern: string,
  explanation: string
): PhraseGroup {
  const startPos = groupWords[0].position;
  const endPos = groupWords[groupWords.length - 1].position + groupWords[groupWords.length - 1].length;
  return {
    id: `${grammarPattern.toLowerCase().replace(/\s+/g, '-')}-${startTokenIndex}`,
    startIndex: startPos,
    endIndex: endPos,
    words: groupWords,
    japaneseText: groupWords.map((w) => w.word).join(''),
    explanation,
    grammarPattern,
    meaning: groupWords.map((w) => w.meaning).join(' | '),
    level: 1,
  };
}

function isVerbLike(word: WordAnalysis): boolean {
  return word.partOfSpeech.includes('動詞') || word.partOfSpeech.includes('助動詞');
}

function extractVerbPhrase(words: WordAnalysis[], startIndex: number): PhraseGroup {
  const verbWords: WordAnalysis[] = [words[startIndex]];
  let i = startIndex;
  i += 1;

  while (i < words.length) {
    const next = words[i];
    if (next.word === '。' || next.word === '、') break;

    if (next.partOfSpeech.includes('助動詞') || next.partOfSpeech.includes('動詞')) {
      verbWords.push(next);
      i += 1;
      continue;
    }
    break;
  }

  return buildPhraseGroup(verbWords, startIndex, 'Verb Predicate', buildVerbPhraseExplanation(verbWords));
}

function buildVerbPhraseExplanation(verbWords: WordAnalysis[]): string {
  const verb = verbWords.find(w => w.partOfSpeech.includes('動詞')) || verbWords[0];
  const endingWords = verbWords.slice(1).map((w) => w.word).join('');
  let endingExplanation = 'Termination: non-past or dictionary-form style.';

  if (endingWords === 'ました' || (verbWords.some((w) => w.word === 'まし') && verbWords.some((w) => w.word === 'た'))) {
    endingExplanation = 'Termination: ました = polite past, so this action is completed in the past.';
  } else if (verbWords.length >= 2 && verbWords[verbWords.length - 1].word === 'た') {
    endingExplanation = 'Termination: た-form marks past/completed action.';
  } else if (endingWords.includes('てい') || endingWords.includes('ています')) {
    endingExplanation = 'Termination: ている / ています expresses ongoing or habitual action.';
  }

  return `${buildWordMeaningLine(verbWords)}\nAction core: "${verb.word}" carries the main action.\n${endingExplanation}`;
}

function buildWordMeaningLine(groupWords: WordAnalysis[]): string {
  const details = groupWords.map((w) => {
    const romaji = w.romaji ? ` (${w.romaji})` : '';
    return `${w.word}${romaji}: ${w.meaning}`;
  }).join(' | ');
  return `Word meanings: ${details}`;
}

function extractAdjectivePhrase(words: WordAnalysis[], startIndex: number): PhraseGroup {
  const adjWords: WordAnalysis[] = [words[startIndex]];
  let i = startIndex + 1;
  
  // Collect adjective and following noun if present
  while (i < words.length && i < startIndex + 3 && 
         (words[i].partOfSpeech.includes('名詞') || words[i].isParticle)) {
    if (words[i].isParticle && words[i].word !== 'の') break;
    adjWords.push(words[i]);
    i++;
  }
  
  const startPos = adjWords[0].position;
  const endPos = adjWords[adjWords.length - 1].position + adjWords[adjWords.length - 1].length;
  const japaneseText = adjWords.map(w => w.word).join('');
  
  return {
    id: `adj-phrase-${startIndex}`,
    startIndex: startPos,
    endIndex: endPos,
    words: adjWords,
    japaneseText,
    explanation: `The adjective "${adjWords[0].word}" (${adjWords[0].meaning}) describes ${adjWords.length > 1 ? `the following noun` : 'something'}`,
    grammarPattern: 'Adjective + Noun',
    meaning: adjWords.map(w => w.meaning).join(' '),
    level: 1,
  };
}

function extractTimePhrase(words: WordAnalysis[], startIndex: number): PhraseGroup {
  const timeWords: WordAnalysis[] = [words[startIndex]];
  let i = startIndex + 1;
  
  // Collect time-related words
  while (i < words.length && i < startIndex + 3 && 
         (words[i].word.includes('時') || words[i].word.includes('分') || 
          words[i].isParticle && words[i].word === 'に')) {
    timeWords.push(words[i]);
    i++;
  }
  
  const startPos = timeWords[0].position;
  const endPos = timeWords[timeWords.length - 1].position + timeWords[timeWords.length - 1].length;
  const japaneseText = timeWords.map(w => w.word).join('');
  
  return {
    id: `time-phrase-${startIndex}`,
    startIndex: startPos,
    endIndex: endPos,
    words: timeWords,
    japaneseText,
    explanation: `Time expression: "${japaneseText}" indicates when something happens`,
    grammarPattern: 'Time Expression',
    meaning: timeWords.map(w => w.meaning).join(' '),
    level: 1,
  };
}

function buildClauses(phrases: PhraseGroup[], words: WordAnalysis[], text: string): PhraseGroup[] {
  const clauses: PhraseGroup[] = [];
  
  // Group phrases into clauses (typically separated by particles like は, が, を)
  let currentClause: WordAnalysis[] = [];
  let clauseStart = 0;
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    currentClause.push(word);
    
    // End clause at sentence endings. Keeping clauses sentence-wide
    // gives more coherent explanations and translations.
    if (word.word === '。' || word.word === '、') {
      if (currentClause.length > 2) {
        const startPos = currentClause[0].position;
        const endPos = currentClause[currentClause.length - 1].position + 
                       currentClause[currentClause.length - 1].length;
        const japaneseText = currentClause.map(w => w.word).join('');
        
        clauses.push({
          id: `clause-${clauseStart}`,
          startIndex: startPos,
          endIndex: endPos,
          words: [...currentClause],
          japaneseText,
          explanation: buildClauseExplanation(currentClause),
          grammarPattern: 'Clause',
          meaning: buildClauseMeaning(currentClause),
          level: 2,
        });
      }
      currentClause = [];
      clauseStart = i + 1;
    }
  }
  
  // Add remaining clause if any
  if (currentClause.length > 2) {
    const startPos = currentClause[0].position;
    const endPos = currentClause[currentClause.length - 1].position + 
                   currentClause[currentClause.length - 1].length;
    const japaneseText = currentClause.map(w => w.word).join('');
    
    clauses.push({
      id: `clause-${clauseStart}`,
      startIndex: startPos,
      endIndex: endPos,
      words: [...currentClause],
      japaneseText,
      explanation: buildClauseExplanation(currentClause),
      grammarPattern: 'Clause',
      meaning: buildClauseMeaning(currentClause),
      level: 2,
    });
  }
  
  return clauses;
}

function buildClauseExplanation(words: WordAnalysis[]): string {
  const lines: string[] = [];
  const overall = translateSentence(words) || buildClauseMeaning(words);
  lines.push(`Overall meaning: ${overall}`);

  lines.push('');
  lines.push('Word-by-word breakdown:');
  for (const detail of buildWordByWordDetails(words)) {
    lines.push(`- ${detail}`);
  }

  const particleDeepDive = buildParticleDeepDive(words);
  if (particleDeepDive.length > 0) {
    lines.push('');
    lines.push('Grammar deep-dive (particles):');
    for (const detail of particleDeepDive) {
      lines.push(`- ${detail}`);
    }
  }

  const tense = buildTenseDeepDive(words);
  if (tense) {
    lines.push('');
    lines.push('Grammar deep-dive (verb tense/form):');
    lines.push(`- ${tense}`);
  }

  return lines.join('\n');
}

function buildClauseMeaning(words: WordAnalysis[]): string {
  const translated = translateSentence(words).trim();
  if (translated) return translated;

  const fallback = words
    .filter((w) => !w.isParticle && w.word !== '。' && w.word !== '、')
    .map((w) => normalizeMeaning(w.meaning || w.word))
    .join(' ')
    .trim();

  return fallback ? `${fallback}.` : '';
}

function buildWordByWordDetails(words: WordAnalysis[]): string[] {
  const details: string[] = [];
  for (const word of words) {
    if (word.word === '。' || word.word === '、') continue;
    const romaji = word.romaji && word.romaji !== word.word ? ` (${word.romaji})` : '';
    const pronunciationNote = word.word === 'を' ? ' Pronunciation note: written as を but pronounced "o".' : '';
    const role = describeWordRole(word);
    details.push(`${word.word}${romaji}: ${word.meaning}. ${role}${pronunciationNote}`.trim());
  }
  return details;
}

function describeWordRole(word: WordAnalysis): string {
  if (word.isParticle) {
    return `Role: particle marker (${word.particleExplanation || 'grammatical marker'}).`;
  }
  if (word.partOfSpeech.includes('助動詞')) {
    return 'Role: auxiliary verb element (adds tense, politeness, or aspect).';
  }
  if (word.partOfSpeech.includes('動詞')) {
    const base = word.baseForm && word.baseForm !== '*' ? ` Base form: ${word.baseForm}.` : '';
    const conj = word.conjugatedForm && word.conjugatedForm !== '*' ? ` Conjugation: ${word.conjugatedForm}.` : '';
    return `Role: verb element in the predicate.${base}${conj}`;
  }
  return 'Role: content word (core meaning in the sentence).';
}

function buildParticleDeepDive(words: WordAnalysis[]): string[] {
  const details: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const particle = words[i];
    if (!particle.isParticle || particle.word === '。' || particle.word === '、') continue;

    const attached = findNearestContentWordBefore(words, i);
    const attachedText = attached ? `${attached.word} (${attached.meaning})` : 'the previous phrase';
    const particleRole = particle.particleExplanation || `${particle.word} particle`;
    details.push(`${attachedText} + ${particle.word}: ${particleRole}.`);
  }
  return details;
}

function findNearestContentWordBefore(words: WordAnalysis[], idx: number): WordAnalysis | undefined {
  for (let i = idx - 1; i >= 0; i--) {
    const w = words[i];
    if (!w.isParticle && w.word !== '。' && w.word !== '、') return w;
  }
  return undefined;
}

function buildTenseDeepDive(words: WordAnalysis[]): string | null {
  const hasTe = words.some((w) => w.word === 'て');
  const hasIru = words.some((w) => w.baseForm === 'いる');
  const hasMasu = words.some((w) => w.baseForm === 'ます');
  const hasTa = words.some((w) => w.word === 'た');
  const hasDesu = words.some((w) => w.word === 'です');

  if (hasTe && hasIru && hasMasu) {
    return 'Pattern 〜ています / 〜ています: ongoing or habitual action (similar to English "-ing"), in polite form.';
  }
  if (hasMasu && hasTa) {
    return 'Pattern 〜ました: polite past tense (completed action in the past).';
  }
  if (hasMasu) {
    return 'Pattern 〜ます: polite non-past (present/future depending on context).';
  }
  if (hasTa) {
    return 'Pattern 〜た: plain past tense (completed action).';
  }
  if (hasDesu) {
    return 'Copula です: polite "is/am/are" sentence ending.';
  }
  return null;
}

interface StudyPatternMatch {
  objectWord: WordAnalysis;
}

function detectStudyProgressivePattern(words: WordAnalysis[]): StudyPatternMatch | null {
  const benkyoIdx = words.findIndex((w) => w.word === '勉強');
  if (benkyoIdx < 0) return null;

  const shiIdx = words.findIndex((w, i) => i > benkyoIdx && w.baseForm === 'する');
  const teIdx = words.findIndex((w, i) => i > benkyoIdx && w.word === 'て');
  const iruIdx = words.findIndex((w, i) => i > teIdx && w.baseForm === 'いる');
  const masuIdx = words.findIndex((w, i) => i > iruIdx && w.baseForm === 'ます');
  const woIdx = words.findIndex((w, i) => i < benkyoIdx && w.word === 'を');
  const objIdx = woIdx > 0 ? woIdx - 1 : -1;

  if (benkyoIdx < 0 || shiIdx < 0 || teIdx < 0 || iruIdx < 0 || masuIdx < 0 || woIdx < 0 || objIdx < 0) {
    return null;
  }

  const objectWord = words[objIdx];
  if (!objectWord) return null;

  return { objectWord };
}

function buildStudyClauseExplanationIfMatch(words: WordAnalysis[]): string | null {
  const match = detectStudyProgressivePattern(words);
  if (!match) return null;

  const { objectWord } = match;
  const objectRomaji = objectWord.romaji || '';

  const surface = words.map((w) => w.word).join('');

  const parts: string[] = [];

  // Overall meaning
  parts.push(
    `Overall meaning: I am studying ${objectWord.meaning.replace(/^\s*|\s*\.*$/g, '')}.`
  );

  // Word-by-word
  parts.push(
    [
      'Word-by-word:',
      `${objectWord.word}${objectRomaji ? ` (${objectRomaji})` : ''}: ${objectWord.meaning}`,
      'を (o): direct object marker (marks what is being studied)',
      '勉強 (benkyou): study (a noun meaning “study”)',
      'し (shi): “to do” (part of する, the verb “to do”)',
      'て (te): te-form connector',
      'い (i): “to be / to exist” (from いる, used here as a helper verb)',
      'ます (masu): polite verb ending',
    ].join(' ')
  );

  // Particle explanation
  parts.push(
    `Particle を (o): attaches to ${objectWord.word} to mark it as the direct object of the action (what is being studied).`
  );

  // Tense / aspect explanation
  parts.push(
    'Verb tense 〜ています (〜te imasu): 勉強 (study) combines with する (to do) → 勉強する (to study). ' +
    'Here, する is in its te-form して (shite) and followed by います (imasu). ' +
    'The pattern 〜しています expresses an ongoing action, like English “am studying” / “is studying”.'
  );

  return parts.join('\n\n');
}

interface GoToPlacePatternMatch {
  topicWord?: WordAnalysis;
  destinationWord: WordAnalysis;
  isPast: boolean;
}

function detectGoToPlacePattern(words: WordAnalysis[]): GoToPlacePatternMatch | null {
  const niIdx = words.findIndex((w) => w.word === 'に');
  const goVerbIdx = words.findIndex((w) => w.baseForm === '行く' || w.word === '行く' || w.word === '行き');
  const masuIdx = words.findIndex((w, i) => i > goVerbIdx && w.baseForm === 'ます');
  const taIdx = words.findIndex((w, i) => i > masuIdx && w.word === 'た');
  const haIdx = words.findIndex((w) => w.word === 'は');

  if (niIdx <= 0 || goVerbIdx < 0 || masuIdx < 0 || niIdx >= goVerbIdx) {
    return null;
  }

  const destinationWord = words[niIdx - 1];
  if (!destinationWord || destinationWord.isParticle) return null;

  let topicWord: WordAnalysis | undefined;
  if (haIdx > 0) {
    const candidate = words[haIdx - 1];
    if (candidate && !candidate.isParticle) {
      topicWord = candidate;
    }
  }

  return {
    topicWord,
    destinationWord,
    isPast: taIdx > masuIdx,
  };
}

function buildGoToPlaceClauseExplanationIfMatch(words: WordAnalysis[]): string | null {
  const match = detectGoToPlacePattern(words);
  if (!match) return null;

  const { topicWord, destinationWord, isPast } = match;
  const tenseLabel = isPast ? 'past polite (went)' : 'non-past polite (go / will go)';
  const tenseMeaning = isPast ? 'went' : 'go / will go';
  const destinationRomaji = destinationWord.romaji ? ` (${destinationWord.romaji})` : '';
  const topicText = topicWord ? `${topicWord.word}${topicWord.romaji ? ` (${topicWord.romaji})` : ''}: ${topicWord.meaning}` : 'Topic is omitted (common in Japanese).';

  const lines: string[] = [];
  lines.push(`Overall meaning: ${translateSentence(words)}`);
  lines.push(
    `Word-by-word: ${topicText} は (wa): topic marker | ${destinationWord.word}${destinationRomaji}: ${destinationWord.meaning} | に (ni): destination marker | 行き (iki): go (verb stem of 行く) | ます (masu): polite ending`
  );
  lines.push(`Particle interaction: ${destinationWord.word} + に marks the destination ("to ${destinationWord.meaning}").`);
  lines.push(`Verb tense: 行きます uses polite form (${tenseLabel}) and means "${tenseMeaning}" depending on context.`);

  return lines.join('\n\n');
}

function buildFinalMeaning(clauses: PhraseGroup[], words: WordAnalysis[], text: string): string {
  // Build a simple but sentence-aware English translation.
  // We split by Japanese sentence enders (。) and translate each sentence separately,
  // so greetings like 「こんにちは。」 don't get mixed with 「私の名前は〜です。」.

  const sentences: string[] = [];
  let currentSentence: WordAnalysis[] = [];

  for (const w of words) {
    currentSentence.push(w);
    if (w.word === '。') {
      sentences.push(translateSentence(currentSentence));
      currentSentence = [];
    }
  }

  if (currentSentence.length > 0) {
    sentences.push(translateSentence(currentSentence));
  }

  return sentences.join(' ');
}

function translateSentence(words: WordAnalysis[]): string {
  const surface = words.map((w) => w.word).join('');

  // Common greetings
  if (surface.includes('こんにちは')) {
    return 'Hello.';
  }
  if (surface.includes('こんばんは')) {
    return 'Good evening.';
  }
  if (surface.includes('おはようございます')) {
    return 'Good morning.';
  }

  // Pattern: Xの名前はYです。→ "My name is Y." / "X's name is Y."
  const nameIdx = words.findIndex((w) => w.word === '名前');
  const waIdx = words.findIndex((w, i) => i > nameIdx && w.word === 'は');
  const desuIdx = words.findIndex((w) => w.word === 'です');

  if (nameIdx >= 0 && waIdx > nameIdx && desuIdx > waIdx) {
    // Try to get possessor before 名前 (e.g., 私の名前)
    let possessorMeaning = 'My';
    if (nameIdx >= 2 && words[nameIdx - 1].word === 'の') {
      const possessor = words[nameIdx - 2];
      const normalized = normalizeMeaning(possessor.meaning || possessor.word).toLowerCase();
      possessorMeaning = normalized === 'i' || normalized === 'me' ? 'My' : `${capitalize(normalized)}`;
    }

    // Value of the name is the main non-particle between は and です
    const nameValue = words
      .slice(waIdx + 1, desuIdx)
      .filter((w) => !w.isParticle)
      .map((w) => normalizeMeaning(w.meaning || w.word))
      .join(' ');

    if (nameValue) {
      return possessorMeaning === 'My'
        ? `My name is ${nameValue}.`
        : `${possessorMeaning}'s name is ${nameValue}.`;
    }
  }

  // Pattern: [OBJECT]を勉強しています。→ "I am studying [OBJECT]."
  const studyMatch = detectStudyProgressivePattern(words);
  if (studyMatch) {
    const { objectWord } = studyMatch;
    const cleaned = normalizeMeaning(objectWord.meaning || objectWord.word).replace(/\.*\s*$/, '');
    return `I am studying ${cleaned}.`;
  }

  // Pattern: [TOPIC]は[PLACE]に行きます。→ "Tomorrow, I will go to school."
  const goMatch = detectGoToPlacePattern(words);
  if (goMatch) {
    const { topicWord, destinationWord, isPast } = goMatch;
    const destination = normalizeMeaning(destinationWord.meaning || destinationWord.word).replace(/\.*\s*$/, '');
    const action = isPast ? 'went' : 'will go';

    if (topicWord) {
      const topic = normalizeMeaning(topicWord.meaning || topicWord.word).replace(/\.*\s*$/, '');
      return `${capitalize(topic)}, I ${action} to ${destination}.`;
    }
    return `I ${action} to ${destination}.`;
  }

  // Pattern: XはYが好きです。→ "X likes Y."
  const sukiIdx = words.findIndex((w) => w.word === '好き');
  const gaIdx = words.findIndex((w, i) => i < sukiIdx && w.word === 'が');
  const waIdx2 = words.findIndex((w, i) => i < sukiIdx && w.word === 'は');
  const desuAfterSuki = words.findIndex((w, i) => i > sukiIdx && w.word === 'です');
  if (sukiIdx > 0 && gaIdx > 0 && desuAfterSuki > sukiIdx) {
    const liked = words[gaIdx - 1];
    const topic = waIdx2 > 0 ? words[waIdx2 - 1] : undefined;
    const likedMeaning = normalizeMeaning(liked?.meaning || liked?.word || 'it');
    const subject = topic ? normalizeSubject(topic.meaning || topic.word) : 'I';
    return `${subject} like${subject === 'I' ? '' : 's'} ${likedMeaning}.`;
  }

  // Generic polite predicate translation using particle roles.
  const generic = translateByParticleRoles(words);
  if (generic) return generic;

  // Fallback: just join word meanings in order for this sentence
  const fallback = words
    .filter((w) => !w.isParticle && w.word !== '。' && w.word !== '、')
    .map((w) => normalizeMeaning(w.meaning || w.word))
    .join(' ')
    .trim();

  return fallback ? `${fallback}.` : '';
}

function translateByParticleRoles(words: WordAnalysis[]): string | null {
  const content = words.filter((w) => w.word !== '。' && w.word !== '、');
  if (content.length === 0) return null;

  const topicIdx = content.findIndex((w) => w.word === 'は');
  const objectIdx = content.findIndex((w) => w.word === 'を');
  const locationIdx = content.findIndex((w) => w.word === 'で');
  const destinationIdx = content.findIndex((w) => w.word === 'に');
  const desuIdx = content.findIndex((w) => w.word === 'です');

  // XはYです
  if (topicIdx > 0 && desuIdx > topicIdx) {
    const left = normalizeSubject(content[topicIdx - 1].meaning || content[topicIdx - 1].word);
    const right = content
      .slice(topicIdx + 1, desuIdx)
      .filter((w) => !w.isParticle)
      .map((w) => normalizeMeaning(w.meaning || w.word))
      .join(' ');
    if (right) {
      return `${left} ${left === 'I' ? 'am' : 'is'} ${right}.`;
    }
  }

  const mainVerb = [...content].reverse().find((w) => isLexicalVerb(w));
  if (!mainVerb) return null;
  const verbBaseMeaning = normalizeMeaning(mainVerb.meaning || mainVerb.word).replace(/^to\s+/i, '');

  const hasMasu = content.some((w) => w.baseForm === 'ます');
  const hasTa = content.some((w) => w.word === 'た');
  const tensePrefix = hasMasu && !hasTa ? 'will ' : '';
  const verb = `${tensePrefix}${verbBaseMeaning}`.trim();

  const subjectWord = topicIdx > 0 ? content[topicIdx - 1] : undefined;
  const subject = subjectWord ? normalizeSubject(subjectWord.meaning || subjectWord.word) : 'I';
  const object = objectIdx > 0 ? normalizeMeaning(content[objectIdx - 1].meaning || content[objectIdx - 1].word) : '';
  const location = locationIdx > 0 ? normalizeMeaning(content[locationIdx - 1].meaning || content[locationIdx - 1].word) : '';
  const destination = destinationIdx > 0 ? normalizeMeaning(content[destinationIdx - 1].meaning || content[destinationIdx - 1].word) : '';

  if (/^go$/i.test(verbBaseMeaning) && destination) {
    return `${subject} ${verb} to ${destination}.`;
  }

  const chunks = [subject, verb];
  if (object) chunks.push(object);
  if (location) chunks.push(`at ${location}`);
  if (destination) chunks.push(`to ${destination}`);
  return `${chunks.join(' ')}.`;
}

function capitalize(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function normalizeMeaning(meaning: string): string {
  const cleaned = meaning.replace(/\[[^\]]+\]/g, '').trim();
  if (!cleaned) return meaning;

  const firstGloss = cleaned.split(',')[0].trim();
  if (!firstGloss) return cleaned;

  if (firstGloss.toLowerCase() === 'i' || firstGloss.toLowerCase() === 'me') {
    return 'I';
  }
  return firstGloss;
}

function normalizeSubject(meaning: string): string {
  const base = normalizeMeaning(meaning).toLowerCase();
  if (base === 'i' || base === 'me' || base === 'watashi') return 'I';
  return capitalize(base);
}

function isLexicalVerb(word: WordAnalysis): boolean {
  return word.partOfSpeech.includes('動詞') && !word.partOfSpeech.includes('助動詞');
}
