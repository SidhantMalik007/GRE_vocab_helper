"use client";

import { AnimatePresence, motion, PanInfo } from "framer-motion";
import { GREWord } from "@/types";
import { sentimentColor } from "@/lib/word-utils";
import { LogicCard } from "@/components/Learning/LogicCard";

export type SwipeAction = "mastered" | "neutral" | "hard" | "later";

interface SwipeableCardProps {
  word: GREWord | null;
  motionKey: string;
  swipeHint: SwipeAction | null;
  onSwipe: (action: SwipeAction) => void;
}

const actionAccent: Record<SwipeAction, string> = {
  mastered: "#22c55e",
  neutral: "#3b82f6",
  hard: "#ef4444",
  later: "#10212d",
};

function getActionFromOffset(offsetX: number, offsetY: number): SwipeAction | null {
  const horizontal = Math.abs(offsetX);
  const vertical = Math.abs(offsetY);
  const threshold = 110;

  if (horizontal < threshold && vertical < threshold) {
    return null;
  }

  if (horizontal >= vertical) {
    return offsetX > 0 ? "mastered" : "hard";
  }

  return offsetY < 0 ? "neutral" : "later";
}

export function SwipeableCard({ word, motionKey, swipeHint, onSwipe }: SwipeableCardProps) {
  if (!word) {
    return null;
  }

  const hintColor = swipeHint ? actionAccent[swipeHint] : sentimentColor(word.sentiment);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const action = getActionFromOffset(info.offset.x, info.offset.y);
    if (action) {
      onSwipe(action);
    }
  };

  return (
    <div className="relative h-full min-h-0">
      <div
        className="absolute inset-6 -z-10 rounded-[2.2rem] opacity-35 blur-3xl transition"
        style={{ backgroundColor: hintColor }}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={motionKey}
          drag
          dragElastic={0.15}
          dragConstraints={{ top: 0, right: 0, bottom: 0, left: 0 }}
          onDragEnd={handleDragEnd}
          initial={{ opacity: 0, scale: 0.97, y: 24 }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          exit={{
            opacity: 0,
            x:
              swipeHint === "mastered"
                ? 260
                : swipeHint === "hard"
                  ? -260
                  : 0,
            y:
              swipeHint === "neutral"
                ? -220
                : swipeHint === "later"
                  ? 220
                  : 0,
            rotate:
              swipeHint === "mastered"
                ? 7
                : swipeHint === "hard"
                  ? -7
                  : 0,
            transition: { duration: 0.22, ease: "easeOut" },
          }}
          whileDrag={{ scale: 1.02 }}
          className="h-full cursor-grab active:cursor-grabbing"
        >
          <LogicCard word={word} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
