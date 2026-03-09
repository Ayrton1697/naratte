# Quick Setup Guide

## Prerequisites
- Node.js 18+ installed
- npm or yarn

## Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```bash
PORT=3001
JWT_SECRET=your-secret-key-change-this-in-production
DATABASE_PATH=./database/naratte.db
NODE_ENV=development
```

4. Initialize database:
```bash
npm run db:migrate
```

5. Start backend server:
```bash
npm run dev
```

Backend will run on `http://localhost:3001`

## Frontend Setup

1. Open a new terminal and navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env.local` file:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

4. Start frontend server:
```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## First Steps

1. Open `http://localhost:3000` in your browser
2. Register a new account
3. Navigate to the Analyzer page
4. Try pasting some Japanese text like: `こんにちは。私の名前は田中です。`
5. Click on words to see detailed explanations!

## Troubleshooting

### Backend Issues
- Make sure port 3001 is not in use
- Check that the database directory exists and is writable
- Verify kuromoji dictionary is installed (should be automatic with npm install)

### Frontend Issues
- Make sure port 3000 is not in use
- Verify backend is running before starting frontend
- Check browser console for API connection errors

### Japanese Text Analysis Issues
- Jisho API may have rate limits - wait a few seconds between requests
- Some words may not have meanings if they're very rare or proper nouns
- Kuromoji may take a moment to initialize on first use
