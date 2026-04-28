"use client";

import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { GREWord } from "@/types";
import { sentimentColor } from "@/lib/word-utils";

interface ReviewDrawerProps {
  words: GREWord[];
  open: boolean;
  onClose: () => void;
  onJumpToWord: (wordId: string) => void;
}

export function ReviewDrawer({ words, open, onClose, onJumpToWord }: ReviewDrawerProps) {
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  const expandedSet = useMemo(
    () => new Set(showAll ? words.map((word) => word.id) : expandedIds),
    [expandedIds, showAll, words],
  );

  if (!open) {
    return null;
  }

  const toggleWord = (wordId: string) => {
    if (showAll) {
      setShowAll(false);
      setExpandedIds(words.map((word) => word.id).filter((id) => id !== wordId));
      return;
    }

    setExpandedIds((current) =>
      current.includes(wordId) ? current.filter((id) => id !== wordId) : [...current, wordId],
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 p-4 backdrop-blur-sm sm:p-6">
      <div className="mx-auto flex max-h-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-card">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Review Batch</p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">All 30 words</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Expand individual chips or reveal everything at once for a final memorization pass.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
            aria-label="Close review batch"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Global Expand</p>
            <p className="mt-1 text-sm text-slate-600">Show full details for the entire batch.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAll((current) => !current);
              setExpandedIds([]);
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              showAll ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-900"
            }`}
          >
            {showAll ? "Collapse All" : "Global Expand"}
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {words.map((word) => {
              const expanded = expandedSet.has(word.id);

              return (
                <div
                  key={word.id}
                  className="rounded-[1.4rem] border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => toggleWord(word.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]"
                        style={{
                          borderColor: sentimentColor(word.sentiment),
                          color: sentimentColor(word.sentiment),
                          backgroundColor: `${sentimentColor(word.sentiment)}12`,
                        }}
                      >
                        {word.word}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.18em] text-slate-400">
                        {word.logic_cluster}
                      </span>
                    </div>
                    {!expanded && (
                      <p className="mt-3 text-sm text-slate-600">Click to reveal details and jump back to this card.</p>
                    )}
                  </button>

                  {expanded && (
                    <div className="mt-4 space-y-4">
                      <div className="rounded-2xl bg-[#fff7d9] p-4">
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Mnemonic</p>
                        <p className="mt-2 text-sm leading-6 text-slate-800">{word.mnemonic}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Definition</p>
                        <p className="mt-2 text-sm leading-6 text-slate-800">{word.definition}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Tech Usage</p>
                        <p className="mt-2 text-sm leading-6 text-slate-800">{word.usage_tech}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToWord(word.id);
                          onClose();
                        }}
                        className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
                      >
                        Jump to Card
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
