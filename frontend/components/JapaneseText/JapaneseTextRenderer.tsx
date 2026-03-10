'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WordAnalysis } from '@/lib/api';

interface JapaneseTextRendererProps {
  text: string;
  analysis: WordAnalysis[];
  onWordClick?: (word: WordAnalysis) => void;
}

export default function JapaneseTextRenderer({
  text,
  analysis,
  onWordClick,
}: JapaneseTextRendererProps) {
  const [selectedWord, setSelectedWord] = useState<WordAnalysis | null>(null);
  const [popoverPosition, setPopoverPosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const handleWordClick = (word: WordAnalysis, event: React.MouseEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPopoverPosition({
      x: rect.left + rect.width / 2,
      y: rect.top - 10,
    });
    setSelectedWord(word);
    onWordClick?.(word);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setSelectedWord(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Build segments from analysis
  const segments: Array<{ text: string; analysis?: WordAnalysis }> = [];
  let currentPos = 0;

  analysis.forEach((wordAnalysis) => {
    // Add text before this word if any
    if (wordAnalysis.position > currentPos) {
      segments.push({ text: text.slice(currentPos, wordAnalysis.position) });
    }
    // Add the word
    segments.push({ text: wordAnalysis.word, analysis: wordAnalysis });
    currentPos = wordAnalysis.position + wordAnalysis.length;
  });

  // Add remaining text
  if (currentPos < text.length) {
    segments.push({ text: text.slice(currentPos) });
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="japanese-text text-2xl leading-relaxed text-zinc-900">
        {segments.map((segment, index) => {
          if (!segment.analysis) {
            return <span key={index}>{segment.text}</span>;
          }

          const word = segment.analysis;
          const isSelected = selectedWord?.word === word.word && selectedWord?.position === word.position;

          return (
            <motion.span
              key={`${word.position}-${index}`}
              onClick={(e) => handleWordClick(word, e)}
              className={`inline-block cursor-pointer rounded px-1 py-0.5 transition-all duration-200 ${
                isSelected
                  ? 'bg-black/10 text-zinc-900'
                  : 'hover:bg-black/5 hover:text-zinc-900'
              } ${word.isParticle ? 'font-semibold text-zinc-700' : 'text-zinc-900'}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {segment.text}
            </motion.span>
          );
        })}
      </div>

      <AnimatePresence>
        {selectedWord && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed z-50 min-w-[250px] max-w-[400px] rounded-xl border border-white/20 bg-black/90 p-4 shadow-2xl backdrop-blur-lg"
            style={{
              left: `${popoverPosition.x}px`,
              top: `${popoverPosition.y}px`,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white japanese-text">
                  {selectedWord.word}
                </span>
                {selectedWord.isParticle && (
                  <span className="rounded-full border border-white/25 bg-white/10 px-2 py-1 text-xs text-zinc-200">
                    Particle
                  </span>
                )}
              </div>

              {selectedWord.reading && (
                <div className="text-sm text-zinc-300">
                  {selectedWord.reading}
                </div>
              )}

              {selectedWord.romaji && (
                <div className="text-sm text-zinc-400">
                  {selectedWord.romaji}
                </div>
              )}

              <div className="text-sm text-zinc-300">
                <span className="text-zinc-500">Part of speech: </span>
                {selectedWord.partOfSpeech}
              </div>

              <div className="border-t border-white/10 pt-2">
                <div className="text-white font-semibold mb-1">Meaning:</div>
                <div className="text-zinc-300">{selectedWord.meaning}</div>
              </div>

              {selectedWord.particleExplanation && (
                <div className="border-t border-white/10 pt-2">
                  <div className="mb-1 font-semibold text-zinc-100">Particle Explanation:</div>
                  <div className="text-sm text-zinc-300">{selectedWord.particleExplanation}</div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
