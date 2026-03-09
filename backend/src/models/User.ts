import db from '../services/database';

export interface User {
  id: number;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export class UserModel {
  static findByEmail(email: string): User | undefined {
    const stmt = db.getDb().prepare('SELECT * FROM users WHERE email = ?');
    return stmt.get(email) as User | undefined;
  }

  static findById(id: number): User | undefined {
    const stmt = db.getDb().prepare('SELECT * FROM users WHERE id = ?');
    return stmt.get(id) as User | undefined;
  }

  static create(email: string, passwordHash: string): User {
    const stmt = db.getDb().prepare(
      'INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING *'
    );
    return stmt.get(email, passwordHash) as User;
  }

  static updateTimestamp(id: number): void {
    const stmt = db.getDb().prepare(
      'UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    );
    stmt.run(id);
  }
}
