import { GREWord, Sentiment } from "@/types";
import { isDueToday } from "@/lib/sm2";

export function getDueWords(words: GREWord[], batchSize: number): GREWord[] {
  return words.filter(isDueToday).slice(0, batchSize);
}

export function sentimentLabel(sentiment: Sentiment) {
  if (sentiment === 1) {
    return "Positive";
  }
  if (sentiment === -1) {
    return "Negative";
  }
  return "Neutral";
}

export function sentimentGlyph(sentiment: Sentiment) {
  if (sentiment === 1) {
    return "+";
  }
  if (sentiment === -1) {
    return "-";
  }
  return "0";
}

export function sentimentColor(sentiment: Sentiment) {
  if (sentiment === 1) {
    return "#22c55e";
  }
  if (sentiment === -1) {
    return "#ef4444";
  }
  return "#3b82f6";
}

export function sentimentCardClass(sentiment: Sentiment) {
  if (sentiment === 1) {
    return "sentiment-positive";
  }
  if (sentiment === -1) {
    return "sentiment-negative";
  }
  return "sentiment-neutral";
}

export function masteryStats(words: GREWord[]) {
  const mastered = words.filter((word) => word.srs.status === "mastered").length;
  const learning = words.filter((word) => word.srs.status === "learning").length;
  const remaining = words.length - mastered;
  return {
    total: words.length,
    mastered,
    learning,
    remaining,
    completionRate: words.length ? Math.round((mastered / words.length) * 100) : 0,
  };
}

export function getSetWords(words: GREWord[], setId: number, wordsPerSet: number): GREWord[] {
  const start = (setId - 1) * wordsPerSet;
  const end = start + wordsPerSet;
  return words.slice(start, end);
}

export function estimateMinutesRemaining(remainingCount: number) {
  return Math.max(1, Math.ceil((remainingCount * 27) / 60));
}
