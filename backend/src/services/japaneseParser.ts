import * as kuromoji from 'kuromoji';
import * as path from 'path';
import * as fs from 'fs';
import axios from 'axios';

interface Token {
  word_id: number;
  word_type: string;
  word_position: number;
  surface_form: string;
  pos: string;
  pos_detail_1: string;
  pos_detail_2: string;
  pos_detail_3: string;
  conjugated_type: string;
  conjugated_form: string;
  basic_form: string;
  reading: string;
  pronunciation: string;
}

export interface WordAnalysis {
  word: string;
  reading: string;
  romaji?: string;
  meaning: string;
  partOfSpeech: string;
  isParticle: boolean;
  particleExplanation?: string;
  baseForm?: string;
  conjugatedForm?: string;
  conjugatedType?: string;
  position: number;
  length: number;
}

const PARTICLE_EXPLANATIONS: Record<string, string> = {
  は: 'Topic marker - indicates the topic of the sentence',
  が: 'Subject marker - indicates the subject or emphasizes it',
  を: 'Object marker - marks the direct object of a verb',
  に: 'Direction/location marker - indicates direction, location, or time',
  で: 'Location marker - indicates the location where an action takes place',
  と: 'And/with marker - means "and" or "with"',
  から: 'From marker - indicates starting point or reason',
  まで: 'Until marker - indicates endpoint',
  へ: 'Direction marker - indicates direction (more formal than に)',
  も: 'Also marker - means "also" or "too"',
  の: 'Possessive marker - indicates possession or connection',
  か: 'Question marker - indicates a question',
  よ: 'Emphasis marker - adds emphasis or assertion',
  ね: 'Confirmation marker - seeks agreement or confirmation',
  な: 'Prohibition marker - indicates prohibition or emphasis',
};

let tokenizer: kuromoji.Tokenizer<kuromoji.IpadicFeatures> | null = null;
let lastApiCallTime = 0;
const API_CALL_DELAY = 200; // 200ms delay between API calls to avoid rate limiting

const ROMAJI_MAP: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo',
  ゔ: 'vu',
  ー: '-',
};

const DIGRAPH_MAP: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
};

function toHiragana(text: string): string {
  return Array.from(text).map((char) => {
    const code = char.charCodeAt(0);
    if (code >= 0x30A1 && code <= 0x30F6) {
      return String.fromCharCode(code - 0x60);
    }
    return char;
  }).join('');
}

function toRomaji(reading: string): string {
  if (!reading) return '';
  const hira = toHiragana(reading);
  let result = '';

  for (let i = 0; i < hira.length; i++) {
    const char = hira[i];
    const next = hira[i + 1] || '';
    const pair = char + next;

    if (char === 'っ') {
      const nextPair = next + (hira[i + 2] || '');
      const nextRomaji = DIGRAPH_MAP[nextPair] || ROMAJI_MAP[next] || '';
      if (nextRomaji) result += nextRomaji[0];
      continue;
    }

    if (pair in DIGRAPH_MAP) {
      result += DIGRAPH_MAP[pair];
      i += 1;
      continue;
    }

    if (char === 'ー') {
      const lastVowel = result.match(/[aeiou](?!.*[aeiou])/);
      if (lastVowel) result += lastVowel[0];
      continue;
    }

    result += ROMAJI_MAP[char] || char;
  }

  return result;
}

async function initializeTokenizer(): Promise<kuromoji.Tokenizer<kuromoji.IpadicFeatures>> {
  if (tokenizer) {
    return tokenizer;
  }

  return new Promise((resolve, reject) => {
    // Try multiple possible paths for kuromoji dictionary
    const possiblePaths = [
      path.join(__dirname, '../../node_modules/kuromoji/dict'),
      path.join(process.cwd(), 'node_modules/kuromoji/dict'),
      path.join(__dirname, '../../../node_modules/kuromoji/dict'),
    ];

    let dicPath = possiblePaths[0];
    for (const testPath of possiblePaths) {
      try {
        if (fs.existsSync(testPath)) {
          dicPath = testPath;
          break;
        }
      } catch (e) {
        // Continue to next path
      }
    }

    kuromoji.builder({ dicPath }).build((err: any, tokenizerInstance: any) => {
      if (err) {
        reject(err);
      } else {
        tokenizer = tokenizerInstance;
        resolve(tokenizerInstance);
      }
    });
  });
}

// Basic dictionary fallback for common words
const BASIC_DICTIONARY: Record<string, string> = {
  '私': 'I, me',
  'は': 'topic marker',
  'の': 'possessive particle',
  'に': 'to, at, in',
  'を': 'object particle',
  'が': 'subject particle',
  'で': 'at, by, with',
  'と': 'and, with',
  'から': 'from',
  'まで': 'until',
  'も': 'also, too',
  'へ': 'to, toward',
  'か': 'question particle',
  'よ': 'emphasis particle',
  'ね': 'confirmation particle',
  'な': 'prohibition particle',
  'です': 'is, am, are (polite)',
  'だ': 'is, am, are (casual)',
  'ます': 'polite verb ending',
  'た': 'past tense marker',
  'て': 'te-form',
  'する': 'to do',
  'なる': 'to become',
  'ある': 'to exist (inanimate)',
  'いる': 'to exist (animate), to be',
  '見る': 'to see, to watch',
  '食べる': 'to eat',
  '飲む': 'to drink',
  '行く': 'to go',
  '来る': 'to come',
  '言う': 'to say',
  '聞く': 'to hear, to listen, to ask',
  '読む': 'to read',
  '書く': 'to write',
  '名前': 'name',
  '田中': 'Tanaka (surname)',
  '毎朝': 'every morning',
  '七時': 'seven o\'clock',
  '起きる': 'to wake up, to get up',
  'それから': 'then, after that',
  '朝ごはん': 'breakfast',
  '本': 'book',
  'いくら': 'how much',
  '千円': '1000 yen',
  '今日': 'today',
  'いい': 'good',
  '天気': 'weather',
  '寿司': 'sushi',
  '好き': 'like, fond of',
  '日本料理': 'Japanese food',
  '美味しい': 'delicious',
  '図書館': 'library',
  '友達': 'friend',
  '一緒': 'together',
  '映画': 'movie',
  '明日': 'tomorrow',
  '学校': 'school',
  'コーヒー': 'coffee',
  '飲みたい': 'want to drink',
  '日本語': 'Japanese language',
  '勉強': 'study',
};

