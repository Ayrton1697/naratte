import { Router, Response } from 'express';
import { analyzeJapaneseText } from '../services/japaneseParser';
import { analyzePhrases, ProgressiveAnalysis } from '../services/phraseAnalyzer';
import { SavedTextModel } from '../models/SavedText';
import { VocabularyModel } from '../models/Vocabulary';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Analyze Japanese text
router.post('/analyze', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { text, progressive } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const wordAnalysis = await analyzeJapaneseText(text.trim());
    
    // If progressive analysis is requested, include phrase analysis
    if (progressive) {
      const phraseAnalysis = analyzePhrases(wordAnalysis, text.trim());
      res.json({
        text,
        analysis: wordAnalysis,
        progressive: phraseAnalysis,
      });
    } else {
      res.json({
        text,
        analysis: wordAnalysis,
      });
    }
  } catch (error) {
    console.error('Text analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze text' });
  }
});

// Save analyzed text
router.post('/save', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { text, analysis } = req.body;

    if (!text || !analysis) {
      return res.status(400).json({ error: 'Text and analysis are required' });
    }

    const savedText = SavedTextModel.create(req.userId!, text, analysis);

    // Save vocabulary words
    for (const wordAnalysis of analysis) {
      if (!wordAnalysis.isParticle) {
        VocabularyModel.create(
          req.userId!,
          wordAnalysis.word,
          wordAnalysis.meaning,
          wordAnalysis.reading,
          text
        );
      }
    }

    res.status(201).json({
      id: savedText.id,
      text: savedText.japanese_text,
      created_at: savedText.created_at,
    });
  } catch (error) {
    console.error('Save text error:', error);
    res.status(500).json({ error: 'Failed to save text' });
  }
});

// Get saved texts
router.get('/saved', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const savedTexts = SavedTextModel.findByUserId(req.userId!);

    res.json(
      savedTexts.map((st) => ({
        id: st.id,
        text: st.japanese_text,
        analysis: JSON.parse(st.analysis_data),
        created_at: st.created_at,
      }))
    );
  } catch (error) {
    console.error('Get saved texts error:', error);
    res.status(500).json({ error: 'Failed to fetch saved texts' });
  }
});

export default router;
