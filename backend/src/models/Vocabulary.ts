import db from '../services/database';

export interface Vocabulary {
  id: number;
  user_id: number;
  word: string;
  reading: string | null;
  meaning: string;
  example_sentence: string | null;
  created_at: string;
}

export class VocabularyModel {
  static create(
    userId: number,
    word: string,
    meaning: string,
    reading?: string,
    exampleSentence?: string
  ): Vocabulary {
    // Check if word already exists
    const existing = this.findByWord(userId, word, reading);
    if (existing) {
      return existing;
    }

    // Insert new word
    const stmt = db.getDb().prepare(
      'INSERT INTO vocabulary (user_id, word, reading, meaning, example_sentence) VALUES (?, ?, ?, ?, ?) RETURNING *'
    );
    return stmt.get(userId, word, reading || null, meaning, exampleSentence || null) as Vocabulary;
  }

  static createForce(
    userId: number,
    word: string,
    meaning: string,
    reading?: string,
    exampleSentence?: string
  ): Vocabulary {
    const stmt = db.getDb().prepare(
      'INSERT INTO vocabulary (user_id, word, reading, meaning, example_sentence) VALUES (?, ?, ?, ?, ?) RETURNING *'
    );
    return stmt.get(userId, word, reading || null, meaning, exampleSentence || null) as Vocabulary;
  }

  static findByUserId(userId: number): Vocabulary[] {
    const stmt = db.getDb().prepare(
      'SELECT * FROM vocabulary WHERE user_id = ? ORDER BY created_at DESC'
    );
    return stmt.all(userId) as Vocabulary[];
  }

  static findByWord(userId: number, word: string, reading?: string): Vocabulary | undefined {
    const stmt = db.getDb().prepare(
      'SELECT * FROM vocabulary WHERE user_id = ? AND word = ? AND (reading = ? OR reading IS NULL)'
    );
    return stmt.get(userId, word, reading || null) as Vocabulary | undefined;
  }
}
