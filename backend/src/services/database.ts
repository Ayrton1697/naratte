import Database from 'better-sqlite3';
import * as path from 'path';

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database/naratte.db');

class DatabaseService {
  private db: Database.Database;

  constructor() {
    this.db = new Database(dbPath);
    this.db.pragma('foreign_keys = ON');
  }

  getDb(): Database.Database {
    return this.db;
  }

  close(): void {
    this.db.close();
  }
}

export default new DatabaseService();
