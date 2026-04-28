"use client";

import { GREWord } from "@/types";
import { sentimentCardClass, sentimentGlyph, sentimentLabel } from "@/lib/word-utils";

interface LogicCardProps {
  word: GREWord;
}

export function LogicCard({ word }: LogicCardProps) {
  return (
    <article
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[2rem] border-[3px] bg-white p-5 shadow-card md:p-6 ${sentimentCardClass(word.sentiment)}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.28em] text-ink/45">{word.logic_cluster}</p>
          <h2 className="mt-2 text-[1.9rem] font-bold tracking-tight text-ink md:text-[2.3rem]">{word.word}</h2>
          <p className="mt-1 text-sm leading-5 text-ink/55">{word.root}</p>
        </div>
        <span className="rounded-full border border-ink/10 bg-white px-4 py-2 text-sm font-semibold text-ink">
          {sentimentGlyph(word.sentiment)} {sentimentLabel(word.sentiment)}
        </span>
      </div>

      <div className="mt-4 rounded-[1.5rem] bg-[#fff7d9] p-4">
        <p className="text-xs uppercase tracking-[0.24em] text-ink/45">Silly Mnemonic</p>
        <p className="mt-2 text-base leading-7 text-ink">{word.mnemonic}</p>
      </div>

      <div className="mt-4">
        <p className="text-xs uppercase tracking-[0.24em] text-ink/45">Definition</p>
        <p className="mt-2 text-base leading-7 text-ink">{word.definition}</p>
      </div>

      <div className="mt-4 grid min-h-0 flex-1 gap-3 md:grid-cols-2">
        <div className="rounded-[1.5rem] bg-mist p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">General Usage</p>
          <p className="mt-2 text-sm leading-6 text-ink/80">{word.usage_general}</p>
        </div>
        <div className="rounded-[1.5rem] bg-[#eef5ff] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Tech Usage</p>
          <p className="mt-2 text-sm leading-6 text-ink/80">{word.usage_tech}</p>
        </div>
      </div>
    </article>
  );
}
