"use client";

import { useMemo, useState } from "react";
import { GREWord, Sentiment } from "@/types";

interface SentimentFlashProps {
  words: GREWord[];
}

export function SentimentFlash({ words }: SentimentFlashProps) {
  const cards = useMemo(() => words.slice(0, 5), [words]);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!cards.length) {
    return null;
  }

  const current = cards[index];

  const onGuess = (guess: Sentiment) => {
    setFeedback(guess === current.sentiment ? "Correct" : "Try again");
    setTimeout(() => {
      setFeedback(null);
      setIndex((value) => (value + 1) % cards.length);
    }, 700);
  };

  return (
    <section className="panel p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.24em] text-ink/50">Sentiment Flash</p>
          <h3 className="mt-2 font-display text-3xl">{current.word}</h3>
        </div>
        <span className="pill bg-coral/10">Under 2s instinct</span>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          { label: "+", value: 1 as Sentiment },
          { label: "0", value: 0 as Sentiment },
          { label: "-", value: -1 as Sentiment },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => onGuess(option.value)}
            className="rounded-2xl border border-ink/10 bg-white px-4 py-5 text-2xl font-semibold transition hover:-translate-y-0.5 hover:border-teal hover:text-teal"
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="mt-4 min-h-6 text-sm font-medium text-teal">{feedback}</p>
    </section>
  );
}
