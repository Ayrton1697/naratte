'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { progressApi, Stats, SavedText } from '@/lib/api';
import { motion } from 'framer-motion';
import Link from 'next/link';
import JapaneseTextRenderer from '@/components/JapaneseText/JapaneseTextRenderer';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [savedTexts, setSavedTexts] = useState<SavedText[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }

    const fetchData = async () => {
      try {
        const [statsData, textsData] = await Promise.all([
          progressApi.getStats(),
          progressApi.getSavedTexts(),
        ]);
        setStats(statsData);
        setSavedTexts(textsData.slice(0, 5)); // Show only recent 5
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user, router]);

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
            <div className="flex gap-4 items-center">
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
              <button
                onClick={logout}
                className="app-button-secondary px-4 py-2"
              >
                Logout
              </button>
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
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900 mb-2">Dashboard</h1>
          <p className="text-zinc-600">Welcome back, {user.email}</p>
        </motion.div>

        {isLoading ? (
          <div className="text-center text-zinc-600">Loading...</div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="app-card"
              >
                <div className="text-zinc-600 text-sm mb-2 uppercase tracking-[0.1em]">Vocabulary Words</div>
                <div className="text-3xl font-bold text-zinc-900">{stats?.vocabulary_count || 0}</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="app-card"
              >
                <div className="text-zinc-600 text-sm mb-2 uppercase tracking-[0.1em]">Saved Texts</div>
                <div className="text-3xl font-bold text-zinc-900">{stats?.saved_texts_count || 0}</div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="app-card"
              >
                <div className="text-zinc-600 text-sm mb-2 uppercase tracking-[0.1em]">Recent Activity (7 Days)</div>
                <div className="text-3xl font-bold text-zinc-900">{stats?.recent_activity_count || 0}</div>
              </motion.div>
            </div>

            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-8"
            >
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 mb-4">Quick Actions</h2>
              <div className="flex gap-4">
                <Link
                  href="/analyzer"
                  className="app-button-primary"
                >
                  Analyze Text
                </Link>
              <Link
                href="/lessons"
                className="app-button-secondary"
              >
                View Lessons
              </Link>
              <Link
                href="/phrases"
                className="app-button-secondary"
              >
                Learn Phrases
              </Link>
              </div>
            </motion.div>

            {/* Recent Saved Texts */}
            {savedTexts.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 mb-4">Recent Saved Texts</h2>
                <div className="space-y-4">
                  {savedTexts.map((savedText) => (
                    <div
                      key={savedText.id}
                      className="app-card"
                    >
                      <div className="mb-4 rounded-xl border border-black/10 bg-zinc-50 p-4">
                        <JapaneseTextRenderer
                          text={savedText.text}
                          analysis={savedText.analysis}
                        />
                      </div>
                      <div className="text-sm text-zinc-600">
                        Saved on {new Date(savedText.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
