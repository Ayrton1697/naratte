# Naratte - Japanese Learning App

A modern, interactive Japanese learning application that helps users understand Japanese text by analyzing words, particles, and grammar.

## Features

- **Interactive Text Analysis**: Paste or type Japanese text and get detailed explanations for each word
- **Word Explanations**: Click on any word to see its reading, meaning, part of speech, and particle explanations
- **User Authentication**: Secure login system with SQLite database
- **Progress Tracking**: Save analyzed texts and track vocabulary
- **Pre-loaded Lessons**: Practice with curated Japanese texts
- **Modern UI**: Beautiful, responsive design with smooth animations

## Tech Stack

### Frontend
- Next.js 14+ (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion (animations)

### Backend
- Node.js
- Express.js
- TypeScript
- SQLite (better-sqlite3)
- JWT authentication
- Kuromoji.js (Japanese morphological analysis)
- Jisho API (word meanings)

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
PORT=3001
JWT_SECRET=your-secret-key-change-this-in-production
DATABASE_PATH=./database/naratte.db
NODE_ENV=development
```

4. Initialize the database:
```bash
npm run db:migrate
```

5. Start the development server:
```bash
npm run dev
```

The backend will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Usage

1. Register a new account or login
2. Navigate to the Analyzer page to paste Japanese text
3. Click on any word in the analyzed text to see detailed explanations
4. Save analyzed texts to track your progress
5. Explore pre-loaded lessons on the Lessons page
6. View your progress and statistics on the Dashboard

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (requires auth)

### Text Analysis
- `POST /api/text/analyze` - Analyze Japanese text (requires auth)
- `POST /api/text/save` - Save analyzed text (requires auth)
- `GET /api/text/saved` - Get saved texts (requires auth)

### Progress
- `GET /api/progress/vocabulary` - Get user vocabulary (requires auth)
- `GET /api/progress/saved-texts` - Get saved texts (requires auth)
- `GET /api/progress/stats` - Get statistics (requires auth)

## Database Schema

- **users**: User accounts with email and password hash
- **saved_texts**: Analyzed texts saved by users
- **vocabulary**: Vocabulary words extracted from analyzed texts
- **progress**: Learning progress tracking (future enhancement)

## Notes

- The app uses Jisho API for word meanings (free, no auth required)
- Kuromoji.js is used for morphological analysis
- Rate limiting may apply to Jisho API calls
- Consider implementing caching for frequently analyzed words

## License

ISC
