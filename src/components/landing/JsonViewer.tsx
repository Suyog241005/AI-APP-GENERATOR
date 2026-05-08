"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function JsonViewer({ data }: { data: unknown }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-black/30 backdrop-blur">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-white/70 hover:text-white transition-colors"
      >
        <span className="flex items-center gap-2">
          <span className="text-xs">📋</span> Generated Config JSON
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </button>
      {open && (
        <pre className="max-h-80 overflow-auto border-t border-white/10 p-4 text-xs text-green-300 leading-relaxed">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
