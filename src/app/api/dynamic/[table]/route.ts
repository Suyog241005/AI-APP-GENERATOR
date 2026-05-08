import { sendEmail } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/** Only alphanumeric + underscore, prefix dyn_ */
function sanitize(t: string): string {
  return `dyn_${t.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase()}`;
}

// ─── GET ────────────────────────────────────────────────────────────────────
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
) {
  const { table: rawTable } = await params;
  const table = sanitize(rawTable);
  const userId = req.headers.get("x-user-id") ?? "";

  try {
    const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
      `SELECT * FROM "${table}" WHERE user_id = $1 ORDER BY created_at DESC`,
      userId,
    );
    return NextResponse.json(rows);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── POST ────────────────────────────────────────────────────────────────────
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
) {
  const { table: rawTable } = await params;
  const table = sanitize(rawTable);
  const userId = req.headers.get("x-user-id") ?? "";

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Strip keys that contain anything other than word chars / underscores
  const safeKeys = Object.keys(body).filter((k) => /^[a-zA-Z0-9_]+$/.test(k));
  const safeBody = Object.fromEntries(safeKeys.map((k) => [k, body[k]]));

  const id = crypto.randomUUID();
  const colList = `"id", "user_id"${safeKeys.length ? ", " + safeKeys.map((k) => `"${k}"`).join(", ") : ""}`;
  const phList = `$1, $2${safeKeys.length ? ", " + safeKeys.map((_, i) => `$${i + 3}`).join(", ") : ""}`;
  const values: unknown[] = [id, userId, ...safeKeys.map((k) => safeBody[k])];

  try {
    await prisma.$executeRawUnsafe(
      `INSERT INTO "${table}" (${colList}) VALUES (${phList})`,
      ...values,
    );

    // Optional email notification — fire and forget, never crash the response
    if (process.env.NOTIFY_EMAIL) {
      const dataPreview = JSON.stringify(safeBody).slice(0, 500);
      sendEmail(
        process.env.NOTIFY_EMAIL,
        `New record created in ${rawTable}`,
        `A new record was inserted into <b>${rawTable}</b>:<br/><pre>${dataPreview}</pre>`,
      ).catch((e: unknown) => console.warn("[notify] email failed:", e));
    }

    return NextResponse.json({ id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── PUT ─────────────────────────────────────────────────────────────────────
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
) {
  const { table: rawTable } = await params;
  const table = sanitize(rawTable);
  const userId = req.headers.get("x-user-id") ?? "";

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { id, ...rest } = body;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const safeKeys = Object.keys(rest).filter((k) => /^[a-zA-Z0-9_]+$/.test(k));
  if (!safeKeys.length) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 },
    );
  }

  const setClauses = safeKeys.map((k, i) => `"${k}" = $${i + 3}`).join(", ");
  const values: unknown[] = [id, userId, ...safeKeys.map((k) => rest[k])];

  try {
    await prisma.$executeRawUnsafe(
      `UPDATE "${table}" SET ${setClauses} WHERE id = $1 AND user_id = $2`,
      ...values,
    );
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── DELETE ──────────────────────────────────────────────────────────────────
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ table: string }> },
) {
  const { table: rawTable } = await params;
  const table = sanitize(rawTable);
  const userId = req.headers.get("x-user-id") ?? "";
  const id = new URL(req.url).searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "id query param required" }, { status: 400 });
  }

  try {
    await prisma.$executeRawUnsafe(
      `DELETE FROM "${table}" WHERE id = $1 AND user_id = $2`,
      id,
      userId,
    );
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
