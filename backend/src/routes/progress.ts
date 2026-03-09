import { Router, Response } from 'express';
import { VocabularyModel } from '../models/Vocabulary';
import { SavedTextModel } from '../models/SavedText';
import db from '../services/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// Get user vocabulary
router.get('/vocabulary', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const vocabulary = VocabularyModel.findByUserId(req.userId!);
    res.json(vocabulary);
  } catch (error) {
    console.error('Get vocabulary error:', error);
    res.status(500).json({ error: 'Failed to fetch vocabulary' });
  }
});

// Get saved texts
router.get('/saved-texts', authenticateToken, (req: AuthRequest, res: Response) => {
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

// Get statistics
router.get('/stats', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    // Get vocabulary count
    const vocabStmt = db.getDb().prepare('SELECT COUNT(*) as count FROM vocabulary WHERE user_id = ?');
    const vocabCount = (vocabStmt.get(userId) as { count: number }).count;

    // Get saved texts count
    const textsStmt = db.getDb().prepare('SELECT COUNT(*) as count FROM saved_texts WHERE user_id = ?');
    const textsCount = (textsStmt.get(userId) as { count: number }).count;

    // Get recent activity (last 7 days)
    const recentStmt = db.getDb().prepare(
      "SELECT COUNT(*) as count FROM saved_texts WHERE user_id = ? AND created_at >= datetime('now', '-7 days')"
    );
    const recentCount = (recentStmt.get(userId) as { count: number }).count;

    res.json({
      vocabulary_count: vocabCount,
      saved_texts_count: textsCount,
      recent_activity_count: recentCount,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;
