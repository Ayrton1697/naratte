import db from '../services/database';

export interface SavedText {
  id: number;
  user_id: number;
  japanese_text: string;
  analysis_data: string; // JSON string
  created_at: string;
}

export class SavedTextModel {
  static create(userId: number, japaneseText: string, analysisData: any): SavedText {
    const stmt = db.getDb().prepare(
      'INSERT INTO saved_texts (user_id, japanese_text, analysis_data) VALUES (?, ?, ?) RETURNING *'
    );
    return stmt.get(userId, japaneseText, JSON.stringify(analysisData)) as SavedText;
  }

  static findByUserId(userId: number): SavedText[] {
    const stmt = db.getDb().prepare(
      'SELECT * FROM saved_texts WHERE user_id = ? ORDER BY created_at DESC'
    );
    return stmt.all(userId) as SavedText[];
  }

  static findById(id: number, userId: number): SavedText | undefined {
    const stmt = db.getDb().prepare(
      'SELECT * FROM saved_texts WHERE id = ? AND user_id = ?'
    );
    return stmt.get(id, userId) as SavedText | undefined;
  }

  static delete(id: number, userId: number): boolean {
    const stmt = db.getDb().prepare('DELETE FROM saved_texts WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    return result.changes > 0;
  }
}
