"use client";

import { useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, BrainCircuit, Clock, Target, RotateCcw, LayoutGrid } from "lucide-react";
import { useAppContext } from "@/context/AppContext";
import { masteryStats, getSetWords } from "@/lib/word-utils";
import { SetDetailsDialog } from "@/components/Dashboard/SetDetailsDialog";

export function HomeClient() {
  const { 
    words, 
    settings, 
    updateSettings, 
    isHydrated, 
    setStats 
  } = useAppContext();

  const [selectedSetId, setSelectedSetId] = useState<number | null>(null);

  const stats = useMemo(() => masteryStats(words), [words]);
  
  // Calculate sets
  const totalSets = Math.ceil(words.length / settings.wordsPerSet);
  const setList = useMemo(() => {
    return Array.from({ length: totalSets }).map((_, i) => {
      const setId = i + 1;
      const setWords = getSetWords(words, setId, settings.wordsPerSet);
      return {
        id: setId,
        words: setWords,
        mStats: masteryStats(setWords),
      };
    });
  }, [words, settings.wordsPerSet, totalSets]);

  if (!isHydrated) {
    return (
      <main className="mx-auto min-h-screen max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="panel p-10 text-center">
          <p className="text-sm uppercase tracking-[0.24em] text-ink/50">LEVO</p>
          <h1 className="mt-3 text-4xl font-bold text-ink">Preparing your dashboard...</h1>
        </div>
      </main>
    );
  }

  const selectedSetData = selectedSetId 
    ? { 
        id: selectedSetId, 
        words: getSetWords(words, selectedSetId, settings.wordsPerSet) 
      } 
    : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-[2.5rem] bg-ink px-6 py-12 text-white shadow-2xl sm:px-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(124,255,142,0.1),transparent_40%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_80%,rgba(119,171,255,0.1),transparent_40%)]" />
        
        <div className="relative">
          <div className="flex items-center gap-2 mb-6">
            <span className="h-px w-8 bg-white/30" />
            <p className="text-sm font-bold uppercase tracking-[0.4em] text-white/50">Levo Sanctuary</p>
          </div>
          
          <div className="grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
            <div>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
                Master the GRE <br/> 
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7cff8e] to-[#77abff]">
                  One set at a time.
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">
                Your vocabulary journey is now organized into sets. 
                Focus on {settings.wordsPerSet} words per batch, track mastery, 
                and move at your own velocity.
              </p>
            </div>
            
            <div className="flex flex-col justify-center gap-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-3xl bg-white/5 p-6 backdrop-blur-md border border-white/10 shadow-lg">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2">Overall Mastery</p>
                  <p className="text-3xl font-bold">{stats.completionRate}%</p>
                  <div className="mt-3 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-emerald-400 to-blue-500 transition-all duration-1000" 
                      style={{ width: `${stats.completionRate}%` }}
                    />
                  </div>
                </div>
                <div className="rounded-3xl bg-white/5 p-6 backdrop-blur-md border border-white/10 shadow-lg">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-2">Lexicon Count</p>
                  <p className="text-3xl font-bold">{stats.total}</p>
                  <p className="text-xs text-white/40 mt-3">{stats.mastered} Mastered</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  const firstIncomplete = setList.find(s => s.mStats.completionRate < 100);
                  if (firstIncomplete) setSelectedSetId(firstIncomplete.id);
                }}
                className="group flex items-center justify-between w-full rounded-2xl bg-white px-6 py-4 text-ink font-bold transition hover:bg-neutral hover:text-white"
              >
                <span>Continue Next Set</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sets Grid Section */}
      <section className="mt-12">
        <div className="flex items-end justify-between mb-8 px-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-3">
              <LayoutGrid className="h-6 w-6 text-neutral" />
              Vocabulary Sets
            </h2>
            <p className="text-slate-500 mt-1">Foundational English mastery partitioned for retention.</p>
          </div>
          <div className="hidden sm:flex items-center gap-6">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Word Load</p>
              <p className="text-sm font-bold text-ink">{settings.wordsPerSet} per set</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {setList.map((set) => {
            const isCompleted = set.mStats.completionRate === 100;
            const timeStudiedMs = setStats[set.id]?.timeStudiedMs || 0;
            const minutes = Math.floor(timeStudiedMs / 60000);
            
            return (
              <button
                key={set.id}
                onClick={() => setSelectedSetId(set.id)}
                className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-slate-100 bg-white p-6 text-left shadow-sm transition-all hover:-translate-y-2 hover:border-neutral/30 hover:shadow-xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mist text-ink font-bold group-hover:bg-neutral group-hover:text-white transition-colors">
                    {set.id}
                  </div>
                  {isCompleted && (
                    <div className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-600 uppercase">
                      Mastered
                    </div>
                  )}
                </div>

                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Range</span>
                  </div>
                  <h3 className="text-lg font-bold text-ink truncate">
                    {set.words[0]?.word} – {set.words[set.words.length - 1]?.word}
                  </h3>
                </div>

                <div className="mt-auto space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-500">Mastery</span>
                    <span className="font-bold text-ink">{set.mStats.completionRate}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-700 ${isCompleted ? 'bg-emerald-500' : 'bg-neutral'}`}
                      style={{ width: `${set.mStats.completionRate}%` }}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="text-[10px] font-bold uppercase">{minutes}m studied</span>
                    </div>
                    <div className="flex items-center gap-1 text-neutral opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] font-bold uppercase">View Details</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Settings Summary at bottom for quick access */}
      <section className="mt-16 py-10 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-8">
        <div>
          <h4 className="text-lg font-bold text-ink">Global Strategy</h4>
          <p className="text-sm text-slate-500">Configure your overall learning mechanics.</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="rounded-2xl border border-slate-100 bg-white px-6 py-4 flex items-center gap-4">
             <Target className="h-5 w-5 text-neutral" />
             <div>
               <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Mastery Goal</p>
               <select 
                 value={settings.masteryTarget}
                 onChange={(e) => updateSettings({ masteryTarget: parseInt(e.target.value) })}
                 className="text-sm font-bold bg-transparent outline-none cursor-pointer"
               >
                 {[1,2,3,4,5,6,7,8,9,10].map(v => <option key={v} value={v}>{v} successes</option>)}
               </select>
             </div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white px-6 py-4 flex items-center gap-4">
             <BookOpenCheck className="h-5 w-5 text-neutral" />
             <div>
               <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Words Per Set</p>
               <select 
                 value={settings.wordsPerSet}
                 onChange={(e) => updateSettings({ wordsPerSet: parseInt(e.target.value) })}
                 className="text-sm font-bold bg-transparent outline-none cursor-pointer"
               >
                 {[10,15,20,25,30,40,50].map(v => <option key={v} value={v}>{v} words</option>)}
               </select>
             </div>
          </div>
        </div>
      </section>

      {/* Set Details Dialog */}
      {selectedSetData && (
        <SetDetailsDialog
          setId={selectedSetData.id}
          words={selectedSetData.words}
          stats={setStats[selectedSetData.id]}
          settings={settings}
          onClose={() => setSelectedSetId(null)}
          onUpdateSettings={updateSettings}
        />
      )}
    </main>
  );
}
