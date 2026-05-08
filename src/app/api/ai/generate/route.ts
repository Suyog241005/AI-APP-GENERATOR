import { generateConfigFromPrompt, ensurePages } from "@/lib/gemini";
import { syncSchema } from "@/lib/db-engine";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// POST /api/ai/generate
// Body: { prompt: string }
export async function POST(req: NextRequest) {
  let body: { prompt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json(
      { error: "prompt is required and must be a non-empty string" },
      { status: 400 },
    );
  }

  // 1. Generate config from AI
  let config;
  try {
    config = await generateConfigFromPrompt(prompt);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `AI generation failed: ${message}` },
      { status: 500 },
    );
  }

  // 2. Sync DB schema
  try {
    await syncSchema(config);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Schema sync failed: ${message}` },
      { status: 500 },
    );
  }

  // 2.5 Ensure UI pages exist
  config = ensurePages(config);

  // 3. Persist to AppConfig
  let record;
  try {
    record = await prisma.appConfig.create({
      data: {
        name: config.app.name,
        config: config as object,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Database save failed: ${message}` },
      { status: 500 },
    );
  }

  const firstRoute = config.ui.pages[0]?.route ?? "/";
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
  const previewUrl = `${baseUrl}/${record.id}${firstRoute}`;

  return NextResponse.json({ id: record.id, config, previewUrl });
}
