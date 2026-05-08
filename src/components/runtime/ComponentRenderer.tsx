"use client";

import "@/lib/i18n";
import DynamicForm from "./DynamicForm";
import DynamicTable from "./DynamicTable";
import {
  registerComponent,
  getComponent,
  type ComponentConfig,
  type RuntimeComponentProps,
} from "./ComponentRegistry";
import CSVImport from "@/components/features/CSVImport";
import { Component, type ErrorInfo, type ReactNode } from "react";

// ── Register built-in component types ────────────────────────────────────────
registerComponent("form", DynamicForm);
registerComponent("table", DynamicTable);
registerComponent("csv-import", CSVImport);

// ── Dashboard placeholder ─────────────────────────────────────────────────────
function DashboardComponent({ config }: RuntimeComponentProps) {
  return (
    <div className="rounded-lg border bg-card p-6 shadow-sm">
      <h2 className="text-lg font-semibold">{config.label ?? "Dashboard"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Dashboard layout — add form and table components to populate.
      </p>
    </div>
  );
}
registerComponent("dashboard", DashboardComponent);

// ── Error Boundary ─────────────────────────────────────────────────────────────
interface EBState {
  hasError: boolean;
  message: string;
}

class ComponentErrorBoundary extends Component<
  { children: ReactNode; componentType: string },
  EBState
> {
  constructor(props: { children: ReactNode; componentType: string }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): EBState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : "Unknown render error",
    };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(
      `[ComponentRenderer] Error in "${this.props.componentType}":`,
      error,
      info,
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-sm text-destructive">
          <strong>Render error</strong> in component &quot;{this.props.componentType}&quot;:{" "}
          {this.state.message}
        </div>
      );
    }
    return this.props.children;
  }
}

// ── ComponentRenderer ─────────────────────────────────────────────────────────
interface ComponentRendererProps {
  componentConfig: ComponentConfig;
  appId: string;
  userId: string;
}

export default function ComponentRenderer({
  componentConfig,
  appId,
  userId,
}: ComponentRendererProps) {
  const Comp = getComponent(componentConfig.type);

  return (
    <ComponentErrorBoundary componentType={componentConfig.type}>
      <Comp config={componentConfig} appId={appId} userId={userId} />
    </ComponentErrorBoundary>
  );
}
