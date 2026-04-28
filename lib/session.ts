import { GREWord } from "@/types";

export function buildSetSessionQueue(
  setWords: GREWord[],
  mode: "default" | "redo"
): GREWord[] {
  const today = new Date().toISOString().slice(0, 10);

  if (mode === "redo") {
    return [...setWords];
  }

  // Filter for words due today OR new words in this set
  return setWords.filter((w) => w.srs.seenCount === 0 || w.srs.dueDate <= today);
}

export function reinsertCardWithSpacers(
  queue: GREWord[],
  cardId: string,
  currentIndex: number,
  allWords: GREWord[],
  wordsPerSet: number,
  masteryStreak: number, // current streak BEFORE this answer's update (or after, depending on app logic)
  isCorrect: boolean
): GREWord[] {
  const card = queue.find((w) => w.id === cardId);
  if (!card) return queue;

  // 1. Calculate the required gap (offset)
  let gapPercent = 0.10; // Default reset gap (10%)
  let minGap = 2;

  if (isCorrect) {
    if (masteryStreak === 0) {
      gapPercent = 0.20; // 0 -> 1
      minGap = 2;
    } else if (masteryStreak === 1) {
      gapPercent = 0.40; // 1 -> 2
      minGap = 3;
    }
  }

  const calculatedGap = Math.ceil(wordsPerSet * gapPercent);
  const gap = Math.max(minGap, calculatedGap);

  // 2. Prepare the queue without the current card
  const withoutCard = queue.filter((w) => w.id !== cardId);
  const before = withoutCard.slice(0, currentIndex);
  const remaining = withoutCard.slice(currentIndex);

  // 3. Check if we need spacers
  let finalRemaining = [...remaining];
  if (remaining.length < gap) {
    const spacersNeeded = gap - remaining.length;
    
    // Find potential spacers (words not in current queue)
    const currentQueueIds = new Set(queue.map(w => w.id));
    const potentialSpacers = allWords.filter(w => !currentQueueIds.has(w.id));
    
    // Prioritize mastered words
    const masteredSpacers = potentialSpacers.filter(w => w.srs.status === 'mastered');
    const spacerPool = masteredSpacers.length >= spacersNeeded ? masteredSpacers : potentialSpacers;

    // Pick random spacers
    const pickedSpacers = [...spacerPool]
      .sort(() => Math.random() - 0.5)
      .slice(0, spacersNeeded)
      .map(w => ({ ...w, isSpacer: true } as GREWord)); // Mark as spacer for UI

    finalRemaining = [...finalRemaining, ...pickedSpacers];
  }

  // 4. Insert the card at the gap position
  // The gap is the number of cards BETWEEN appearances
  // So the card goes at index 'gap' in the finalRemaining array (0-indexed)
  const insertIndex = Math.min(gap, finalRemaining.length);
  finalRemaining.splice(insertIndex, 0, card);

  return [...before, ...finalRemaining];
}

/**
 * Extension of GREWord for session-only metadata
 */
export interface SessionWord extends GREWord {
  isSpacer?: boolean;
}
