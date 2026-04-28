"use client";

import { useMemo, useState } from "react";
import { GREWord } from "@/types";

interface SynonymGridProps {
  words: GREWord[];
}

interface GridItem {
  label: string;
  pairId: string;
}

function buildGrid(words: GREWord[]): GridItem[] {
  const clusters = new Map<string, GREWord[]>();
  for (const word of words) {
    const existing = clusters.get(word.logic_cluster) ?? [];
    existing.push(word);
    clusters.set(word.logic_cluster, existing);
  }

  const selectedPairs = Array.from(clusters.values())
    .filter((group) => group.length >= 2)
    .slice(0, 3)
    .map((group) => group.slice(0, 2));

  return selectedPairs
    .flatMap((word) => [
      { label: word[0].word, pairId: word[0].logic_cluster },
      { label: word[1].word, pairId: word[0].logic_cluster },
    ])
    .sort(() => Math.random() - 0.5);
}

export function SynonymGrid({ words }: SynonymGridProps) {
  const grid = useMemo(() => buildGrid(words), [words]);
  const [selected, setSelected] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [message, setMessage] = useState("Find the synonym pairs.");

  const onSelect = (index: number) => {
    if (selected.includes(index) || matched.includes(grid[index].pairId)) {
      return;
    }

    const next = [...selected, index].slice(-2);
    setSelected(next);

    if (next.length < 2) {
      return;
    }

    const [a, b] = next;
    const isMatch = grid[a].pairId === grid[b].pairId;

    window.setTimeout(() => {
      if (isMatch) {
        setMatched((current) => [...current, grid[a].pairId]);
        setMessage(`Matched ${grid[a].label} with ${grid[b].label}.`);
      } else {
        setMessage("Not a match yet. Keep clustering by meaning.");
      }
      setSelected([]);
    }, 400);
  };

  return (
    <section className="panel p-6">
      <p className="text-sm uppercase tracking-[0.24em] text-ink/50">Logic Cluster Pairing</p>
      <h3 className="mt-2 font-display text-3xl">6-card cluster grid</h3>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {grid.map((item, index) => {
          const isSelected = selected.includes(index);
          const isMatched = matched.includes(item.pairId);

          return (
            <button
              key={`${item.pairId}-${item.label}`}
              type="button"
              onClick={() => onSelect(index)}
              className={`rounded-2xl border px-4 py-5 text-left transition ${
                isMatched
                  ? "border-sage bg-sage/20 text-ink"
                  : isSelected
                    ? "border-teal bg-teal/10"
                    : "border-ink/10 bg-white hover:border-coral hover:-translate-y-0.5"
              }`}
            >
              <p className="text-lg font-semibold">{item.label}</p>
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-6 text-sm text-ink/70">{message}</p>
    </section>
  );
}
