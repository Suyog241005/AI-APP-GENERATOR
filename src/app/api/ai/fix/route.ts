import { fixAndCompleteConfig, ensurePages } from "@/lib/gemini";
import { syncSchema } from "@/lib/db-engine";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// POST /api/ai/fix
// Body: { config: unknown }
export async function POST(req: NextRequest) {
  let body: { config?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawConfig = body.config ?? body; // support both { config: {...} } and raw config

  // 1. Fix & complete via Gemini
  let config;
  try {
    config = await fixAndCompleteConfig(rawConfig);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `AI fix failed: ${message}` },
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

  // 2.5 Ensure UI pages exist (fallback if Gemini skipped them)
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
