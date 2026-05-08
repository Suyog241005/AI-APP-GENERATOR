"use client";

import { Stage } from "./types";
import { STAGES } from "./constants";

export default function StageIndicator({ stage }: { stage: Stage }) {
  if (stage === "idle" || stage === "done" || stage === "error") return null;
  const info = STAGES[stage as keyof typeof STAGES];
  return (
    <div className="flex items-center gap-3 rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-3">
      <span className="text-xl animate-bounce">{info.icon}</span>
      <span className="text-sm text-purple-200">{info.label}</span>
      <div className="ml-auto flex gap-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
