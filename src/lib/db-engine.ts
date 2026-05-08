import type { ParsedConfig } from "./config-parser";
import { prisma } from "./prisma";

const TYPE_MAP: Record<string, string> = {
  string: "TEXT",
  number: "NUMERIC",
  boolean: "BOOLEAN",
  date: "TIMESTAMP",
};

/** Sanitize table name to alphanumeric + underscores, prefix dyn_ */
export function sanitizeTableName(raw: string): string {
  return `dyn_${raw.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase()}`;
}

/** Sanitize column name to alphanumeric + underscores */
export function sanitizeColumnName(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase();
}

/**
 * syncSchema — reads config.database.tables and ensures all dynamic tables
 * and their columns exist in PostgreSQL.
 * Safe to call multiple times — uses CREATE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
 * Individual column errors are swallowed so one bad field never aborts the whole sync.
 */
export async function syncSchema(config: ParsedConfig): Promise<void> {
  for (const table of config.database.tables) {
    const tableName = sanitizeTableName(table.name);

    // Create table with base columns if it doesn't exist yet
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "${tableName}" (
        id         TEXT        PRIMARY KEY DEFAULT gen_random_uuid()::text,
        user_id    TEXT        NOT NULL,
        created_at TIMESTAMP   NOT NULL DEFAULT NOW()
      )
    `);

    // Add dynamic columns — one at a time so a type conflict on one column
    // doesn't prevent the rest from being added
    for (const field of table.fields) {
      const colName = sanitizeColumnName(field.name);
      const sqlType = TYPE_MAP[field.type] ?? "TEXT";

      await prisma
        .$executeRawUnsafe(
          `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${colName}" ${sqlType}`,
        )
        .catch((err: unknown) => {
          // Silently swallow — most common cause is a type mismatch on an existing column
          console.warn(
            `[db-engine] Could not add column "${colName}" to "${tableName}":`,
            err instanceof Error ? err.message : err,
          );
        });
    }
  }
}
