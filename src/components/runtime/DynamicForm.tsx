"use client";

import "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { RuntimeComponentProps } from "./ComponentRegistry";

type FieldDef = {
  name: string;
  type: "string" | "number" | "boolean" | "date";
  required: boolean;
  label?: string;
};

type ConfigRecord = {
  config: {
    database?: {
      tables?: Array<{ name: string; fields: FieldDef[] }>;
    };
  };
};

export default function DynamicForm({ config, appId, userId }: RuntimeComponentProps) {
  const { t } = useTranslation();
  const tableName = config.target ?? "";

  const [fields, setFields] = useState<FieldDef[]>([]);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch field definitions from the AppConfig
  useEffect(() => {
    if (!appId || !tableName) {
      setLoading(false);
      return;
    }
    fetch(`/api/config?id=${appId}`)
      .then((r) => r.json())
      .then((data: ConfigRecord) => {
        const tables = data?.config?.database?.tables ?? [];
        const tbl = tables.find(
          (t) => t.name.toLowerCase() === tableName.toLowerCase(),
        );
        setFields(tbl?.fields ?? []);
      })
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : "Failed to load fields";
        setFetchError(msg);
      })
      .finally(() => setLoading(false));
  }, [appId, tableName]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/dynamic/${tableName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": userId,
        },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unknown error");
      toast.success(t("form_success"));
      setValues({});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("form_error");
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="animate-pulse text-muted-foreground">{t("loading")}</p>
        </CardContent>
      </Card>
    );
  }

  if (fetchError) {
    return (
      <Card className="border-destructive">
        <CardContent className="p-6 text-destructive">{fetchError}</CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{config.label ?? tableName}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {fields.map((field) => {
            const fieldId = `form-${tableName}-${field.name}`;
            const label = field.label ?? field.name;
            const currentVal = values[field.name];

            return (
              <div key={field.name} className="flex flex-col gap-1.5">
                <Label htmlFor={fieldId}>
                  {label}
                  {field.required && (
                    <span className="ml-1 text-destructive">*</span>
                  )}
                </Label>

                {field.type === "boolean" ? (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={fieldId}
                      checked={Boolean(currentVal)}
                      onCheckedChange={(checked) =>
                        setValues((v) => ({ ...v, [field.name]: checked }))
                      }
                    />
                    <Label htmlFor={fieldId} className="font-normal">
                      {label}
                    </Label>
                  </div>
                ) : field.type === "date" ? (
                  <Input
                    id={fieldId}
                    type="datetime-local"
                    required={field.required}
                    value={typeof currentVal === "string" ? currentVal : ""}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [field.name]: e.target.value }))
                    }
                  />
                ) : field.type === "number" ? (
                  <Input
                    id={fieldId}
                    type="number"
                    required={field.required}
                    value={typeof currentVal === "number" ? currentVal : ""}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        [field.name]: e.target.valueAsNumber,
                      }))
                    }
                  />
                ) : (
                  <Input
                    id={fieldId}
                    type="text"
                    required={field.required}
                    value={typeof currentVal === "string" ? currentVal : ""}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        [field.name]: e.target.value,
                      }))
                    }
                  />
                )}
              </div>
            );
          })}

          {fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No fields defined for table &quot;{tableName}&quot;.
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? t("loading") : t("submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// Placeholder select — kept for potential enum field support
export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue };
