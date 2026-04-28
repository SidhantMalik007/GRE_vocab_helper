export type Sentiment = 1 | 0 | -1;

export interface WordSRS {
  lastReviewed: number | null;
  interval: number;
  easeFactor: number;
  repetition: number;
  status: "new" | "learning" | "mastered";
  dueDate: string;
  seenCount: number;
}

export interface GREWord {
  id: string;
  word: string;
  definition: string;
  sentiment: Sentiment;
  logic_cluster: string;
  usage_general: string;
  usage_tech: string;
  root: string;
  mnemonic: string;
  srs: WordSRS;
  predictedKnown?: boolean;
  corrected?: boolean;
  dwellMs?: number;
}

export interface AppSettings {
  wordsPerSet: number;
  batchSize: number;
  masteryTarget: number;
}

export interface SetStats {
  timeStudiedMs: number;
}

export type ReviewGrade = "again" | "hard" | "good" | "easy";

export interface SessionState {
  date: string;
  setId: number;
  queue: GREWord[];
  currentIndex: number;
  completedIds: string[];
  streaks: Record<string, number>;
}
