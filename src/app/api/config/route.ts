import { parseConfig } from "@/lib/config-parser";
import { syncSchema } from "@/lib/db-engine";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// POST /api/config — parse, validate, sync DB, persist
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = parseConfig(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  try {
    await syncSchema(parsed.config);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Schema sync failed: ${message}` },
      { status: 500 },
    );
  }

  try {
    const record = await prisma.appConfig.create({
      data: {
        name: parsed.config.app.name,
        config: parsed.config as object,
      },
    });
    return NextResponse.json({ id: record.id, config: parsed.config });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Database save failed: ${message}` },
      { status: 500 },
    );
  }
}

// GET /api/config?id=xxx — single record; no id → list all
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      const record = await prisma.appConfig.findUnique({ where: { id } });
      if (!record) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(record);
    }

    const records = await prisma.appConfig.findMany({
      select: { id: true, name: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(records);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
