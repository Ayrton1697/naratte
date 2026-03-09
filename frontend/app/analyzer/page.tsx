'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { textApi, WordAnalysis } from '@/lib/api';
import JapaneseTextRenderer from '@/components/JapaneseText/JapaneseTextRenderer';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function AnalyzerPage() {
  const [inputText, setInputText] = useState('');
  const [analysis, setAnalysis] = useState<WordAnalysis[]>([]);
  const [analyzedText, setAnalyzedText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useAuth();
  const router = useRouter();

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleAnalyze = async () => {
    if (!inputText.trim()) {
      setError('Please enter some Japanese text');
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setSuccess('');

    try {
      const result = await textApi.analyze(inputText.trim());
      setAnalysis(result.analysis);
      setAnalyzedText(result.text);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to analyze text');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!analyzedText || analysis.length === 0) {
      setError('No analysis to save');
      return;
    }

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      await textApi.save(analyzedText, analysis);
      setSuccess('Text saved successfully!');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save text');
    } finally {
      setIsSaving(false);
    }
  };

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
                href="/lessons"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Lessons
              </Link>
              <Link
                href="/phrases"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Phrases
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 mb-2">Text Analyzer</h1>
          <p className="text-zinc-600">Paste or type Japanese text to analyze</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="app-card"
          >
            <h2 className="text-xl font-semibold text-zinc-900 mb-4">Input Text</h2>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter Japanese text here..."
              className="app-input h-64 resize-none japanese-text text-lg"
            />
            <div className="mt-4 flex gap-4">
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="app-button-primary flex-1"
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze'}
              </button>
            </div>
          </motion.div>

          {/* Output Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="app-card"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-zinc-900">Analysis</h2>
              {analysis.length > 0 && (
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="app-button-secondary px-4 py-2 text-sm"
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              )}
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-black/15 bg-zinc-100 px-4 py-3 text-zinc-800">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 rounded-xl border border-black/15 bg-zinc-100 px-4 py-3 text-zinc-800">
                {success}
              </div>
            )}

            {analysis.length > 0 ? (
              <div className="min-h-[256px] rounded-xl border border-black/10 bg-zinc-50 p-6">
                <JapaneseTextRenderer
                  text={analyzedText}
                  analysis={analysis}
                />
              </div>
            ) : (
              <div className="flex min-h-[256px] items-center justify-center rounded-xl border border-black/10 bg-zinc-50 p-6">
                <p className="text-zinc-600">Analysis will appear here</p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
