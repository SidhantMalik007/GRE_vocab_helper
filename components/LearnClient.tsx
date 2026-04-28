"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, LibraryBig } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AppSettings, GREWord, ReviewGrade, Sentiment } from "@/types";
import { ReviewDrawer } from "@/components/Learning/ReviewDrawer";
import { useAppContext } from "@/context/AppContext";
import { sentimentColor, sentimentLabel, getSetWords } from "@/lib/word-utils";
import { buildSetSessionQueue, reinsertCardWithSpacers, SessionWord } from "@/lib/session";
import { loadSessionState, saveSessionState, clearSessionState } from "@/lib/storage";
import { SessionState } from "@/types";

type MoveDirection = "right" | "left";
type CardPhase = "front" | "revealed";
type PredictionAnimation = "knew" | "unknown" | null;

interface SessionLogEntry {
  date: string;
  totalActiveMs: number;
}

const SESSION_ELAPSED_KEY = "levo_session_elapsed_ms";
const SESSION_LOG_KEY = "levo_session_log";
const SESSION_TIMER_DATE_KEY = "levo_session_timer_date";
const SESSION_TIMER_COMPLETE_KEY = "levo_session_timer_complete";

function cardVariants(direction: MoveDirection | null) {
  return {
    initial: { x: direction === "left" ? "100%" : "100%" },
    animate: { x: 0, transition: { duration: 0.18, ease: "easeOut" as const } },
    exit: {
      x: "-100%",
      transition: { duration: 0.18, ease: "easeIn" as const },
    },
  };
}

function splitRoot(root: string) {
  const normalized = root.replace(/^Root:\s*/i, "");
  const parts = normalized.split("+").map((part) => part.trim()).filter(Boolean);
  const first = parts[0] ?? "";
  const second = parts[1] ?? "";

  const parse = (value: string) => {
    const match = value.match(/^([^()]+)(?:\(([^)]+)\))?/);
    return {
      token: match?.[1]?.trim() ?? value,
      meaning: match?.[2]?.trim() ?? "",
    };
  };

  return {
    first: parse(first),
    second: parse(second),
  };
}

function toneTheme(sentiment: number) {
  if (sentiment === 1) {
    return {
      border: "#97C459",
      pillBackground: "#EAF3DE",
      pillText: "#3B6D11",
    };
  }

  if (sentiment === -1) {
    return {
      border: "#F09595",
      pillBackground: "#FCEBEB",
      pillText: "#A32D2D",
    };
  }

  return {
    border: "#85B7EB",
    pillBackground: "#E6F1FB",
    pillText: "#185FA5",
  };
}

function formatLogicCluster(cluster: string) {
  return cluster
    .toLowerCase()
    .split("_")
    .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : part))
    .join(" ");
}

function partOfSpeechLabel(word: string) {
  const lookup: Record<string, string> = {
    Abate: "Verb",
    Abdicate: "Verb",
    Aberrant: "Adjective",
    Abeyance: "Noun",
    Abject: "Adjective",
    Abjure: "Verb",
    Abscission: "Noun",
    Abscond: "Verb",
    Abstemious: "Adjective",
    Abstinence: "Noun",
    Abysmal: "Adjective",
    Accretion: "Noun",
    Accrue: "Verb",
    Adamant: "Adjective",
    Adjunct: "Noun",
    Admonish: "Verb",
    Adulterate: "Verb",
    Aesthetic: "Adjective",
    Affected: "Adjective",
    Affinity: "Noun",
    Aggrandize: "Verb",
    Aggregate: "Noun",
    Alacrity: "Noun",
    Alchemy: "Noun",
    Allay: "Verb",
    Alleviate: "Verb",
    Alloy: "Noun",
    Allure: "Noun",
    Amalgamate: "Verb",
    Ambiguous: "Adjective",
  };

  return lookup[word] ?? "Word";
}

