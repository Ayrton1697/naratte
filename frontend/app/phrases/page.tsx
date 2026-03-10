'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { phrasesApi, ProgressiveAnalysis, type OllamaPhraseBreakdown } from '@/lib/api';
import ProgressivePhraseViewer from '@/components/ProgressiveExplanation/ProgressivePhraseViewer';
import OllamaBreakdownView from '@/components/OllamaBreakdownView';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function PhrasesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [analysis, setAnalysis] = useState<ProgressiveAnalysis | null>(null);
  const [ollamaBreakdown, setOllamaBreakdown] = useState<OllamaPhraseBreakdown | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    loadRandomPhrase();
  }, [user, router]);

  const loadRandomPhrase = async () => {
    console.log('[phrases] loadRandomPhrase start');
    setIsLoading(true);
    setError('');
    try {
      const result = await phrasesApi.getRandom();
      console.log('[phrases] getRandom OK', { hasOllama: !!result.ollamaBreakdown, hasProgressive: !!result.progressive });
      if (result.ollamaBreakdown) {
        setOllamaBreakdown(result.ollamaBreakdown);
        setAnalysis(null);
      } else {
        setOllamaBreakdown(null);
        if (result.progressive) setAnalysis(result.progressive);
      }
    } catch (err: any) {
      console.error('[phrases] getRandom error', err?.response?.data ?? err?.message ?? err);
      setError(err.response?.data?.error || 'Failed to load phrase');
    } finally {
      setIsLoading(false);
      console.log('[phrases] loadRandomPhrase done');
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="app-shell">
      <nav className="app-nav">
        <div className="app-container">
          <div className="flex justify-between items-center h-16">
            <Link href="/dashboard" className="text-2xl font-semibold tracking-tight text-zinc-900">
              Naratte
            </Link>
            <div className="flex gap-4">
              <Link
                href="/dashboard"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/analyzer"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Analyzer
              </Link>
              <Link
                href="/lessons"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Lessons
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 mb-2">Learn with Phrases</h1>
              <p className="text-zinc-600">
                Understand how Japanese sentences build meaning step by step
              </p>
            </div>
            <button
              onClick={loadRandomPhrase}
              disabled={isLoading}
              className="app-button-primary"
            >
              {isLoading ? 'Loading...' : 'New Phrase'}
            </button>
          </div>
        </motion.div>

        {error && (
          <div className="mb-6 rounded-xl border border-black/15 bg-zinc-100 px-4 py-3 text-zinc-800">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <div className="text-zinc-600">Loading phrase...</div>
          </div>
        ) : ollamaBreakdown ? (
          <OllamaBreakdownView breakdown={ollamaBreakdown} />
        ) : analysis ? (
          <ProgressivePhraseViewer analysis={analysis} />
        ) : (
          <div className="text-center py-12">
            <div className="text-zinc-600">Click "New Phrase" to start learning!</div>
          </div>
        )}
      </div>
    </div>
  );
}
