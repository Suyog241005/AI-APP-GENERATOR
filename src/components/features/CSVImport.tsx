"use client";

import "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Papa from "papaparse";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { RuntimeComponentProps } from "../runtime/ComponentRegistry";

type ColumnMapping = Record<string, string>; // csvColumn → tableField | "__ignore__"

type ConfigRecord = {
  config: {
    database?: {
      tables?: Array<{ name: string; fields: Array<{ name: string }> }>;
    };
  };
};

export default function CSVImport({ config, appId, userId }: RuntimeComponentProps) {
  const { t } = useTranslation();
  const tableName = config.target ?? "";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [tableFields, setTableFields] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"upload" | "map" | "done">("upload");

  async function fetchTableFields() {
    if (!appId || !tableName) return;
    try {
      const res = await fetch(`/api/config?id=${appId}`);
      const data = (await res.json()) as ConfigRecord;
      const tables = data?.config?.database?.tables ?? [];
      const tbl = tables.find(
        (t) => t.name.toLowerCase() === tableName.toLowerCase(),
      );
      setTableFields((tbl?.fields ?? []).map((f) => f.name));
    } catch {
      setTableFields([]);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const headers = results.meta.fields ?? [];
        setCsvHeaders(headers);
        setCsvRows(results.data);
        // Default mapping: match by name
        const defaultMap: ColumnMapping = {};
        headers.forEach((h) => { defaultMap[h] = "__ignore__"; });
        setMapping(defaultMap);
        await fetchTableFields();
        setStep("map");
      },
      error: () => toast.error(t("csv_import_error")),
    });
  }

  async function handleImport() {
    setLoading(true);
    let imported = 0;
    let failed = 0;

    for (const row of csvRows) {
      const payload: Record<string, unknown> = {};
      for (const [csvCol, fieldName] of Object.entries(mapping)) {
        if (fieldName && fieldName !== "__ignore__") {
          payload[fieldName] = row[csvCol] ?? null;
        }
      }

      try {
        const res = await fetch(`/api/dynamic/${tableName}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": userId,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) imported++;
        else failed++;
      } catch {
        failed++;
      }
    }

    setLoading(false);
    if (failed === 0) {
      toast.success(t("csv_import_success", { count: imported }));
      setStep("done");
    } else {
      toast.error(`${t("csv_import_error")} (${imported} ok, ${failed} failed)`);
    }
  }

  function reset() {
    setCsvHeaders([]);
    setCsvRows([]);
    setMapping({});
    setStep("upload");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{config.label ?? t("csv_import")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === "upload" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="csv-file-input">{t("csv_choose_file")}</Label>
            <input
              id="csv-file-input"
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="cursor-pointer text-sm file:mr-4 file:rounded file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-foreground hover:file:bg-primary/90"
            />
          </div>
        )}

        {step === "map" && (
          <>
            <p className="text-sm text-muted-foreground">
              {t("csv_map_columns")} ({csvRows.length} rows detected)
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2 pr-4 text-left font-medium">
                      {t("csv_csv_column")}
                    </th>
                    <th className="py-2 text-left font-medium">
                      {t("csv_table_field")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {csvHeaders.map((header) => (
                    <tr key={header} className="border-b">
                      <td className="py-2 pr-4 font-mono text-xs">{header}</td>
                      <td className="py-2">
                        <Select
                          value={mapping[header] ?? "__ignore__"}
                          onValueChange={(val) =>
                            setMapping((m) => ({ ...m, [header]: val }))
                          }
                        >
                          <SelectTrigger
                            id={`csv-map-${header}`}
                            className="h-8 w-full max-w-xs"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__ignore__">
                              {t("csv_ignore")}
                            </SelectItem>
                            {tableFields.map((f) => (
                              <SelectItem key={f} value={f}>
                                {f}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2">
              <Button
                id="csv-import-confirm-btn"
                onClick={handleImport}
                disabled={loading}
              >
                {loading ? t("csv_importing") : t("csv_import_confirm")}
              </Button>
              <Button variant="outline" onClick={reset}>
                {t("cancel")}
              </Button>
            </div>
          </>
        )}

        {step === "done" && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-green-600 dark:text-green-400">
              ✓ {t("csv_import_success", { count: csvRows.length })}
            </p>
            <Button variant="outline" onClick={reset} className="w-fit">
              {t("csv_import")} again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
