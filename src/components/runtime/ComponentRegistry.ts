"use client";

import type { ComponentType } from "react";
import UnknownComponent from "./UnknownComponent";

export type ComponentConfig = {
  type: string;
  source?: string;
  target?: string;
  label?: string;
  [key: string]: unknown;
};

export type RuntimeComponentProps = {
  config: ComponentConfig;
  appId: string;
  userId: string;
};

type Registry = Map<string, ComponentType<RuntimeComponentProps>>;

const registry: Registry = new Map();

/** Register a new component type — call this from feature files */
export function registerComponent(
  type: string,
  component: ComponentType<RuntimeComponentProps>,
): void {
  registry.set(type, component);
}

/** Look up a registered component, falling back to UnknownComponent */
export function getComponent(
  type: string,
): ComponentType<RuntimeComponentProps> {
  return registry.get(type) ?? UnknownComponent;
}

// ── Bootstrap built-in types lazily to avoid circular imports ────────────────
// These are registered when the module is first evaluated on the client.
// Using dynamic imports here would create circular deps with the registry itself,
// so we use synchronous requires via module augmentation in the page layer instead.
// See: ComponentRenderer.tsx which triggers the imports.
