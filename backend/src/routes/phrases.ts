import { Router, Response } from 'express';
import { analyzeJapaneseText } from '../services/japaneseParser';
import { analyzePhrases } from '../services/phraseAnalyzer';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Get random Japanese phrases for learning
router.get('/random', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const RANDOM_PHRASES = [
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
    
    const randomPhrase = RANDOM_PHRASES[Math.floor(Math.random() * RANDOM_PHRASES.length)];
    
    const wordAnalysis = await analyzeJapaneseText(randomPhrase);
    const phraseAnalysis = analyzePhrases(wordAnalysis, randomPhrase);
    
    res.json({
      text: randomPhrase,
      analysis: wordAnalysis,
      progressive: phraseAnalysis,
    });
  } catch (error) {
    console.error('Random phrase error:', error);
    res.status(500).json({ error: 'Failed to get random phrase' });
  }
});

export default router;
