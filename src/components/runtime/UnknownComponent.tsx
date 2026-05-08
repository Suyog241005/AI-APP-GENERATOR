"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RuntimeComponentProps } from "./ComponentRegistry";

/** Rendered when a component type is not found in the registry. Never throws. */
export default function UnknownComponent({ config }: RuntimeComponentProps) {
  return (
    <Card className="border-dashed border-yellow-400 bg-yellow-50 dark:bg-yellow-950/20">
      <CardHeader>
        <CardTitle className="text-sm font-mono text-yellow-700 dark:text-yellow-400">
          ⚠ Unknown component
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xs text-yellow-600 dark:text-yellow-500">
          Component type <code className="font-mono font-bold">&quot;{config.type}&quot;</code> is
          not registered.
        </p>
        <pre className="mt-2 max-h-40 overflow-auto rounded bg-yellow-100 p-2 text-xs dark:bg-yellow-900/30">
          {JSON.stringify(config, null, 2)}
        </pre>
      </CardContent>
    </Card>
  );
}
