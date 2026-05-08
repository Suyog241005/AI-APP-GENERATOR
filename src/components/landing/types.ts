import type { ParsedConfig } from "@/lib/config-parser";

export type Tab = "describe" | "fix";

export type Stage =
  | "idle"
  | "thinking"
  | "generating"
  | "syncing"
  | "saving"
  | "done"
  | "error";

export type Result = { 
  id: string; 
  config: ParsedConfig; 
  previewUrl: string 
};
