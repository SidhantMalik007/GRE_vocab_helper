import { foundation30 } from "@/data/foundation30";
import { AppSettings, GREWord, SetStats } from "@/types";

const WORDS_KEY = "levo.words";
const SETTINGS_KEY = "levo.settings";
const SET_STATS_KEY = "levo.set_stats";

export const defaultSettings: AppSettings = {
  wordsPerSet: 30,
  batchSize: 30,
  masteryTarget: 3,
};

export function loadWords(): GREWord[] {
  if (typeof window === "undefined") {
    return foundation30;
  }

  const raw = window.localStorage.getItem(WORDS_KEY);
  if (!raw) {
    return foundation30;
  }

  try {
    const parsed = JSON.parse(raw) as GREWord[];
    
    // Create maps to preserve user's progress and custom sentiments
    const srsMap = new Map(parsed.map(w => [w.id, w.srs]));
    const sentimentMap = new Map(parsed.map(w => [w.id, w.sentiment]));

    const currentIso = new Date().toISOString().slice(0, 10);
    
    // Map strictly over the static dictionary (foundation30.ts) so it's the absolute source of truth
    const migrated = foundation30.map((word) => {
      const savedSrs = srsMap.get(word.id);
      const savedSentiment = sentimentMap.get(word.id);

      // Merge saved SRS securely, inserting defaults if fields are missing
      const srs = savedSrs ? {
        ...savedSrs,
        dueDate: savedSrs.dueDate || currentIso,
        seenCount: savedSrs.seenCount || 0,
        interval: savedSrs.interval === 0 ? 1 : savedSrs.interval,
      } : undefined;

      // Preserve the user's custom sentiment, or fallback to the file's default
      const resolvedSentiment = savedSentiment !== undefined ? savedSentiment : word.sentiment;

      const mergedWord = {
        ...word,
        sentiment: resolvedSentiment,
      };

      if (srs) {
        // @ts-ignore: We intentionally add SRS after omitting it in foundationSeed
        mergedWord.srs = srs;
      }
      
      return mergedWord as GREWord;
    });

    return migrated;
  } catch {
    return foundation30;
  }
}

export function saveWords(words: GREWord[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(WORDS_KEY, JSON.stringify(words));
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") {
    return defaultSettings;
  }

  const raw = window.localStorage.getItem(SETTINGS_KEY);
  if (!raw) {
    return defaultSettings;
  }

  try {
    const loaded = JSON.parse(raw) as Partial<AppSettings>;
    return { 
      ...defaultSettings, 
      ...loaded
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: AppSettings) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

const SESSION_STATE_KEY = "levo.session_state";

export function saveSessionState(state: any) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(SESSION_STATE_KEY, JSON.stringify(state));
}

export function loadSessionState(): any | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(SESSION_STATE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearSessionState() {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(SESSION_STATE_KEY);
}

export function saveSetStats(stats: Record<number, SetStats>) {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(SET_STATS_KEY, JSON.stringify(stats));
}

export function loadSetStats(): Record<number, SetStats> {
  if (typeof window === "undefined") {
    return {};
  }
  const raw = window.localStorage.getItem(SET_STATS_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
