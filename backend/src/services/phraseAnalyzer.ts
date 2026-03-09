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
  
  // Identify common Japanese grammar patterns
  let i = 0;
  while (i < words.length) {
    const word = words[i];
    
    // Pattern: Noun + Particle (e.g., "私 は", "本 を")
    if (i + 1 < words.length && !word.isParticle && words[i + 1].isParticle) {
      const particle = words[i + 1];
      const phrase: PhraseGroup = {
        id: `phrase-${i}`,
        startIndex: word.position,
        endIndex: particle.position + particle.length,
        words: [word, particle],
        japaneseText: word.word + particle.word,
        explanation: buildNounParticleExplanation(word, particle),
        grammarPattern: 'Noun + Particle',
        meaning: buildNounParticleMeaning(word, particle),
        level: 1,
      };
      phrases.push(phrase);
      i += 2;
      continue;
    }
    
    // Pattern: Verb phrase (verb + particles/endings)
    if (word.partOfSpeech === '動詞' || word.partOfSpeech.includes('動詞')) {
      const verbPhrase = extractVerbPhrase(words, i);
      if (verbPhrase.words.length > 1) {
        phrases.push(verbPhrase);
        i += verbPhrase.words.length;
        continue;
      }
    }
    
    // Pattern: Adjective + noun
    if ((word.partOfSpeech === '形容詞' || word.partOfSpeech.includes('形容詞')) && 
        i + 1 < words.length && !words[i + 1].isParticle) {
      const adjPhrase = extractAdjectivePhrase(words, i);
      if (adjPhrase.words.length > 1) {
        phrases.push(adjPhrase);
        i += adjPhrase.words.length;
        continue;
      }
    }
    
    // Pattern: Time expressions (e.g., "毎朝", "七時")
    if (word.partOfSpeech.includes('名詞') && 
        (word.word.includes('時') || word.word.includes('日') || word.word.includes('月') || 
         word.word.includes('年') || word.word.includes('朝') || word.word.includes('夜'))) {
      const timePhrase = extractTimePhrase(words, i);
      if (timePhrase.words.length > 1) {
        phrases.push(timePhrase);
        i += timePhrase.words.length;
        continue;
      }
    }
    
    i++;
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
    'は': `"${noun.word}" (${noun.meaning}) is marked as the topic of the sentence by は`,
    'が': `"${noun.word}" (${noun.meaning}) is marked as the subject by が`,
    'を': `"${noun.word}" (${noun.meaning}) is marked as the direct object by を`,
    'に': `"${noun.word}" (${noun.meaning}) indicates direction, location, or time with に`,
    'で': `"${noun.word}" (${noun.meaning}) indicates the location where an action occurs with で`,
    'の': `"${noun.word}" (${noun.meaning}) shows possession or connection with の`,
    'と': `"${noun.word}" (${noun.meaning}) is connected with "and" or "with" using と`,
    'から': `"${noun.word}" (${noun.meaning}) indicates starting point or reason with から`,
    'まで': `"${noun.word}" (${noun.meaning}) indicates endpoint with まで`,
  };
  
  return explanations[particleName] || 
    `"${noun.word}" (${noun.meaning}) is connected with the particle ${particleName}`;
}

function buildNounParticleMeaning(noun: WordAnalysis, particle: WordAnalysis): string {
  return `${noun.meaning} [${particle.particleExplanation || particle.word}]`;
}

function extractVerbPhrase(words: WordAnalysis[], startIndex: number): PhraseGroup {
  const verbWords: WordAnalysis[] = [];
  let i = startIndex;
  
  // Collect verb and any particles/adverbs before it
  while (i < words.length && 
         (words[i].partOfSpeech === '動詞' || 
          words[i].partOfSpeech.includes('動詞') ||
          words[i].partOfSpeech === '副詞' ||
          (i > startIndex && words[i].isParticle && words[i].word === 'を'))) {
    verbWords.push(words[i]);
    i++;
    // Stop if we hit another major part of speech
    if (i < words.length && 
        words[i].partOfSpeech.includes('名詞') && 
        !words[i].isParticle) {
      break;
    }
  }
  
  if (verbWords.length === 0) {
    verbWords.push(words[startIndex]);
  }
  
  const startPos = verbWords[0].position;
  const endPos = verbWords[verbWords.length - 1].position + verbWords[verbWords.length - 1].length;
  const japaneseText = verbWords.map(w => w.word).join('');
  
  return {
    id: `verb-phrase-${startIndex}`,
    startIndex: startPos,
    endIndex: endPos,
    words: verbWords,
    japaneseText,
    explanation: buildVerbPhraseExplanation(verbWords),
    grammarPattern: 'Verb Phrase',
    meaning: verbWords.map(w => w.meaning).join(' '),
    level: 1,
  };
}

