import { Router, Response } from 'express';
import { analyzeJapaneseText } from '../services/japaneseParser';
import { analyzePhrases } from '../services/phraseAnalyzer';
import { getRandomPhraseFromOllama } from '../services/ollama';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

const FALLBACK_PHRASES = [
  'こんにちは。私の名前は田中です。',
  '私は毎朝七時に起きます。',
  'この本はいくらですか？',
  '今日はいい天気ですね。',
  '私は寿司が好きです。',
  '図書館で本を読みます。',
  '友達と一緒に映画を見ました。',
  '明日は学校に行きます。',
  'コーヒーを飲みたいです。',
  '日本語を勉強しています。',
];

// Get random Japanese phrases for learning (from Ollama when available)
router.get('/random', authenticateToken, async (req: AuthRequest, res: Response) => {
  console.log('[phrases] GET /random requested');
  try {
    let text: string;
    let ollamaBreakdown: Awaited<ReturnType<typeof getRandomPhraseFromOllama>> | undefined;

    try {
      console.log('[phrases] Calling Ollama for random phrase...');
      const result = await getRandomPhraseFromOllama();
      text = result?.phrase?.trim() ?? '';
      if (text) {
        ollamaBreakdown = result;
        console.log('[phrases] Ollama OK, phrase:', text.slice(0, 50));
      } else {
        console.warn('[phrases] Ollama returned empty phrase, using fallback');
        text = FALLBACK_PHRASES[Math.floor(Math.random() * FALLBACK_PHRASES.length)];
      }
    } catch (ollamaError) {
      console.warn('[phrases] Ollama unavailable, using fallback phrases:', ollamaError);
      text = FALLBACK_PHRASES[Math.floor(Math.random() * FALLBACK_PHRASES.length)];
    }

    if (!text || typeof text !== 'string') {
      text = FALLBACK_PHRASES[0];
    }

    console.log('[phrases] Analyzing text with kuromoji...');
    let wordAnalysis: Awaited<ReturnType<typeof analyzeJapaneseText>>;
    let phraseAnalysis: ReturnType<typeof analyzePhrases>;
    try {
      wordAnalysis = await analyzeJapaneseText(text);
      phraseAnalysis = analyzePhrases(wordAnalysis, text);
    } catch (analysisError) {
      console.error('[phrases] Analysis failed, using fallback:', analysisError);
      text = FALLBACK_PHRASES[Math.floor(Math.random() * FALLBACK_PHRASES.length)];
      wordAnalysis = await analyzeJapaneseText(text);
      phraseAnalysis = analyzePhrases(wordAnalysis, text);
    }
    console.log('[phrases] Sending response');

    res.json({
      text,
      analysis: wordAnalysis,
      progressive: phraseAnalysis,
      ...(ollamaBreakdown && { ollamaBreakdown }),
    });
  } catch (error) {
    console.error('[phrases] Random phrase error:', error);
    res.status(500).json({ error: 'Failed to get random phrase' });
  }
});

export default router;
