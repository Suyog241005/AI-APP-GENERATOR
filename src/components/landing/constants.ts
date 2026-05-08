import { Stage } from "./types";

export const STAGES: Record<
  Exclude<Stage, "idle" | "done" | "error">,
  { label: string; icon: string }
> = {
  thinking: { label: "Thinking about your app…", icon: "🧠" },
  generating: { label: "Generating config with AI…", icon: "✨" },
  syncing: { label: "Setting up your database…", icon: "🗄️" },
  saving: { label: "Saving your app…", icon: "💾" },
};

export const EXAMPLE_PROMPTS = [
  "A CRM to track leads and follow-ups",
  "An inventory manager for a small shop",
  "A task tracker with priorities and due dates",
  "A bug tracker for a software team",
  "An expense tracker with categories",
  "A gym member management system",
];

export const BROKEN_EXAMPLE = `{
  "app": { "name": "My Store" },
  "database": {
    "tables": [{ "name": "products" }]
  }
}`;
