"use client";

interface ProgressCircleProps {
  value: number;
  label: string;
  sublabel: string;
}

export function ProgressCircle({ value, label, sublabel }: ProgressCircleProps) {
  const normalized = Math.max(0, Math.min(100, value));
  const circumference = 2 * Math.PI * 48;
  const offset = circumference - (normalized / 100) * circumference;

  return (
    <div className="panel flex min-h-56 flex-col items-center justify-center p-6 text-center">
      <div className="relative h-32 w-32">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="48" stroke="#dbe5e8" strokeWidth="10" fill="transparent" />
          <circle
            cx="60"
            cy="60"
            r="48"
            stroke="#0f766e"
            strokeWidth="10"
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-3xl font-semibold">{normalized}%</span>
        </div>
      </div>
      <p className="mt-4 text-sm uppercase tracking-[0.2em] text-ink/50">{label}</p>
      <p className="mt-1 text-lg font-semibold text-ink">{sublabel}</p>
    </div>
  );
}
