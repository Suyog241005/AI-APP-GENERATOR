"use client";

import "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { RuntimeComponentProps } from "./ComponentRegistry";

export default function DynamicTable({ config, userId }: RuntimeComponentProps) {
  const { t } = useTranslation();
  const tableName = config.source ?? "";

  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchRows = useCallback(async () => {
    if (!tableName) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch(`/api/dynamic/${tableName}`, {
        headers: { "x-user-id": userId },
      });
      const data = (await res.json()) as Record<string, unknown>[] | { error: string };
      if (!res.ok) throw new Error((data as { error: string }).error);
      setRows(data as Record<string, unknown>[]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("error");
      setFetchError(msg);
    } finally {
      setLoading(false);
    }
  }, [tableName, userId, t]);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  async function handleDelete(id: string) {
    if (!confirm(t("table_delete_confirm"))) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/dynamic/${tableName}?id=${id}`, {
        method: "DELETE",
        headers: { "x-user-id": userId },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Unknown error");
      toast.success(t("table_delete_success"));
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("table_delete_error");
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  }

  // Derive column headers from the first row
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-2">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-8 w-full" />
          ))}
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
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noData")}</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((col) => (
                    <TableHead key={col} className="capitalize">
                      {col}
                    </TableHead>
                  ))}
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const rowId = String(row.id ?? "");
                  return (
                    <TableRow key={rowId}>
                      {columns.map((col) => (
                        <TableCell key={col}>
                          {row[col] === null || row[col] === undefined
                            ? "—"
                            : String(row[col])}
                        </TableCell>
                      ))}
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={deletingId === rowId}
                          onClick={() => handleDelete(rowId)}
                          aria-label={t("delete")}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
