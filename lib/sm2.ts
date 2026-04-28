import { GREWord } from "@/types";

export function applySM2FromPrediction(
  word: GREWord,
  predictedKnown: boolean,
  corrected: boolean,
  masteryTarget: number = 3
): { word: GREWord; q: number } {
  // Convert prediction data to quality score q
  // predictedKnown = true AND corrected = false → q = 4
  // predictedKnown = true AND corrected = true → q = 2
  // predictedKnown = false → q = 1
  let q: number;
  if (!predictedKnown) {
    q = 1;
  } else if (corrected) {
    q = 2;
  } else {
    q = 4;
  }

  const next = structuredClone(word);
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);

  // SM-2 logic
  if (q < 3) {
    next.srs.repetition = 0;
    next.srs.interval = 1;
  } else {
    if (next.srs.repetition === 0) {
      next.srs.interval = 1;
    } else if (next.srs.repetition === 1) {
      next.srs.interval = 6;
    } else {
      next.srs.interval = Math.round(next.srs.interval * next.srs.easeFactor);
    }
    next.srs.repetition += 1;
  }

  // Update easeFactor
  next.srs.easeFactor = Math.max(
    1.3,
    next.srs.easeFactor + (0.1 - (5 - q) * 0.08),
  );

  // Set next due date
  const dueDateObj = new Date();
  dueDateObj.setDate(dueDateObj.getDate() + next.srs.interval);
  next.srs.dueDate = dueDateObj.toISOString().slice(0, 10);

  // Meta updates
  next.srs.seenCount += 1;
  next.srs.lastReviewed = now;
  next.srs.status = next.srs.repetition >= masteryTarget ? "mastered" : "learning";

  return { word: next, q };
}

export function isDueToday(word: GREWord): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return word.srs.dueDate <= today;
}
