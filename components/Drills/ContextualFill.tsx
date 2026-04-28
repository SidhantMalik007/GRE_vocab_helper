"use client";

import { useMemo, useState } from "react";
import { GREWord } from "@/types";
import { makeSentencePrompt } from "@/lib/word-utils";

interface ContextualFillProps {
  words: GREWord[];
}

export function ContextualFill({ words }: ContextualFillProps) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const items = useMemo(() => words.slice(0, 4), [words]);

  if (!items.length) {
    return null;
  }

  const current = items[index];
  const generalPrompt = makeSentencePrompt(current.usage_general, current.word);
  const techPrompt = makeSentencePrompt(current.usage_tech, current.word);

  const submit = () => {
    const isCorrect = answer.trim().toLowerCase() === current.word.toLowerCase();
    setMessage(isCorrect ? "Correct fill." : `Expected: ${current.word}`);
    setTimeout(() => {
      setAnswer("");
      setMessage(null);
      setIndex((value) => (value + 1) % items.length);
    }, 900);
  };

  return (
    <section className="panel p-6">
      <p className="text-sm uppercase tracking-[0.24em] text-ink/50">Contextual Fill</p>
      <h3 className="mt-2 font-display text-3xl">Meaning in motion</h3>
      <div className="mt-6 space-y-4 rounded-3xl bg-sand/50 p-5">
        <p className="leading-7 text-ink/80">{generalPrompt}</p>
        <p className="leading-7 text-ink/80">{techPrompt}</p>
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Type the missing word"
          className="min-w-0 flex-1 rounded-2xl border border-ink/10 bg-white px-4 py-3 outline-none transition focus:border-teal"
        />
        <button
          type="button"
          onClick={submit}
          className="rounded-2xl bg-coral px-5 py-3 font-semibold text-white transition hover:bg-ink"
        >
          Check
        </button>
      </div>
      <p className="mt-4 min-h-6 text-sm font-medium text-teal">{message}</p>
    </section>
  );
}
