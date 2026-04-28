"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { AppSettings, GREWord, ReviewGrade, Sentiment, SetStats } from "@/types";
import {
  defaultSettings,
  loadSettings,
  loadWords,
  saveSettings,
  saveWords,
  loadSetStats,
  saveSetStats,
} from "@/lib/storage";
import { applySM2FromPrediction } from "@/lib/sm2";

interface AppContextValue {
  words: GREWord[];
  settings: AppSettings;
  setStats: Record<number, SetStats>;
  isHydrated: boolean;
  sessionCompletedIds: string[];
  updateSM2FromPrediction: (
    wordId: string,
    predictedKnown: boolean,
    corrected: boolean,
    meta: { dwellMs: number },
  ) => number;
  updateSentiment: (wordId: string, sentiment: Sentiment) => void;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  updateSetTimeStudied: (setId: number, dwellMs: number) => void;
  resetSession: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [words, setWords] = useState<GREWord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [setStats, setSetStats] = useState<Record<number, SetStats>>({});
  const [isHydrated, setIsHydrated] = useState(false);
  const [sessionCompletedIds, setSessionCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    setWords(loadWords());
    setSettings(loadSettings());
    setSetStats(loadSetStats());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    saveWords(words);
  }, [isHydrated, words]);

  useEffect(() => {
    if (!isHydrated) return;
    saveSettings(settings);
  }, [isHydrated, settings]);

  useEffect(() => {
    if (!isHydrated) return;
    saveSetStats(setStats);
  }, [isHydrated, setStats]);

  const value = useMemo<AppContextValue>(
    () => ({
      words,
      settings,
      setStats,
      isHydrated,
      sessionCompletedIds,
      updateSM2FromPrediction: (wordId, predictedKnown, corrected, meta) => {
        const word = words.find((w) => w.id === wordId);
        if (!word) return 0;

        const { word: updatedWord, q } = applySM2FromPrediction(
          word,
          predictedKnown,
          corrected,
          settings.masteryTarget,
        );

        setWords((current) =>
          current.map((w) => {
            if (w.id === wordId) {
              return {
                ...updatedWord,
                predictedKnown,
                corrected,
                dwellMs: meta.dwellMs,
              };
            }
            return w;
          }),
        );
        setSessionCompletedIds((current) =>
          current.includes(wordId) ? current : [...current, wordId],
        );
        return q;
      },
      updateSentiment: (wordId, sentiment) => {
        setWords((current) =>
          current.map((word) => (word.id === wordId ? { ...word, sentiment } : word)),
        );
      },
      updateSettings: (newSettings) => {
        setSettings((current) => ({ ...current, ...newSettings }));
      },
      updateSetTimeStudied: (setId, dwellMs) => {
        setSetStats((current) => {
          const currentStats = current[setId] || { timeStudiedMs: 0 };
          return {
            ...current,
            [setId]: {
              ...currentStats,
              timeStudiedMs: currentStats.timeStudiedMs + dwellMs,
            },
          };
        });
      },
      resetSession: () => {
        setSessionCompletedIds([]);
      },
    }),
    [isHydrated, sessionCompletedIds, settings, setStats, words],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within AppProvider");
  }
  return context;
}
