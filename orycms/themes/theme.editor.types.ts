// Theme Editor (Step 2) contracts. A customer's theme configuration is a separate copy of
// the theme's defaults: editing it never touches the registered package configuration.

import type { ThemeConfig, ThemeConfigField, ThemePageConfig, ThemePageType, ThemeSettings } from "./theme.types";

/** The registered theme's configuration (theme.config.json). Read-only for the editor. */
export type ThemeDefaultConfig = Readonly<ThemeConfig>;

/** One workspace's (customer's) customized copy of a theme. */
export interface CustomerThemeConfig {
  schemaVersion: 1;
  workspaceId: string;
  themeId: string;
  /** Theme version the copy was created from, to detect upgrades later. */
  themeVersion: string;
  settings: ThemeSettings;
  pages: Partial<Record<ThemePageType, ThemePageConfig>>;
  updatedAt: string;
}

/** What the right-hand panel is editing. */
export type EditorSelection =
  | { kind: "global" }
  | { kind: "page"; page: ThemePageType }
  | { kind: "section"; page: ThemePageType; sectionId: string };

/** An editable property plus where its value lives. */
export interface EditablePropertyDefinition {
  field: ThemeConfigField;
  scope: "settings" | "section";
  /** For section scope: the section instance id. */
  sectionId?: string;
}

export type SaveState =
  | { status: "saved"; savedAt: string | null }
  | { status: "dirty" }
  | { status: "saving" }
  | { status: "error"; message: string };

export interface FieldError {
  /** "settings.colors.primary" or "section:<id>.heading" (list items: ".items.0.title"). */
  key: string;
  label: string;
  message: string;
  selection: EditorSelection;
}

/** Mock customer workspace (OryCMS has no workspace model yet). */
export interface MockWorkspace {
  id: string;
  name: string;
  productId: string;
  planId: string;
  owner: string;
}
