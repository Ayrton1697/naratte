'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ProgressiveAnalysis } from '@/lib/api';

interface ProgressivePhraseViewerProps {
  analysis: ProgressiveAnalysis;
}

export default function ProgressivePhraseViewer({ analysis }: ProgressivePhraseViewerProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [revealedPhrases, setRevealedPhrases] = useState<Set<string>>(new Set());

  // Sort phrases by level and position
  const sortedPhrases = [...analysis.phrases].sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    return a.startIndex - b.startIndex;
  });

  const totalSteps = sortedPhrases.length + 1; // +1 for final meaning

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      if (currentStep < sortedPhrases.length) {
        setRevealedPhrases(new Set([...revealedPhrases, sortedPhrases[currentStep].id]));
      }
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      if (currentStep <= sortedPhrases.length) {
        const newRevealed = new Set(revealedPhrases);
        newRevealed.delete(sortedPhrases[currentStep - 1].id);
        setRevealedPhrases(newRevealed);
      }
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setRevealedPhrases(new Set());
  };

  const getCurrentExplanation = () => {
    if (currentStep === 0) {
      return {
        title: 'Starting Point',
        content: 'Let\'s break down this Japanese sentence step by step, starting with individual words.',
        highlightedText: '',
      };
    }

    if (currentStep <= sortedPhrases.length) {
      const phrase = sortedPhrases[currentStep - 1];
      return {
        title: phrase.grammarPattern || `Phrase ${currentStep}`,
        content: phrase.explanation,
        highlightedText: phrase.japaneseText,
        meaning: phrase.meaning,
      };
    }

    return {
      title: 'Final Meaning',
      content: analysis.finalMeaning,
      highlightedText: analysis.text,
    };
  };

  const explanation = getCurrentExplanation();
  const currentPhrase = currentStep > 0 && currentStep <= sortedPhrases.length 
    ? sortedPhrases[currentStep - 1] 
    : null;

  return (
    <div className="space-y-6">
      {/* Japanese Text Display */}
      <div className="rounded-xl border border-black/10 bg-zinc-50 p-6">
        <div className="japanese-text text-2xl leading-relaxed text-zinc-900">
          {analysis.text.split('').map((char, index) => {
            let isHighlighted = false;
            let highlightColor = '';

            if (currentPhrase) {
              const phraseStart = currentPhrase.startIndex;
              const phraseEnd = currentPhrase.endIndex;
              if (index >= phraseStart && index < phraseEnd) {
                isHighlighted = true;
                highlightColor = currentPhrase.level === 1 
                  ? 'bg-black/10 text-zinc-900' 
                  : currentPhrase.level === 2
                  ? 'bg-black/[0.08] text-zinc-900'
                  : 'bg-black/5 text-zinc-700';
              }
            }

            // Highlight words in revealed phrases
            for (const phraseId of revealedPhrases) {
              const phrase = sortedPhrases.find(p => p.id === phraseId);
              if (phrase && index >= phrase.startIndex && index < phrase.endIndex) {
                isHighlighted = true;
                highlightColor = phrase.level === 1 
                  ? 'bg-black/[0.08] text-zinc-900' 
                  : phrase.level === 2
                  ? 'bg-black/5 text-zinc-800'
                  : 'bg-black/5 text-zinc-700';
              }
            }

            return (
              <span
                key={index}
                className={isHighlighted ? highlightColor : ''}
              >
                {char}
              </span>
            );
          })}
        </div>
      </div>

      {/* Explanation Card */}
      <motion.div
        key={currentStep}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="rounded-xl border border-black/10 bg-white p-6 backdrop-blur-lg"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-zinc-900">{explanation.title}</h3>
          <span className="text-sm text-zinc-600">
            Step {currentStep + 1} of {totalSteps}
          </span>
        </div>

        {currentPhrase && (
          <div className="mb-4 rounded-lg border border-black/10 bg-zinc-50 p-3">
            <div className="mb-1 text-sm text-zinc-600">Japanese:</div>
            <div className="text-lg japanese-text text-zinc-900">{currentPhrase.japaneseText}</div>
            {currentPhrase.meaning && (
              <>
                <div className="mb-1 mt-2 text-sm text-zinc-600">Meaning:</div>
                <div className="text-zinc-800">{currentPhrase.meaning}</div>
              </>
            )}
          </div>
        )}

        <div className="leading-relaxed text-zinc-800 space-y-1">
          {explanation.content.split('\n').map((line, idx) => {
            const trimmed = line.trim();
            if (!trimmed) {
              return <div key={idx} className="h-2" />;
            }

            // Bullet-style lines starting with "- "
            if (trimmed.startsWith('- ')) {
              const withoutDash = trimmed.slice(2);
              const [label, ...rest] = withoutDash.split(':');
              const restText = rest.join(':');

              return (
                <div key={idx} className="pl-4 text-sm">
                  <span className="font-semibold">{label.trim()}</span>
                  {restText && <span>{`:${restText}`}</span>}
                </div>
              );
            }

            return (
              <div key={idx} className="text-sm">
                {line}
              </div>
            );
          })}
        </div>

        {currentStep === totalSteps - 1 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 rounded-lg border border-black/10 bg-zinc-50 p-4"
          >
            <div className="mb-2 font-semibold text-zinc-900">Complete Translation:</div>
            <div className="text-zinc-900 text-lg">{analysis.finalMeaning}</div>
          </motion.div>
        )}
      </motion.div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-zinc-600">
          <span>Progress</span>
          <span>{Math.round(((currentStep + 1) / totalSteps) * 100)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="h-full bg-zinc-900"
          />
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex gap-4">
        <button
          onClick={handlePrevious}
          disabled={currentStep === 0}
          className="app-button-secondary flex-1"
        >
          Previous
        </button>
        {currentStep < totalSteps - 1 ? (
          <button
            onClick={handleNext}
            className="app-button-primary flex-1"
          >
            Next Step
          </button>
        ) : (
          <button
            onClick={handleReset}
            className="app-button-primary flex-1"
          >
            Start Over
          </button>
        )}
      </div>

      {/* Phrase List */}
      <div className="rounded-lg border border-black/10 bg-zinc-50 p-4">
        <div className="mb-3 text-sm font-semibold text-zinc-700">Phrase Breakdown:</div>
        <div className="space-y-2">
          {sortedPhrases.map((phrase, index) => {
            const isRevealed = revealedPhrases.has(phrase.id);
            const isCurrent = currentStep === index + 1;
            
            return (
              <div
                key={phrase.id}
                className={`p-2 rounded text-sm transition-all ${
                  isCurrent
                    ? 'border border-black/25 bg-black/5'
                    : isRevealed
                    ? 'border border-black/15 bg-black/[0.03]'
                    : 'border border-black/10 bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-zinc-900 japanese-text">{phrase.japaneseText}</span>
                  <span className="text-xs text-zinc-600">{phrase.grammarPattern}</span>
                </div>
                {isRevealed && (
                  <div className="mt-1 text-xs text-zinc-600 space-y-0.5">
                    {phrase.explanation.split('\n').map((line, idx) => {
                      const trimmed = line.trim();
                      if (!trimmed) {
                        return <div key={idx} className="h-1" />;
                      }

                      if (trimmed.startsWith('- ')) {
                        const withoutDash = trimmed.slice(2);
                        const [label, ...rest] = withoutDash.split(':');
                        const restText = rest.join(':');

                        return (
                          <div key={idx} className="pl-3">
                            <span className="font-semibold">{label.trim()}</span>
                            {restText && <span>{`:${restText}`}</span>}
                          </div>
                        );
                      }

                      return (
                        <div key={idx}>
                          {line}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
