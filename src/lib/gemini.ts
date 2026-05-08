import { GoogleGenerativeAI } from "@google/generative-ai";
import { parseConfig, type ParsedConfig } from "./config-parser";

// ── Lazy singleton — avoids build-time crash when key is absent ───────────────
function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
      maxOutputTokens: 4096,
    },
  });
}

// ── System prompts ─────────────────────────────────────────────────────────────
const GENERATE_SYSTEM = `You are an app-config generator AI. The user will describe an app in plain English.
Your job is to output a single valid JSON object that matches this exact schema — nothing else, no markdown, no explanation:

{
  "app": { "name": string, "theme": "light"|"dark", "locale": "en"|"hi"|"es" },
  "auth": { "methods": ["email"|"github"], "userScoped": boolean },
  "database": {
    "tables": [{ "name": string, "fields": [{ "name": string, "type": "string"|"number"|"boolean"|"date", "required": boolean, "label": string }] }]
  },
  "ui": {
    "pages": [{ "route": string, "label": string, "components": [{ "type": "form"|"table"|"csv-import"|"dashboard", "source": string, "target": string, "label": string }] }]
  }
}

Rules:
- Table names: lowercase, underscores only (e.g. "contacts", "order_items")
- Field names: lowercase, underscores only
- Each page should have at least one form component (target=tableName) and one table component (source=tableName)
- source and target must reference actual table names in database.tables
- Output ONLY the JSON object, starting with { and ending with }
- Do not wrap in markdown code blocks`;

const FIX_SYSTEM = `You are a config-repair AI. The user gives you an incomplete, partial, or broken JSON app config.
Your job is to fix ALL issues and return a COMPLETE, valid JSON config matching this schema exactly — no explanation, no markdown:

{
  "app": { "name": string, "theme": "light"|"dark", "locale": "en"|"hi"|"es" },
  "auth": { "methods": ["email"|"github"], "userScoped": boolean },
  "database": {
    "tables": [{ "name": string, "fields": [{ "name": string, "type": "string"|"number"|"boolean"|"date", "required": boolean, "label": string }] }]
  },
  "ui": {
    "pages": [{ "route": string, "label": string, "components": [{ "type": "form"|"table"|"csv-import"|"dashboard", "source": string, "target": string, "label": string }] }]
  }
}

CRITICAL FIX RULES — you MUST follow all of these:
1. ui.pages MUST NOT be empty — create one page per database table
2. Each page MUST have at least two components: { type:"form", target:"<tableName>" } and { type:"table", source:"<tableName>" }
3. Every table MUST have at least 2-3 sensible fields inferred from its name
4. source and target in components MUST exactly match table names in database.tables
5. Fill ALL missing fields with sensible defaults based on the app name/intent
6. Output ONLY the corrected JSON, starting with { and ending with }`;

// ── JSON extraction helper ─────────────────────────────────────────────────────
function extractJson(raw: string): string {
  const trimmed = raw.trim();
  // Strip markdown code fences if Gemini ignored instructions
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (fenceMatch) return fenceMatch[1];
  // Extract first {...} block
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end !== -1) return trimmed.slice(start, end + 1);
  return trimmed;
}

// ── Ensure pages exist — fallback when Gemini still returns empty pages ──────
export function ensurePages(config: ParsedConfig): ParsedConfig {
  if (config.ui.pages.length > 0) return config;
  const tables = config.database.tables;
  if (tables.length === 0) return config;
  return {
    ...config,
    ui: {
      pages: tables.map((t) => ({
        route: `/${t.name}`,
        label: t.name.charAt(0).toUpperCase() + t.name.slice(1).replace(/_/g, " "),
        components: [
          { type: "form", target: t.name, label: `Add ${t.name}` },
          { type: "table", source: t.name, label: `All ${t.name}` },
        ],
      })),
    },
  };
}

// ── Safe minimal default when everything fails ─────────────────────────────────
function safeDefault(): ParsedConfig {
  const result = parseConfig({
    app: { name: "My App", theme: "light", locale: "en" },
    auth: { methods: ["email"], userScoped: true },
    database: {
      tables: [
        {
          name: "items",
          fields: [
            { name: "title", type: "string", required: true, label: "Title" },
            { name: "description", type: "string", required: false, label: "Description" },
          ],
        },
      ],
    },
    ui: {
      pages: [
        {
          route: "/items",
          label: "Items",
          components: [
            { type: "form", target: "items", label: "Add Item" },
            { type: "table", source: "items", label: "All Items" },
          ],
        },
      ],
    },
  });
  if (result.success) return result.config;
  // This path should never be reached
  throw new Error("Could not create safe default config");
}

// ── generateConfigFromPrompt ──────────────────────────────────────────────────
export async function generateConfigFromPrompt(
  userPrompt: string,
): Promise<ParsedConfig> {
  let model: ReturnType<typeof getModel>;
  try {
    model = getModel();
  } catch {
    console.warn("[gemini] GEMINI_API_KEY not set — returning safe default");
    return safeDefault();
  }

  const attempt = async (prompt: string): Promise<string> => {
    const result = await model.generateContent({
      systemInstruction: GENERATE_SYSTEM,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    });
    return result.response.text();
  };

  let raw: string;
  try {
    raw = await attempt(userPrompt);
  } catch (err) {
    console.error("[gemini] generateConfigFromPrompt first attempt failed:", err);
    return safeDefault();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    // Retry once with explicit fix instruction
    try {
      const fixPrompt = `Your previous output was not valid JSON. Original request: "${userPrompt}"\nPlease output ONLY the raw JSON object, no markdown, no explanation.`;
      raw = await attempt(fixPrompt);
      parsed = JSON.parse(extractJson(raw));
    } catch (retryErr) {
      console.error("[gemini] generateConfigFromPrompt retry failed:", retryErr);
      return safeDefault();
    }
  }

  const validated = parseConfig(parsed);
  return validated.success ? validated.config : safeDefault();
}


// ── fixAndCompleteConfig ───────────────────────────────────────────────────────
export async function fixAndCompleteConfig(
  rawInput: unknown,
): Promise<ParsedConfig> {
  // Note: do NOT short-circuit on parseConfig success here.
  // A partial config may pass Zod (defaults fill gaps) but still lack real
  // pages/tables that Gemini should infer from the user's intent.
  // Only fall back to Zod if Gemini is unavailable.

  let model: ReturnType<typeof getModel>;
  try {
    model = getModel();
  } catch {
    // No API key — just try to parse what we have or return default
    const attempt = parseConfig(rawInput);
    return attempt.success ? attempt.config : safeDefault();
  }


  const userMessage = `Here is the broken/incomplete config to fix:\n${JSON.stringify(rawInput, null, 2)}`;

  let raw: string;
  try {
    const result = await model.generateContent({
      systemInstruction: FIX_SYSTEM,
      contents: [{ role: "user", parts: [{ text: userMessage }] }],
    });
    raw = result.response.text();
  } catch (err) {
    console.error("[gemini] fixAndCompleteConfig failed:", err);
    const fallback = parseConfig(rawInput);
    return fallback.success ? fallback.config : safeDefault();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    console.error("[gemini] fixAndCompleteConfig: could not parse Gemini output");
    const fallback = parseConfig(rawInput);
    return fallback.success ? fallback.config : safeDefault();
  }

  const validated = parseConfig(parsed);
  const result = validated.success ? validated.config : safeDefault();
  // Post-process: guarantee pages exist even if Gemini returned empty array
  return ensurePages(result);
}