function formatTimer(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function loadSessionLog() {
  if (typeof window === "undefined") {
    return [] as SessionLogEntry[];
  }

  try {
    const raw = window.localStorage.getItem(SESSION_LOG_KEY);
    return raw ? (JSON.parse(raw) as SessionLogEntry[]) : [];
  } catch {
    return [];
  }
}

function saveSessionLog(entries: SessionLogEntry[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(SESSION_LOG_KEY, JSON.stringify(entries));
}

function resetCardState(
  setCardPhase: (p: CardPhase) => void,
  setPredictedKnown: (k: boolean | null) => void,
  setPredictionAnimation: (a: PredictionAnimation) => void,
  setCorrected: (c: boolean) => void,
  setCorrectionVisible: (v: boolean) => void,
  setRevealTimestamp: (t: number | null) => void,
) {
  setCardPhase("front");
  setPredictedKnown(null);
  setPredictionAnimation(null);
  setCorrected(false);
  setCorrectionVisible(false);
  setRevealTimestamp(null);
}

export function LearnClient({ setId, mode }: { setId: number; mode: "default" | "redo" }) {
  const { words, settings, isHydrated, updateSM2FromPrediction, updateSetTimeStudied } = useAppContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionQueue, setSessionQueue] = useState<SessionWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedInSessionIds, setCompletedInSessionIds] = useState<string[]>([]);
  const [sessionStreak, setSessionStreak] = useState<Record<string, number>>({});
  const [reinsertCount, setReinsertCount] = useState<Record<string, number>>({});
  const [moveDirection, setMoveDirection] = useState<MoveDirection | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isSessionLoaded, setIsSessionLoaded] = useState(false);
  const [cardPhase, setCardPhase] = useState<CardPhase>("front");
  const [predictedKnown, setPredictedKnown] = useState<boolean | null>(null);
  const [predictionAnimation, setPredictionAnimation] = useState<PredictionAnimation>(null);
  const [corrected, setCorrected] = useState(false);
  const [correctionVisible, setCorrectionVisible] = useState(false);
  const [revealTimestamp, setRevealTimestamp] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [autoPaused, setAutoPaused] = useState(false);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const activePillRef = useRef<HTMLButtonElement | null>(null);
  const transitionTimeoutRef = useRef<number | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);
  const correctionTimeoutRef = useRef<number | null>(null);
  const timerStartedRef = useRef(false);
  const timerStartRef = useRef<number | null>(null);
  const lastPersistRef = useRef(0);
  const lastInteractionRef = useRef(Date.now());
  const sessionLoggedRef = useRef(false);

  const today = todayIso();

  useEffect(() => {
    if (isHydrated && !isSessionLoaded) {
      const today = todayIso();
      const saved = loadSessionState() as SessionState | null;

      if (saved && saved.date === today && saved.setId === setId && saved.queue.length > 0) {
        // Hydrate session queue against fresh words to ensure definitions/text are up-to-date
        const freshQueue = saved.queue.map((savedWord: SessionWord) => {
          const freshWord = words.find((w) => w.id === savedWord.id);
          return freshWord ? { ...freshWord, isSpacer: savedWord.isSpacer } as SessionWord : savedWord;
        });
        setSessionQueue(freshQueue);
        setCurrentIndex(saved.currentIndex);
        setCompletedInSessionIds(saved.completedIds);
        setSessionStreak(saved.streaks);
      } else {
        const setWords = getSetWords(words, setId, settings.wordsPerSet);
        const queue = buildSetSessionQueue(setWords, mode);
        setSessionQueue(queue);
        setCurrentIndex(0);
        setCompletedInSessionIds([]);
        setSessionStreak({});
      }
      setIsSessionLoaded(true);
    }
  }, [isHydrated, isSessionLoaded, words, settings.wordsPerSet, setId, mode]);

  useEffect(() => {
    setIsSessionLoaded(false);
  }, [setId, mode]);

  useEffect(() => {
    if (isSessionLoaded && sessionQueue.length > 0) {
      saveSessionState({
        date: todayIso(),
        setId,
        queue: sessionQueue,
        currentIndex,
        completedIds: completedInSessionIds,
        streaks: sessionStreak,
      });
    }
  }, [isSessionLoaded, sessionQueue, currentIndex, completedInSessionIds, sessionStreak, setId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const savedDate = window.localStorage.getItem(SESSION_TIMER_DATE_KEY);
    const savedComplete = window.localStorage.getItem(SESSION_TIMER_COMPLETE_KEY) === "true";
    const savedElapsedRaw = window.localStorage.getItem(SESSION_ELAPSED_KEY);
    const savedElapsed = savedElapsedRaw ? Number(savedElapsedRaw) : 0;

    if (savedDate === today && !savedComplete && Number.isFinite(savedElapsed) && savedElapsed > 0) {
      setElapsedMs(savedElapsed);
      lastPersistRef.current = savedElapsed;
    } else {
      setElapsedMs(0);
      lastPersistRef.current = 0;
      window.localStorage.setItem(SESSION_ELAPSED_KEY, "0");
      window.localStorage.setItem(SESSION_TIMER_DATE_KEY, today);
      window.localStorage.setItem(SESSION_TIMER_COMPLETE_KEY, "false");
    }
  }, [today]);

  const activeWord = sessionQueue[currentIndex] ?? null;
  const rootBreakdown = activeWord ? splitRoot(activeWord.root) : null;
  const activeTone = activeWord ? toneTheme(activeWord.sentiment) : null;
  const isPaused = manualPaused || autoPaused;
  const wellExposedCount = useMemo(() => words.filter(w => w.srs.repetition >= 2).length, [words]);

  const markCompleted = (wordId: string) => {
    setCompletedInSessionIds((current) => (current.includes(wordId) ? current : [...current, wordId]));
  };

  const clearPendingTransition = () => {
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    setIsTransitioning(false);
  };

  const handleJumpToWord = (wordId: string) => {
    const nextIndex = sessionQueue.findIndex((word) => word.id === wordId);
    if (nextIndex === -1) {
      return;
    }
    clearPendingTransition();
    setMoveDirection(nextIndex >= currentIndex ? "right" : "left");
    setCurrentIndex(nextIndex);
  };

  const goToIndex = (nextIndex: number, direction: MoveDirection) => {
    if (!activeWord || isTransitioning || nextIndex < 0 || nextIndex > sessionQueue.length) {
      return;
    }
    setIsTransitioning(true);
    setMoveDirection(direction);
    transitionTimeoutRef.current = window.setTimeout(() => {
      setCurrentIndex(nextIndex);
      setIsTransitioning(false);
      transitionTimeoutRef.current = null;
    }, 180);
  };

  const handleNext = () => {
    if (!activeWord || cardPhase !== "revealed") {
      return;
    }

    // If it's a spacer card, we don't update mastery or SM-2
    // We just move on.
    if ((activeWord as SessionWord).isSpacer) {
      goToIndex(currentIndex + 1, "right");
      return;
    }

    const advanceTimestamp = Date.now();
    const dwellMs = revealTimestamp ? Math.max(0, advanceTimestamp - revealTimestamp) : 0;
    
    const q = updateSM2FromPrediction(activeWord.id, !!predictedKnown, corrected, {
      dwellMs,
    });

    const isCorrect = q >= 3;
    const currentStreak = sessionStreak[activeWord.id] || 0;
    let reinserted = false;
    
    // Normal card logic
    if (isCorrect) {
      updateSetTimeStudied(setId, dwellMs);
      const nextStreak = currentStreak + 1;
      setSessionStreak(prev => ({ ...prev, [activeWord.id]: nextStreak }));
      
      if (nextStreak < settings.masteryTarget) {
        // Not mastered yet, re-insert with spacers if needed
        const newQueue = reinsertCardWithSpacers(
          sessionQueue, 
          activeWord.id, 
          currentIndex,
          words,
          settings.wordsPerSet,
          currentStreak,
          true
        );
        setIsTransitioning(true);
        setMoveDirection("right");
        transitionTimeoutRef.current = window.setTimeout(() => {
          setSessionQueue(newQueue);
          resetCardState(
            setCardPhase,
            setPredictedKnown,
            setPredictionAnimation,
            setCorrected,
            setCorrectionVisible,
            setRevealTimestamp,
          );
          setIsTransitioning(false);
          transitionTimeoutRef.current = null;
        }, 180);
        reinserted = true;
      } else {
        // Success! Hit the target streak
        markCompleted(activeWord.id);
      }
    } 
    // Failure Case
    else {
      updateSetTimeStudied(setId, dwellMs);
      setSessionStreak(prev => ({ ...prev, [activeWord.id]: 0 }));
      const newQueue = reinsertCardWithSpacers(
        sessionQueue, 
        activeWord.id, 
        currentIndex,
        words,
        settings.wordsPerSet,
        currentStreak,
        false
      );
      setIsTransitioning(true);
      setMoveDirection("right");
      transitionTimeoutRef.current = window.setTimeout(() => {
        setSessionQueue(newQueue);
        resetCardState(
          setCardPhase,
          setPredictedKnown,
          setPredictionAnimation,
          setCorrected,
          setCorrectionVisible,
          setRevealTimestamp,
        );
        setIsTransitioning(false);
        transitionTimeoutRef.current = null;
      }, 180);
      reinserted = true;
    }

    if (!reinserted) {
      goToIndex(currentIndex + 1, "right");
    }
  };

  const handlePrevious = () => {
    if (currentIndex <= 0) {
      return;
    }
    goToIndex(currentIndex - 1, "left");
  };

  const revealCard = (knowsIt: boolean) => {
    if (!activeWord || cardPhase !== "front" || revealTimeoutRef.current !== null) {
      return;
    }

    setPredictedKnown(knowsIt);
    setPredictionAnimation(knowsIt ? "knew" : "unknown");

    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
    }

    revealTimeoutRef.current = window.setTimeout(() => {
      setCardPhase("revealed");
      setPredictionAnimation(null);
      setRevealTimestamp(Date.now());
      if (knowsIt) {
        setCorrectionVisible(true);
        if (correctionTimeoutRef.current !== null) {
          window.clearTimeout(correctionTimeoutRef.current);
        }
        correctionTimeoutRef.current = window.setTimeout(() => {
          setCorrectionVisible(false);
          correctionTimeoutRef.current = null;
        }, 3000);
      }
      revealTimeoutRef.current = null;
    }, 300);
  };

  const handleCorrection = () => {
    if (!correctionVisible) {
      return;
    }
    setPredictedKnown(false);
    setCorrected(true);
    setCorrectionVisible(false);
    if (correctionTimeoutRef.current !== null) {
      window.clearTimeout(correctionTimeoutRef.current);
      correctionTimeoutRef.current = null;
    }
  };

  const toggleTimerPause = () => {
    if (!timerStartedRef.current) {
      return;
    }

    lastInteractionRef.current = Date.now();
    if (manualPaused) {
      setManualPaused(false);
      setAutoPaused(false);
      return;
    }

    setManualPaused(true);
    setAutoPaused(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) {
        return;
      }

      if (cardPhase === "front" && event.key === "ArrowUp") {
        event.preventDefault();
        revealCard(true);
      } else if (cardPhase === "front" && event.key === "ArrowDown") {
        event.preventDefault();
        revealCard(false);
      } else if (cardPhase === "revealed" && correctionVisible && event.key === "ArrowDown") {
        event.preventDefault();
        handleCorrection();
      } else if (cardPhase === "revealed" && (event.key === "ArrowRight" || event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeWord, cardPhase, correctionVisible, currentIndex, isTransitioning, sessionQueue]);

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
      }
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
      }
      if (correctionTimeoutRef.current !== null) {
        window.clearTimeout(correctionTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!activePillRef.current || !timelineRef.current) {
      return;
    }

    const pill = activePillRef.current;
    const container = timelineRef.current;
    const pillLeft = pill.offsetLeft;
    const pillRight = pillLeft + pill.offsetWidth;
    const visibleLeft = container.scrollLeft;
    const visibleRight = visibleLeft + container.clientWidth;

    if (pillLeft < visibleLeft || pillRight > visibleRight) {
      pill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [activeWord?.id]);

  useEffect(() => {
    if (revealTimeoutRef.current !== null) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    if (correctionTimeoutRef.current !== null) {
      window.clearTimeout(correctionTimeoutRef.current);
      correctionTimeoutRef.current = null;
    }
    setCardPhase("front");
    setPredictedKnown(null);
    setPredictionAnimation(null);
    setCorrected(false);
    setCorrectionVisible(false);
    setRevealTimestamp(null);
  }, [activeWord?.id]);

  useEffect(() => {
    if (!activeWord || timerStartedRef.current) {
      return;
    }

    timerStartedRef.current = true;
    timerStartRef.current = Date.now();
    lastInteractionRef.current = Date.now();
    setManualPaused(false);
    setAutoPaused(false);
  }, [activeWord]);

  useEffect(() => {
    if (!timerStartedRef.current || !activeWord || manualPaused || autoPaused) {
      return;
    }

    if (timerStartRef.current === null) {
      timerStartRef.current = Date.now();
    }

    const interval = window.setInterval(() => {
      const base = lastPersistRef.current;
      const live = timerStartRef.current ? Date.now() - timerStartRef.current : 0;
      setElapsedMs(base + live);
    }, 250);

    return () => window.clearInterval(interval);
  }, [activeWord, autoPaused, manualPaused]);

  useEffect(() => {
    const persistElapsed = () => {
      if (typeof window === "undefined") {
        return;
      }

      const currentElapsed =
        lastPersistRef.current + (timerStartRef.current && timerStartedRef.current && !manualPaused && !autoPaused && activeWord ? Date.now() - timerStartRef.current : 0);
      const rounded = Math.max(0, Math.round(currentElapsed));
      window.localStorage.setItem(SESSION_ELAPSED_KEY, String(rounded));
      window.localStorage.setItem(SESSION_TIMER_DATE_KEY, today);
      window.localStorage.setItem(SESSION_TIMER_COMPLETE_KEY, "false");
      lastPersistRef.current = rounded;
      if (timerStartedRef.current && !manualPaused && !autoPaused && activeWord) {
        timerStartRef.current = Date.now();
      }
      setElapsedMs(rounded);
    };

    if (!timerStartedRef.current) {
      return;
    }

    const interval = window.setInterval(persistElapsed, 5000);
    return () => window.clearInterval(interval);
  }, [activeWord, autoPaused, manualPaused, today]);

  useEffect(() => {
    const syncPausedState = () => {
      if (!timerStartedRef.current) {
        return;
      }

      const currentElapsed =
        lastPersistRef.current + (timerStartRef.current && !manualPaused && !autoPaused && activeWord ? Date.now() - timerStartRef.current : 0);
      const rounded = Math.max(0, Math.round(currentElapsed));
      lastPersistRef.current = rounded;
      setElapsedMs(rounded);
      window.localStorage.setItem(SESSION_ELAPSED_KEY, String(rounded));

      if (!manualPaused && !autoPaused && activeWord) {
        timerStartRef.current = Date.now();
      } else {
        timerStartRef.current = null;
      }
    };

    syncPausedState();
  }, [activeWord, autoPaused, manualPaused]);

  useEffect(() => {
    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
      if (timerStartedRef.current && autoPaused && !manualPaused && !document.hidden) {
        setAutoPaused(false);
      }
    };

    const onVisibility = () => {
      if (!timerStartedRef.current) {
        return;
      }

      if (document.hidden) {
        setAutoPaused(true);
      } else if (!manualPaused) {
        lastInteractionRef.current = Date.now();
        setAutoPaused(false);
      }
    };

    const onBlur = () => {
      if (timerStartedRef.current) {
        setAutoPaused(true);
      }
    };

    const onFocus = () => {
      if (timerStartedRef.current && !manualPaused) {
        lastInteractionRef.current = Date.now();
        setAutoPaused(false);
      }
    };

    window.addEventListener("keydown", markInteraction);
    window.addEventListener("pointerdown", markInteraction);
    window.addEventListener("touchstart", markInteraction);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    const idleInterval = window.setInterval(() => {
      if (!timerStartedRef.current || manualPaused || autoPaused) {
        return;
      }

      if (Date.now() - lastInteractionRef.current >= 60000) {
        setAutoPaused(true);
      }
    }, 1000);

    return () => {
      window.removeEventListener("keydown", markInteraction);
      window.removeEventListener("pointerdown", markInteraction);
      window.removeEventListener("touchstart", markInteraction);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(idleInterval);
    };
  }, [autoPaused, manualPaused]);

  useEffect(() => {
    if (activeWord || !timerStartedRef.current || sessionLoggedRef.current) {
      return;
    }

    const totalActiveMs = Math.max(
      0,
      Math.round(lastPersistRef.current + (timerStartRef.current && !manualPaused && !autoPaused ? Date.now() - timerStartRef.current : 0)),
    );

    const currentLog = loadSessionLog();
    saveSessionLog(
      currentLog.filter((entry) => entry.date !== today).concat({
        date: today,
        totalActiveMs,
      }),
    );

    window.localStorage.setItem(SESSION_ELAPSED_KEY, String(totalActiveMs));
    window.localStorage.setItem(SESSION_TIMER_DATE_KEY, today);
    window.localStorage.setItem(SESSION_TIMER_COMPLETE_KEY, "true");
    sessionLoggedRef.current = true;
  }, [activeWord, autoPaused, manualPaused, today]);

  if (!isHydrated) {
    return (
      <main className="flex h-[100dvh] items-center justify-center overflow-hidden bg-slate-50 px-4">
        <div className="w-full max-w-5xl rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-card">
          <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Learning Sanctuary</p>
          <h1 className="mt-3 text-4xl font-bold text-slate-900">Preparing your sprint...</h1>
        </div>
      </main>
    );
  }

  return (
    <>
      <main className="h-[100dvh] overflow-hidden bg-slate-50 text-slate-900">
        <div className="mx-auto flex h-full max-w-5xl flex-col px-3 py-2 sm:px-4">
          <div className="shrink-0 overflow-hidden rounded-[1rem] border border-slate-200 bg-white/95 shadow-sm backdrop-blur">
            <div className="flex items-center justify-between gap-4 px-4 py-2">
              <div className="flex min-w-0 items-center gap-4">
                <Link
                  href="/"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[0.8rem] border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Link>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Set {setId}</p>
                  <h1 className="truncate text-[15px] font-bold tracking-tight text-slate-900">
                    {mode === "redo" ? "Set Redo" : "Focus Flow"}
                  </h1>
              </div>

              <div className="flex shrink-0 items-center gap-4">
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Progress</p>
                  <p className="text-[15px] font-bold leading-none text-slate-900">
                    {wellExposedCount}
                    <span className="text-slate-400">/{words.length}</span>
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">well-exposed</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="font-mono text-[14px] font-medium"
                    style={{ color: isPaused ? "#BA7517" : "var(--color-text-primary, #0f172a)" }}
                  >
                    {formatTimer(elapsedMs)}
                  </span>
                  <button
                    type="button"
                    onClick={toggleTimerPause}
                    className="text-slate-500 transition hover:text-slate-900"
                    aria-label={isPaused ? "Resume timer" : "Pause timer"}
                  >
                    {isPaused ? (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                        <path d="M3 2.5L11 7L3 11.5V2.5Z" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                        <rect x="3" y="2.5" width="3" height="9" rx="1" />
                        <rect x="8" y="2.5" width="3" height="9" rx="1" />
                      </svg>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-[0.8rem] border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  <LibraryBig className="h-3.5 w-3.5" />
                  Review batch
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 px-4 py-2">
              <div className="h-1 rounded-full bg-slate-200">
                <div
                  className="h-1 rounded-full bg-slate-500 transition-all"
                  style={{ width: `${sessionQueue.length ? (completedInSessionIds.length / sessionQueue.length) * 100 : 0}%` }}
                />
              </div>

              <div
                ref={timelineRef}
                className="mt-2 overflow-x-auto py-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                <div className="flex min-w-max items-start gap-4">
                  {sessionQueue.map((word, index) => {
                    const isCurrent = word.id === activeWord?.id;
                    const isCompleted = completedInSessionIds.includes(word.id);
                    const pillBg = isCurrent ? "#ffffff" : isCompleted ? "#3b82f6" : "transparent";
                    const pillBorder = isCurrent ? "#94a3b8" : isCompleted ? "#3b82f6" : "#cbd5e1";
                    const pillText = isCurrent ? "#0f172a" : isCompleted ? "#ffffff" : "#64748b";

                    return (
                      <button
                        key={word.id}
                        type="button"
                        onClick={() => handleJumpToWord(word.id)}
                        ref={isCurrent ? activePillRef : null}
                        className="group relative flex w-[64px] shrink-0 flex-col items-center text-center transition hover:-translate-y-0.5"
                        aria-label={`Jump to ${word.word}`}
                      >
                        <div className="relative">
                          {(word as SessionWord).isSpacer && (
                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-amber-100 px-1.5 py-0.5 text-[8px] font-bold text-amber-700 uppercase border border-amber-200 shadow-sm z-10 whitespace-nowrap">
                              Buffer
                            </div>
                          )}
                          <div
                            className="flex h-[26px] w-[26px] items-center justify-center rounded-full border text-[11px] font-semibold shadow-sm transition"
                            style={{
                              backgroundColor: isCompleted ? "#ecfdf5" : isCurrent ? "#ffffff" : "transparent",
                              borderColor: isCompleted ? "#059669" : isCurrent ? "#94a3b8" : "#cbd5e1",
                              color: isCompleted ? "#065f46" : isCurrent ? "#0f172a" : "#64748b",
                              transform: isCurrent ? "scale(1.02)" : "scale(1)",
                            }}
                          >
                            {index + 1}
                          </div>
                          {/* Traffic Light Streak Indicators */}
                          <div className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 gap-[2px]">
                            {Array.from({ length: settings.masteryTarget }).map((_, i) => (
                              <div 
                                key={i}
                                className="h-[3px] w-[3px] rounded-full transition-colors" 
                                style={{ 
                                  backgroundColor: (sessionStreak[word.id] || 0) >= (i + 1) 
                                    ? (i + 1 >= settings.masteryTarget ? "#10b981" : i + 1 === 1 ? "#ef4444" : "#f59e0b") 
                                    : "#e2e8f0" 
                                }} 
                              />
                            ))}
                          </div>
                        </div>
                        <span
                          className={`mt-2 line-clamp-2 text-[10px] font-medium leading-3 ${
                            isCurrent ? "text-slate-900" : isCompleted ? "text-emerald-700" : "text-slate-500"
                          }`}
                        >
                          {word.word}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 px-4 py-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full border border-slate-300 bg-white" />
                  Current
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  Mastered ({settings.masteryTarget}/{settings.masteryTarget})
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-slate-400" />
                  Upcoming
                </div>
              </div>
            </div>
          </div>

          <section className="min-h-0 flex-1 pt-2">
            {activeWord ? (
              <div className="flex h-full min-h-0 flex-col items-center gap-2">
                <div
                  className="flex min-h-0 w-full max-w-[780px] flex-1 flex-col overflow-hidden rounded-[12px] border-[0.5px] bg-white"
                  style={{
                    borderWidth: cardPhase === "front" ? "0.5px" : "1.5px",
                    borderColor:
                      cardPhase === "front"
                        ? "var(--color-border-tertiary, #cbd5e1)"
                        : activeTone?.border,
                    boxShadow:
                      cardPhase === "front"
                        ? "0 10px 30px rgba(15, 23, 42, 0.04)"
                        : `0 0 0 1px ${activeTone?.border ?? sentimentColor(activeWord.sentiment)}14, 0 18px 44px ${activeTone?.border ?? sentimentColor(activeWord.sentiment)}26`,
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeWord.id}
                      variants={cardVariants(moveDirection)}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex h-full min-h-0 flex-col bg-white"
                    >
                      {cardPhase === "front" ? (
                        <motion.div
                          className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center"
                          animate={{
                            backgroundColor:
                              predictionAnimation === "knew"
                                ? ["#ffffff", "#EAF3DE", "#ffffff"]
                                : predictionAnimation === "unknown"
                                  ? ["#ffffff", "#FCEBEB", "#ffffff"]
                                  : "#ffffff",
                          }}
                          transition={{ duration: 0.3, ease: "easeInOut" }}
                        >
                          <motion.h2
                            animate={
                              predictionAnimation === "knew"
                                ? { y: [0, -8, 0] }
                                : predictionAnimation === "unknown"
                                  ? { x: [0, -6, 6, -4, 4, 0] }
                                  : { x: 0, y: 0 }
                            }
                            transition={{ duration: 0.3, ease: "easeInOut" }}
                            className="text-[32px] font-medium text-slate-900"
                            style={{ letterSpacing: "-0.5px" }}
                          >
                            {activeWord.word}
                          </motion.h2>
                          <p className="mt-4 text-[12px] text-slate-500">↑ knew it · ↓ didn&apos;t know it</p>
                        </motion.div>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                          className="flex h-full min-h-0 flex-col"
                        >
                          <div className="flex h-16 shrink-0 items-center justify-between gap-5 border-b border-slate-200 px-5 py-[10px]">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                <h2 className="mr-1 text-[22px] font-medium leading-none text-slate-900" style={{ letterSpacing: "-0.5px" }}>
                                  {activeWord.word}
                                </h2>
                                <span
                                  className="rounded-full px-[10px] py-[3px] text-[11px] font-normal"
                                  style={{
                                    backgroundColor: activeTone?.pillBackground,
                                    color: activeTone?.pillText,
                                  }}
                                >
                                  {sentimentLabel(activeWord.sentiment)}
                                </span>
                                <span className="rounded-full bg-[#F1EFE8] px-[10px] py-[3px] text-[11px] font-normal text-[#5F5E5A]">
                                  {formatLogicCluster(activeWord.logic_cluster)}
                                </span>
                                <span className="rounded-full bg-slate-100 px-[10px] py-[3px] text-[11px] font-normal text-slate-600">
                                  {partOfSpeechLabel(activeWord.word)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex min-h-0 flex-[0.8] flex-col justify-center border-b border-slate-200 px-5 py-[10px] text-center">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-slate-400">Definition</p>
                            <p className="mt-1.5 text-[17px] font-medium leading-[1.22] text-slate-900">
                              {activeWord.definition}
                            </p>
                          </div>

                          <div className="flex min-h-0 flex-[1.05] flex-col justify-center border-b border-[#bdd8f8] bg-[#dce9f7] px-5 py-[10px] text-[#1f5ea6]">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.18em]">Root Breakdown</p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <div className="min-w-[88px] rounded-[0.8rem] border border-[#7fb0ea] bg-white px-3 py-2 text-center">
                                <p className="text-[13px] font-bold uppercase">{rootBreakdown?.first.token || "A"}</p>
                                <p className="mt-0.5 text-[12px] leading-4">{rootBreakdown?.first.meaning || "at / toward"}</p>
                              </div>
                              <span className="text-[18px] font-light">+</span>
                              <div className="min-w-[88px] rounded-[0.8rem] border border-[#7fb0ea] bg-white px-3 py-2 text-center">
                                <p className="text-[13px] font-bold uppercase">{rootBreakdown?.second.token || "BAER"}</p>
                                <p className="mt-0.5 text-[12px] leading-4">{rootBreakdown?.second.meaning || "gape / wait"}</p>
                              </div>
                              <span className="text-[18px] font-light">→</span>
                              <div className="min-w-[110px] rounded-[0.8rem] bg-[#2667af] px-3 py-2 text-center text-white">
                                <p className="text-[13px] font-bold">{activeWord.word}</p>
                                <p className="mt-0.5 text-[12px] leading-4 text-white/75">{formatLogicCluster(activeWord.logic_cluster).toLowerCase()}</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex min-h-0 flex-[0.9] flex-col justify-center border-b border-[#ead3a2] bg-[#f9ecd1] px-5 py-[10px] text-[#8d5612]">
                            <p className="text-[9px] font-semibold uppercase tracking-[0.18em]">Memory Hook</p>
                            <p className="mt-2 text-[12px] leading-4 text-[#5f3d10]">
                              <span className="font-bold">{activeWord.word}:</span> {activeWord.mnemonic}
                            </p>
                          </div>

                          <div className="grid min-h-0 flex-1 gap-3 bg-slate-50 px-5 py-[10px] md:grid-cols-2">
                            <div className="min-h-0 overflow-hidden rounded-[0.8rem] border border-slate-200 bg-white px-4 py-3" style={{ borderWidth: "0.5px" }}>
                              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-500">General</p>
                              <p className="mt-2 text-[12px] leading-4 text-slate-800">{activeWord.usage_general}</p>
                            </div>
                            <div className="min-h-0 overflow-hidden rounded-[0.8rem] border border-slate-200 bg-white px-4 py-3" style={{ borderWidth: "0.5px" }}>
                              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#2563eb]">Tech Context</p>
                              <p className="mt-2 text-[12px] leading-4 text-slate-800">{activeWord.usage_tech}</p>
                            </div>
                          </div>

                          <div className="relative shrink-0 border-t border-slate-200" style={{ borderTopWidth: "0.5px" }}>
                            {predictedKnown && correctionVisible ? (
                              <button
                                type="button"
                                onClick={handleCorrection}
                                className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-[calc(100%+6px)] rounded-full bg-[#FCEBEB] px-3 py-1 text-[11px] font-medium text-[#A32D2D] shadow-sm"
                              >
                                <span className="block">Actually didn&apos;t know it</span>
                                <motion.span
                                  className="mt-1 block h-[2px] rounded-full bg-amber-500"
                                  initial={{ scaleX: 1 }}
                                  animate={{ scaleX: 0 }}
                                  transition={{ duration: 3, ease: "linear" }}
                                  style={{ transformOrigin: "left center" }}
                                />
                              </button>
                            ) : null}

                            <button
                              type="button"
                              onClick={handleNext}
                              className="h-[52px] w-full bg-slate-900 px-5 text-white transition hover:bg-slate-800"
                            >
                              <div className="flex items-center justify-center gap-2 text-base font-semibold">
                                Next
                                <ArrowRight className="h-4 w-4" />
                              </div>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center rounded-[2rem] border border-slate-200 bg-white p-10 text-center shadow-card">
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-400">Sprint complete</p>
                  <h2 className="mt-3 text-4xl font-bold text-slate-900">Batch finished.</h2>
                  <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600">
                    Open Review Batch for a final scan, or jump to any word to revisit it.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <ReviewDrawer
        words={sessionQueue}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onJumpToWord={handleJumpToWord}
      />
    </>
  );
}

