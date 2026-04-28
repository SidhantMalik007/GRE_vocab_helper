"use client";

import { ChangeEvent } from "react";

interface TargetConfigProps {
  wordsPerDay: number;
  onUpdate: (value: number) => void;
}

export function TargetConfig({ wordsPerDay, onUpdate }: TargetConfigProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onUpdate(Number(event.target.value));
  };

  return (
    <section className="panel p-6">
      <p className="text-sm uppercase tracking-[0.24em] text-ink/50">Settings</p>
      <h3 className="mt-2 font-display text-3xl">Daily target</h3>
      <div className="mt-5 flex items-center gap-4">
        <input
          type="range"
          min={5}
          max={100}
          step={5}
          value={wordsPerDay}
          onChange={handleChange}
          className="w-full accent-teal"
        />
        <span className="min-w-16 rounded-2xl bg-ink px-3 py-2 text-center font-semibold text-white">
          {wordsPerDay}
        </span>
      </div>
      <p className="mt-4 text-sm leading-6 text-ink/70">
        This controls your daily study quota and is persisted in local storage for a zero-backend flow.
      </p>
    </section>
  );
}
