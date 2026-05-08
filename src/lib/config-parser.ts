import { z } from "zod"

const FieldSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["string", "number", "boolean", "date"]).default("string"),
  required: z.boolean().default(false),
  label: z.string().optional(),
})

const TableSchema = z.object({
  name: z.string().min(1),
  fields: z.array(FieldSchema).default([]),
})

const ComponentSchema = z.object({
  type: z.string().min(1), // intentionally loose — unknown types handled in UI
  source: z.string().optional(),
  target: z.string().optional(),
  label: z.string().optional(),
})

const PageSchema = z.object({
  route: z.string().min(1),
  label: z.string().optional(),
  components: z.array(ComponentSchema).default([]),
})

// Zod v4: .default() on objects needs a factory fn (() => value), not the literal value
const AppConfigSchema = z.object({
  app: z
    .object({
      name: z.string().default("My App"),
      theme: z.enum(["light", "dark"]).default("light"),
      locale: z.string().default("en"),
    })
    .default(() => ({ name: "My App", theme: "light" as const, locale: "en" })),
  auth: z
    .object({
      methods: z.array(z.string()).default([]),
      userScoped: z.boolean().default(true),
    })
    .default(() => ({ methods: ["email"], userScoped: true })),
  database: z
    .object({
      tables: z.array(TableSchema).default([]),
    })
    .default(() => ({ tables: [] })),
  ui: z
    .object({
      pages: z.array(PageSchema).default([]),
    })
    .default(() => ({ pages: [] })),
})

export type ParsedConfig = z.infer<typeof AppConfigSchema>

export function parseConfig(
  raw: unknown,
): { success: true; config: ParsedConfig } | { success: false; errors: string[] } {
  // Handle completely missing / non-object input gracefully
  if (raw === null || raw === undefined) {
    return { success: true, config: AppConfigSchema.parse({}) }
  }

  const result = AppConfigSchema.safeParse(raw)
  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues.map(
        (e) => `${e.path.length ? e.path.join(".") : "root"}: ${e.message}`,
      ),
    }
  }
  return { success: true, config: result.data }
}