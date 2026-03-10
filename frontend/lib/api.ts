import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export interface User {
  id: number;
  email: string;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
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

export interface AnalyzeResponse {
  text: string;
  analysis: WordAnalysis[];
}

export interface SavedText {
  id: number;
  text: string;
  analysis: WordAnalysis[];
  created_at: string;
}

export interface Vocabulary {
  id: number;
  word: string;
  reading: string | null;
  meaning: string;
  example_sentence: string | null;
  created_at: string;
}

export interface Stats {
  vocabulary_count: number;
  saved_texts_count: number;
  recent_activity_count: number;
}

export interface PhraseGroup {
  id: string;
  startIndex: number;
  endIndex: number;
  words: WordAnalysis[];
  japaneseText: string;
  explanation: string;
  grammarPattern?: string;
  meaning: string;
  level: number;
}

export interface ProgressiveAnalysis {
  text: string;
  words: WordAnalysis[];
  phrases: PhraseGroup[];
  finalMeaning: string;
}

/** Structured breakdown from Ollama (tutor prompt: phrase, word breakdown, chunks, grammar) */
export interface WordBreakdownItem {
  word: string;
  romaji: string;
  meaning: string;
}

export interface PhrasalChunkItem {
  chunk: string;
  explanation: string;
}

export interface GrammarBlock {
  particles: string;
  tensesTerminations: string;
}

export interface OllamaPhraseBreakdown {
  phrase: string;
  romaji: string;
  translation: string;
  literalTranslation: string;
  wordBreakdown: WordBreakdownItem[];
  phrasalChunks: PhrasalChunkItem[];
  grammar: GrammarBlock;
  raw?: string;
}

export const authApi = {
  register: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', { email, password });
    return response.data;
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', { email, password });
    return response.data;
  },

  getMe: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },
};

export const textApi = {
  analyze: async (text: string, progressive?: boolean): Promise<AnalyzeResponse & { progressive?: ProgressiveAnalysis }> => {
    const response = await api.post<AnalyzeResponse & { progressive?: ProgressiveAnalysis }>('/text/analyze', { text, progressive });
    return response.data;
  },

  save: async (text: string, analysis: WordAnalysis[]): Promise<SavedText> => {
    const response = await api.post<SavedText>('/text/save', { text, analysis });
    return response.data;
  },

  getSaved: async (): Promise<SavedText[]> => {
    const response = await api.get<SavedText[]>('/text/saved');
    return response.data;
  },
};

export const progressApi = {
  getVocabulary: async (): Promise<Vocabulary[]> => {
    const response = await api.get<Vocabulary[]>('/progress/vocabulary');
    return response.data;
  },

  getSavedTexts: async (): Promise<SavedText[]> => {
    const response = await api.get<SavedText[]>('/progress/saved-texts');
    return response.data;
  },

  getStats: async (): Promise<Stats> => {
    const response = await api.get<Stats>('/progress/stats');
    return response.data;
  },
};

export const phrasesApi = {
  getRandom: async (): Promise<
    AnalyzeResponse & { progressive: ProgressiveAnalysis; ollamaBreakdown?: OllamaPhraseBreakdown }
  > => {
    const response = await api.get<
      AnalyzeResponse & { progressive: ProgressiveAnalysis; ollamaBreakdown?: OllamaPhraseBreakdown }
    >('/phrases/random', { timeout: 70_000 });
    return response.data;
  },
};

export default api;
