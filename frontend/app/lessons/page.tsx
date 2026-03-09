'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { textApi, WordAnalysis } from '@/lib/api';
import JapaneseTextRenderer from '@/components/JapaneseText/JapaneseTextRenderer';
import { motion } from 'framer-motion';
import Link from 'next/link';

const LESSONS = [
  {
    id: 1,
    title: 'Basic Greetings',
    text: 'こんにちは。私の名前は田中です。よろしくお願いします。',
    description: 'Learn basic Japanese greetings and introductions',
  },
  {
    id: 2,
    title: 'Daily Activities',
    text: '私は毎朝七時に起きます。それから、朝ごはんを食べます。',
    description: 'Common daily activities and time expressions',
  },
  {
    id: 3,
    title: 'Shopping',
    text: 'この本はいくらですか？千円です。ありがとうございます。',
    description: 'Shopping phrases and numbers',
  },
  {
    id: 4,
    title: 'Weather',
    text: '今日はいい天気ですね。はい、とても暖かいです。',
    description: 'Talking about weather',
  },
  {
    id: 5,
    title: 'Food',
    text: '私は寿司が好きです。日本料理は美味しいですね。',
    description: 'Food preferences and expressions',
  },
];

export default function LessonsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedLesson, setSelectedLesson] = useState<typeof LESSONS[0] | null>(null);
  const [analysis, setAnalysis] = useState<WordAnalysis[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleLessonSelect = async (lesson: typeof LESSONS[0]) => {
    setSelectedLesson(lesson);
    setIsAnalyzing(true);
    setAnalysis([]);

    try {
      const result = await textApi.analyze(lesson.text);
      setAnalysis(result.analysis);
    } catch (error) {
      console.error('Failed to analyze lesson:', error);
    } finally {
      setIsAnalyzing(false);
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
                href="/analyzer"
                className="text-zinc-600 hover:text-zinc-900 transition-colors"
              >
                Analyzer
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

      <div className="app-container py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 mb-2">Lessons</h1>
          <p className="text-zinc-600">Practice with pre-loaded Japanese texts</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Lessons List */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 mb-4">Available Lessons</h2>
            {LESSONS.map((lesson, index) => (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => handleLessonSelect(lesson)}
                className={`app-card cursor-pointer transition-all ${
                  selectedLesson?.id === lesson.id
                    ? 'border-white/40 bg-white/10'
                    : 'hover:border-white/30 hover:bg-white/[0.08]'
                }`}
              >
                <h3 className="text-xl font-semibold text-zinc-900 mb-2">{lesson.title}</h3>
                <p className="text-zinc-600 text-sm mb-3">{lesson.description}</p>
                <div className="text-zinc-700 japanese-text">{lesson.text}</div>
              </motion.div>
            ))}
          </motion.div>

          {/* Analysis Display */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="app-card"
          >
            <h2 className="text-2xl font-semibold text-zinc-900 mb-4">
              {selectedLesson ? selectedLesson.title : 'Select a Lesson'}
            </h2>

            {isAnalyzing ? (
              <div className="text-center text-zinc-600 py-12">Analyzing...</div>
            ) : selectedLesson && analysis.length > 0 ? (
              <div className="rounded-xl border border-black/10 bg-zinc-50 p-6">
                <JapaneseTextRenderer
                  text={selectedLesson.text}
                  analysis={analysis}
                />
              </div>
            ) : selectedLesson ? (
              <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-black/10 bg-zinc-50 p-6">
                <p className="text-zinc-600">Click on a lesson to see the analysis</p>
              </div>
            ) : (
              <div className="flex min-h-[200px] items-center justify-center rounded-xl border border-black/10 bg-zinc-50 p-6">
                <p className="text-zinc-600">Select a lesson from the list</p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
