"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Wand2, Zap, Database, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState, useCallback, useRef } from "react";
import { toast } from "sonner";

// Landing Components
import { Tab, Stage, Result } from "./types";
import { EXAMPLE_PROMPTS, BROKEN_EXAMPLE } from "./constants";
import StageIndicator from "./StageIndicator";
import SuccessCard from "./SuccessCard";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const [tab, setTab] = useState<Tab>("describe");
  const [prompt, setPrompt] = useState("");
  const [fixInput, setFixInput] = useState(BROKEN_EXAMPLE);
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);
  const router = useRouter();
  const { data: session } = authClient.useSession();

  // ── Generate from prompt ───────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) {
      toast.error("Please describe your app first");
      return;
    }
    abortRef.current = false;
    setError(null);
    setResult(null);

    const stages: Stage[] = ["thinking", "generating", "syncing", "saving"];
    let stageIdx = 0;

    const interval = setInterval(() => {
      if (abortRef.current) return;
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      setStage(stages[stageIdx]);
    }, 1800);

    setStage("thinking");

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      clearInterval(interval);

      const data = (await res.json()) as Result & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Generation failed");

      setStage("done");
      setResult(data);
      toast.success("App generated!");
    } catch (err: unknown) {
      clearInterval(interval);
      abortRef.current = true;
      const msg = err instanceof Error ? err.message : "Unexpected error";
      setError(msg);
      setStage("error");
      toast.error(msg);
    }
  }, [prompt]);

  // ── Fix & build ───────────────────────────────────────────────────────────
  const handleFix = useCallback(async () => {
    abortRef.current = false;
    setError(null);
    setResult(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(fixInput);
    } catch {
      parsed = fixInput;
    }

    const stages: Stage[] = ["thinking", "generating", "syncing", "saving"];
    let stageIdx = 0;
    const interval = setInterval(() => {
      if (abortRef.current) return;
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      setStage(stages[stageIdx]);
    }, 1800);

    setStage("thinking");

    try {
      const res = await fetch("/api/ai/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: parsed }),
      });
      clearInterval(interval);

      const data = (await res.json()) as Result & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Fix failed");

      setStage("done");
      setResult(data);
      toast.success("Config fixed & app ready!");
    } catch (err: unknown) {
      clearInterval(interval);
      abortRef.current = true;
      const msg = err instanceof Error ? err.message : "Unexpected error";
      setError(msg);
      setStage("error");
      toast.error(msg);
    }
  }, [fixInput]);

  const isRunning = !["idle", "done", "error"].includes(stage);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a12] text-white">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-purple-600/20 blur-[120px]" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-blue-600/10 blur-[100px]" />
        <div className="absolute right-0 top-1/2 h-[300px] w-[300px] rounded-full bg-emerald-600/10 blur-[100px]" />
      </div>

      {/* Nav */}
      <header className="relative z-10 flex items-center justify-between border-b border-white/5 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-blue-500">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-white">AppForge</span>
          <Badge
            variant="secondary"
            className="ml-1 bg-purple-500/20 text-purple-300 text-[10px]"
          >
            AI-Powered
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          {session?.user ? (
            <Button
              size="sm"
              className="bg-white/10 hover:bg-white/20 text-white border-0"
              onClick={() => authClient.signOut()}
            >
              Sign out
            </Button>
          ) : (
            <Button
              size="sm"
              className="bg-white/10 hover:bg-white/20 text-white border-0"
              onClick={() => router.push("/login")}
            >
              Sign in
            </Button>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-6 pb-24 pt-16">
        <div className="mb-12 text-center">
          <h1 className="mb-4 bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-5xl font-bold tracking-tight text-transparent leading-tight">
            Describe an app.
            <br />
            Get it running.
          </h1>
          <p className="text-lg text-white/50">
            Type what you want in plain English — AI generates the full config,
            <br className="hidden sm:block" />
            creates the database, and launches your app instantly.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {[
              {
                icon: <Database className="h-3 w-3" />,
                text: "Auto DB schema",
              },
              { icon: <Zap className="h-3 w-3" />, text: "Live preview URL" },
            ].map((f) => (
              <span
                key={f.text}
                className="flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs text-white/50"
              >
                {f.icon}
                {f.text}
              </span>
            ))}
          </div>
        </div>

        <div className="mb-6 flex rounded-xl border border-white/10 bg-white/5 p-1">
          <button
            id="tab-describe"
            onClick={() => {
              setTab("describe");
              setResult(null);
              setError(null);
              setStage("idle");
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all ${
              tab === "describe"
                ? "bg-white/10 text-white shadow"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Describe Your App
          </button>
          <button
            id="tab-fix"
            onClick={() => {
              setTab("fix");
              setResult(null);
              setError(null);
              setStage("idle");
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-all ${
              tab === "fix"
                ? "bg-white/10 text-white shadow"
                : "text-white/40 hover:text-white/70"
            }`}
          >
            <Wand2 className="h-4 w-4" />
            Paste Config (AI fixes it)
          </button>
        </div>

        {tab === "describe" && (
          <div className="space-y-4">
            <div className="relative">
              <textarea
                id="describe-textarea"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey))
                    void handleGenerate();
                }}
                placeholder="Describe the app you want to build…&#10;&#10;Example: A CRM to track sales leads with contact info, deal status, and follow-up dates"
                rows={6}
                className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-sm text-white placeholder-white/30 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
                disabled={isRunning}
              />
              <div className="absolute bottom-3 right-3 text-xs text-white/20">
                ⌘↵ to generate
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => setPrompt(p)}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/50 hover:border-purple-500/40 hover:bg-purple-500/10 hover:text-purple-300 transition-all"
                >
                  {p}
                </button>
              ))}
            </div>

            <Button
              id="generate-btn"
              onClick={handleGenerate}
              disabled={isRunning || !prompt.trim()}
              size="lg"
              className="w-full gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white border-0 py-6 text-base font-semibold shadow-lg shadow-purple-500/20 transition-all disabled:opacity-50"
            >
              {isRunning ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Working…
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  Generate with AI
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        )}

        {tab === "fix" && (
          <div className="space-y-4">
            <p className="text-sm text-white/40">
              Paste any JSON — complete, partial, or broken. Gemini will infer
              intent and produce a working config.
            </p>
            <textarea
              id="fix-textarea"
              value={fixInput}
              onChange={(e) => setFixInput(e.target.value)}
              rows={12}
              spellCheck={false}
              className="w-full resize-none rounded-2xl border border-white/10 bg-white/5 px-5 py-4 font-mono text-sm text-green-300 placeholder-white/30 outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30 transition-all"
              disabled={isRunning}
            />
            <Button
              id="fix-btn"
              onClick={handleFix}
              disabled={isRunning || !fixInput.trim()}
              size="lg"
              className="w-full gap-2 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white border-0 py-6 text-base font-semibold shadow-lg shadow-violet-500/20"
            >
              {isRunning ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Fixing…
                </>
              ) : (
                <>
                  <Wand2 className="h-5 w-5" />
                  Fix &amp; Build with AI
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        )}

        <div className="mt-4">
          <StageIndicator stage={stage} />
        </div>

        {stage === "error" && error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            ⚠ {error}
          </div>
        )}

        {stage === "done" && result && (
          <div className="mt-6">
            <SuccessCard result={result} />
          </div>
        )}

        {stage === "idle" && (
          <div className="mt-16 flex flex-col items-center gap-4 text-white/20">
            <div className="h-px w-48 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <p className="text-xs">
              Generates full UI + database + API routes from a single sentence
            </p>
            <div className="flex gap-6 text-xs">
              <span>✦ No code required</span>
              <span>✦ Instant live URL</span>
              <span>✦ Fully editable</span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
