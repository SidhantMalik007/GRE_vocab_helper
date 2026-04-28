"use client";

import { X, Play, RotateCcw, Clock, Target, BookOpen } from "lucide-react";
import { GREWord, SetStats, AppSettings } from "@/types";
import { masteryStats } from "@/lib/word-utils";
import Link from "next/link";

interface SetDetailsDialogProps {
  setId: number;
  words: GREWord[];
  stats: SetStats | undefined;
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
}

export function SetDetailsDialog({
  setId,
  words,
  stats,
  settings,
  onClose,
  onUpdateSettings,
}: SetDetailsDialogProps) {
  const mStats = masteryStats(words);
  const timeStudiedSec = Math.floor((stats?.timeStudiedMs || 0) / 1000);
  const timeStudiedMin = Math.floor(timeStudiedSec / 60);
  const timeStudiedDisplay = `${timeStudiedMin}m ${timeStudiedSec % 60}s`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-white/20 bg-white shadow-2xl transition-all animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-8 py-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">Set Details</p>
            <h2 className="mt-1 text-3xl font-bold text-ink">Set {setId}</h2>
          </div>
          <button 
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-ink transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-8 py-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-8">
            <div className="rounded-2xl bg-mist p-4 border border-slate-100">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Target className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Mastery</span>
              </div>
              <p className="text-2xl font-bold text-ink">{mStats.completionRate}%</p>
              <p className="text-[11px] text-slate-500">{mStats.mastered} / {words.length} words</p>
            </div>
            <div className="rounded-2xl bg-mist p-4 border border-slate-100">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Clock className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Dwell Time</span>
              </div>
              <p className="text-2xl font-bold text-ink">{timeStudiedDisplay}</p>
              <p className="text-[11px] text-slate-500">Cumulative study</p>
            </div>
            <div className="rounded-2xl bg-[#eff6ff] p-4 border border-blue-100 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2 text-blue-400 mb-2">
                <BookOpen className="h-4 w-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Range</span>
              </div>
              <p className="text-sm font-semibold text-blue-900 truncate">
                {words[0]?.word} ... {words[words.length-1]?.word}
              </p>
            </div>
          </div>

          {/* Configuration Section */}
          <div className="mb-8 rounded-2xl border border-slate-100 bg-slate-50/50 p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-4">Set Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Mastery Target</p>
                  <p className="text-xs text-slate-500">Successes needed for "Mastered" status</p>
                </div>
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    min="1" 
                    max="10"
                    value={settings.masteryTarget}
                    onChange={(e) => onUpdateSettings({ masteryTarget: parseInt(e.target.value) || 3 })}
                    className="w-16 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-center text-sm font-bold shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Words List */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">Words in Set</h3>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{words.length} items</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {words.map(w => (
                <div 
                  key={w.id} 
                  className={`flex flex-col rounded-2xl px-4 py-3 text-sm border transition-all duration-200 shadow-sm hover:shadow-md ${
                    w.srs.status === 'mastered' 
                      ? 'bg-emerald-50/50 border-emerald-100/50 text-emerald-800' 
                      : 'bg-white border-slate-100 text-slate-600'
                  }`}
                >
                  <span className="font-bold tracking-tight">{w.word}</span>
                  <div className="flex gap-1 mt-2">
                    {Array.from({ length: settings.masteryTarget }).map((_, i) => (
                      <div 
                        key={i}
                        className={`h-1.5 w-1.5 rounded-full transition-all duration-500 ${
                          w.srs.repetition > i 
                            ? (i + 1 >= settings.masteryTarget ? 'bg-emerald-500' : 'bg-amber-400') 
                            : 'bg-slate-200'
                        }`}
                        style={{ transform: w.srs.repetition > i ? 'scale(1)' : 'scale(0.8)' }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 border-t border-slate-100 bg-slate-50/50 px-8 py-6">
          <Link
            href={`/learn?set=${setId}`}
            className="flex flex-[1.5] items-center justify-center gap-3 rounded-[1.25rem] bg-ink py-4 text-sm font-bold text-white shadow-xl transition hover:-translate-y-1 hover:shadow-ink/20 active:translate-y-0"
          >
            <Play className="h-4 w-4 fill-white" />
            {mStats.completionRate === 100 ? "Review Words" : "Enter Sanctuary"}
          </Link>
          <Link
            href={`/learn?set=${setId}&mode=redo`}
            className="flex flex-1 items-center justify-center gap-2 rounded-[1.25rem] border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-ink transition hover:bg-slate-50 active:bg-slate-100 shadow-sm"
          >
            <RotateCcw className="h-4 w-4" />
            Restart Set
          </Link>
        </div>
      </div>
    </div>
  );
}
