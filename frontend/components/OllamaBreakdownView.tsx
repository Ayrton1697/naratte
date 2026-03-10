'use client';

import type { OllamaPhraseBreakdown } from '@/lib/api';

export default function OllamaBreakdownView({ breakdown }: { breakdown: OllamaPhraseBreakdown }) {
  const { phrase, romaji, translation, literalTranslation, wordBreakdown, phrasalChunks, grammar, raw } = breakdown;

  if (raw && !phrase) {
    return (
      <div className="rounded-xl border border-black/10 bg-white p-6 text-left">
        <pre className="whitespace-pre-wrap font-sans text-zinc-800 text-[15px] leading-relaxed">{raw}</pre>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. The Phrase (no translation yet) */}
      <section className="rounded-xl border border-black/10 bg-white p-6">
        <h2 className="text-lg font-semibold text-zinc-900 mb-3">1. The Phrase</h2>
        <div className="space-y-1 text-zinc-800">
          {phrase && <p><strong>Japanese:</strong> {phrase}</p>}
          {romaji && <p><strong>Romaji:</strong> {romaji}</p>}
        </div>
      </section>

      {/* 2. Single Word Breakdown */}
      {wordBreakdown?.length > 0 && (
        <section className="rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">2. Single Word Breakdown</h2>
          <ul className="space-y-1.5 text-zinc-800">
            {wordBreakdown.map((item, i) => (
              <li key={i}>
                <strong>{item.word}</strong> ({item.romaji}) — {item.meaning}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 3. Phrasal Chunks */}
      {phrasalChunks?.length > 0 && (
        <section className="rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">3. Phrasal Chunks</h2>
          <ul className="space-y-2 text-zinc-800">
            {phrasalChunks.map((item, i) => (
              <li key={i}>
                <strong>{item.chunk}:</strong> {item.explanation}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 4. Grammar */}
      {(grammar?.particles || grammar?.tensesTerminations) && (
        <section className="rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">4. Grammar, Particles & Terminations</h2>
          <div className="space-y-2 text-zinc-800">
            {grammar.particles && <p><strong>Particles:</strong> {grammar.particles}</p>}
            {grammar.tensesTerminations && <p><strong>Tenses & Terminations:</strong> {grammar.tensesTerminations}</p>}
          </div>
        </section>
      )}

      {/* 5. The Reveal: Translation */}
      {(literalTranslation || translation) && (
        <section className="rounded-xl border border-black/10 bg-white p-6">
          <h2 className="text-lg font-semibold text-zinc-900 mb-3">5. The Reveal: Translation</h2>
          <div className="space-y-1 text-zinc-800">
            {literalTranslation && <p><strong>Literal Translation:</strong> {literalTranslation}</p>}
            {translation && <p><strong>Natural Translation:</strong> {translation}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