async function fetchWordMeaning(word: string, reading?: string, baseForm?: string): Promise<string> {
  // Skip punctuation/symbols to avoid noisy API calls and rate limits.
  if (/^[。、「」『』（）()\[\]！？!?…・,.]$/.test(word)) {
    return word;
  }

  // Check basic dictionary first
  if (BASIC_DICTIONARY[word]) {
    return BASIC_DICTIONARY[word];
  }

  if (baseForm && BASIC_DICTIONARY[baseForm]) {
    return BASIC_DICTIONARY[baseForm];
  }

  // Try with reading if available
  if (reading && BASIC_DICTIONARY[reading]) {
    return BASIC_DICTIONARY[reading];
  }

  // Try Jisho API with rate limiting
  try {
    // Add delay to avoid rate limiting
    const now = Date.now();
    const timeSinceLastCall = now - lastApiCallTime;
    if (timeSinceLastCall < API_CALL_DELAY) {
      await new Promise(resolve => setTimeout(resolve, API_CALL_DELAY - timeSinceLastCall));
    }
    lastApiCallTime = Date.now();

    const searchTerm = reading || word;
    const response = await axios.get(`https://jisho.org/api/v1/search/words`, {
      params: { keyword: searchTerm },
      timeout: 8000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    console.log(`Jisho API response for "${searchTerm}":`, JSON.stringify(response.data).substring(0, 200));

    if (response.data?.data && Array.isArray(response.data.data) && response.data.data.length > 0) {
      const firstResult = response.data.data[0];
      
      // Try multiple ways to get meanings
      let meanings: string[] = [];
      
      if (firstResult.senses && Array.isArray(firstResult.senses) && firstResult.senses.length > 0) {
        const firstSense = firstResult.senses[0];
        if (firstSense.english_definitions && Array.isArray(firstSense.english_definitions)) {
          meanings = firstSense.english_definitions;
        }
      }
      
      // Fallback: try japanese property
      if (meanings.length === 0 && firstResult.japanese) {
        const japanese = Array.isArray(firstResult.japanese) ? firstResult.japanese[0] : firstResult.japanese;
        if (japanese.word) {
          // If we found the word, try to get meaning from slug or other fields
          meanings = [japanese.word];
        }
      }

      if (meanings.length > 0) {
        const result = meanings.slice(0, 3).join(', ');
        console.log(`Found meaning for "${searchTerm}": ${result}`);
        return result;
      }
    } else {
      console.log(`No results from Jisho API for "${searchTerm}"`);
    }
  } catch (error: any) {
    console.error(`Error fetching meaning for "${word}" (reading: "${reading}"):`, error.message);
    if (error.response) {
      console.error(`Response status: ${error.response.status}, data:`, error.response.data);
    }
  }

  // Final fallback: return word itself if it's a particle or common character
  if (word.length === 1 && /[はがをのにでとからまでもへかよねな]/.test(word)) {
    return PARTICLE_EXPLANATIONS[word]?.split(' - ')[0] || word;
  }

  return `[${word}]`;
}

function isParticle(pos: string, word: string): boolean {
  return pos === '助詞' || PARTICLE_EXPLANATIONS.hasOwnProperty(word);
}

export async function analyzeJapaneseText(text: string): Promise<WordAnalysis[]> {
  try {
    const tokenizerInstance = await initializeTokenizer();
    const tokens = tokenizerInstance.tokenize(text) as Token[];

    const analyses: WordAnalysis[] = [];
    let currentPosition = 0;

    for (const token of tokens) {
      const word = token.surface_form;
      const reading = token.reading || token.pronunciation || '';
      const pos = token.pos;
      const isParticleWord = isParticle(pos, word);

      // For particles, use the explanation directly
      let meaning: string;
      if (isParticleWord && PARTICLE_EXPLANATIONS[word]) {
        meaning = PARTICLE_EXPLANATIONS[word].split(' - ')[0];
      } else {
        // Fetch meaning from dictionary/API for non-particles
        meaning = await fetchWordMeaning(word, reading, token.basic_form);
      }

      analyses.push({
        word,
        reading,
        romaji: toRomaji(reading),
        meaning,
        partOfSpeech: pos,
        isParticle: isParticleWord,
        particleExplanation: isParticleWord ? PARTICLE_EXPLANATIONS[word] : undefined,
        baseForm: token.basic_form || undefined,
        conjugatedForm: token.conjugated_form || undefined,
        conjugatedType: token.conjugated_type || undefined,
        position: currentPosition,
        length: word.length,
      });

      currentPosition += word.length;
    }

    return analyses;
  } catch (error) {
    console.error('Error analyzing Japanese text:', error);
    throw new Error('Failed to analyze Japanese text');
  }
}

export function getParticleExplanation(particle: string): string | undefined {
  return PARTICLE_EXPLANATIONS[particle];
}
