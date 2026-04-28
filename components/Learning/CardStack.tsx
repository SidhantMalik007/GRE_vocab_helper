"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GREWord, ReviewGrade } from "@/types";
import { SwipeAction, SwipeableCard } from "@/components/Learning/SwipeableCard";

interface CardStackProps {
  words: GREWord[];
  dailyTarget: number;
  onReview: (wordId: string, grade: ReviewGrade) => void;
  completedCount: number;
}

function gradeFromAction(action: Exclude<SwipeAction, "later">): ReviewGrade {
  if (action === "mastered") {
    return "easy";
  }
  if (action === "neutral") {
    return "good";
  }
  return "hard";
}

export function CardStack({ words, dailyTarget, onReview, completedCount }: CardStackProps) {
  const [queue, setQueue] = useState<GREWord[]>(words);
  const [swipeHint, setSwipeHint] = useState<SwipeAction | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setQueue((current) => {
      const incomingIds = new Set(words.map((word) => word.id));
      const preserved = current.filter((word) => incomingIds.has(word.id));
      const preservedIds = new Set(preserved.map((word) => word.id));
      const additions = words.filter((word) => !preservedIds.has(word.id));
      return [...preserved, ...additions];
    });
  }, [words]);

  const activeWord = queue[0] ?? null;
  const completedSegments = Math.min(completedCount, dailyTarget);

  const handleAction = useCallback((action: SwipeAction) => {
    if (!activeWord || isTransitioning) {
      return;
    }

    setIsTransitioning(true);
    setSwipeHint(action);

    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
    }

    transitionTimeoutRef.current = window.setTimeout(() => {
      setQueue((current) => {
        const [first, ...rest] = current;
        if (!first) {
          return current;
        }

        if (action === "later") {
          return [...rest, first];
        }

        onReview(first.id, gradeFromAction(action));
        return rest;
      });
      setSwipeHint(null);
      setIsTransitioning(false);
      transitionTimeoutRef.current = null;
    }, 180);
  }, [activeWord, isTransitioning, onReview]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleAction("mastered");
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        handleAction("neutral");
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handleAction("hard");
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        handleAction("later");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleAction]);

  const segmentStates = useMemo(
    () =>
      Array.from({ length: dailyTarget }, (_, index) => ({
        id: index,
        active: index === completedSegments && Boolean(activeWord),
        done: index < completedSegments,
      })),
    [activeWord, completedSegments, dailyTarget],
  );

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-4">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${dailyTarget}, minmax(0, 1fr))` }}>
        {segmentStates.map((segment) => (
          <span
            key={segment.id}
            className={`h-1.5 rounded-full transition-all ${
              segment.done
                ? "bg-[#7cff8e] shadow-[0_0_18px_rgba(124,255,142,0.8)]"
                : segment.active
                  ? "bg-[#77abff] shadow-[0_0_18px_rgba(119,171,255,0.8)]"
                  : "bg-white/30"
            }`}
          />
        ))}
      </div>

      <SwipeableCard
        word={activeWord}
        motionKey={activeWord?.id ?? "done"}
        swipeHint={swipeHint}
        onSwipe={(action) => {
          handleAction(action);
        }}
      />

      <div className="grid gap-2 rounded-[1.5rem] border border-white/10 bg-white/70 p-3 text-sm text-ink/70 md:grid-cols-4">
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Right Arrow</p>
          <p className="mt-2 font-semibold text-positive">Mastered</p>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Up Arrow</p>
          <p className="mt-2 font-semibold text-neutral">Neutral</p>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Left Arrow</p>
          <p className="mt-2 font-semibold text-negative">Hard</p>
        </div>
        <div className="rounded-2xl bg-white px-3 py-2.5">
          <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Down Arrow</p>
          <p className="mt-2 font-semibold text-ink">Review Later</p>
        </div>
      </div>
    </div>
  );
}