function buildVerbPhraseExplanation(verbWords: WordAnalysis[]): string {
  const verb = verbWords.find(w => w.partOfSpeech.includes('動詞')) || verbWords[0];
  const particles = verbWords.filter(w => w.isParticle);
  
  if (particles.length === 0) {
    return `The verb "${verb.word}" (${verb.meaning}) expresses the action`;
  }
  
  const particleExplanations = particles.map(p => 
    `${p.word} (${p.particleExplanation || 'particle'})`
  ).join(' and ');
  
  return `The verb "${verb.word}" (${verb.meaning}) is modified by ${particleExplanations}`;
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
    
    // End clause at major particles or sentence endings
    if (word.word === '。' || word.word === '、' || 
        (word.isParticle && (word.word === 'は' || word.word === 'が') && currentClause.length > 2)) {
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
          meaning: currentClause.map(w => w.meaning).join(' '),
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
      meaning: currentClause.map(w => w.meaning).join(' '),
      level: 2,
    });
  }
  
  return clauses;
}

function buildClauseExplanation(words: WordAnalysis[]): string {
  const topic = words.find(w => w.isParticle && w.word === 'は');
  const subject = words.find(w => w.isParticle && w.word === 'が');
  const object = words.find(w => w.isParticle && w.word === 'を');
  const verb = words.find(w => w.partOfSpeech.includes('動詞'));
  
  const parts: string[] = [];
  
  if (topic && topic.position > 0) {
    const topicWord = words[words.indexOf(topic) - 1];
    parts.push(`Topic: "${topicWord.word}" (${topicWord.meaning})`);
  }
  
  if (subject && subject.position > 0) {
    const subjectWord = words[words.indexOf(subject) - 1];
    parts.push(`Subject: "${subjectWord.word}" (${subjectWord.meaning})`);
  }
  
  if (object && object.position > 0) {
    const objectWord = words[words.indexOf(object) - 1];
    parts.push(`Object: "${objectWord.word}" (${objectWord.meaning})`);
  }
  
  if (verb) {
    parts.push(`Action: "${verb.word}" (${verb.meaning})`);
  }
  
  return parts.length > 0 
    ? `This clause structure: ${parts.join(', ')}`
    : `A clause containing: ${words.slice(0, 3).map(w => w.word).join(' ')}`;
}

function buildFinalMeaning(clauses: PhraseGroup[], words: WordAnalysis[], text: string): string {
  // Build a natural English translation
  const topic = words.find(w => w.isParticle && w.word === 'は');
  const subject = words.find(w => w.isParticle && w.word === 'が');
  const object = words.find(w => w.isParticle && w.word === 'を');
  const verb = words.find(w => w.partOfSpeech.includes('動詞'));
  
  const parts: string[] = [];
  
  if (topic && topic.position > 0) {
    const topicWord = words[words.indexOf(topic) - 1];
    parts.push(topicWord.meaning);
  }
  
  if (subject && subject.position > 0 && !topic) {
    const subjectWord = words[words.indexOf(subject) - 1];
    parts.push(subjectWord.meaning);
  }
  
  if (object && object.position > 0) {
    const objectWord = words[words.indexOf(object) - 1];
    parts.push(objectWord.meaning);
  }
  
  if (verb) {
    parts.push(verb.meaning);
  }
  
  return parts.length > 0 
    ? parts.join(' ') + '.'
    : words.map(w => w.meaning).join(' ') + '.';
}
