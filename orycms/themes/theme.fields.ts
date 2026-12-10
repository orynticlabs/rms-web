// Pure helpers for reading, writing and validating editable theme values.

import type { ThemeConfigField, ThemeSectionInstance } from "./theme.types";
import type { CustomerThemeConfig, EditorSelection, FieldError } from "./theme.editor.types";
import { isAllowedAsset } from "./theme.assets";

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[key] : undefined), obj);
}

/** Immutable set: returns a new object with `path` replaced; siblings keep their references. */
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split(".");
  const base = (obj && typeof obj === "object" ? obj : {}) as Record<string, unknown>;
  const clone = (Array.isArray(base) ? [...base] : { ...base }) as Record<string, unknown>;
  clone[head] = rest.length ? setPath(base[head], rest.join("."), value) : value;
  return clone as T;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Links customers may set: web (http/https), email, phone, or a path on the same site. Never javascript:/data:. */
export function isSafeUrl(value: string): boolean {
  if (/^\/(?!\/)[^\s]*$/.test(value)) return true; // site path, not protocol-relative
  if (/^tel:\+?[0-9 ()-]{3,20}$/.test(value)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+$/.test(value)) return true;
  try {
    const u = new URL(value);
    return (u.protocol === "https:" || u.protocol === "http:") && !!u.hostname && !/\s/.test(value);
  } catch {
    return false;
  }
}

/** Validates one value against its field definition. Returns an error message or null. */
export function validateFieldValue(field: ThemeConfigField, value: unknown): string | null {
  const empty = value === undefined || value === null || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && value.length === 0);
  if (empty) {
    if (field.required) return `${field.label} is required.`;
    if (field.type === "list" || field.type === "stringList") return field.min ? `Add at least ${field.min} ${field.min === 1 ? "item" : "items"}.` : null;
    return null;
  }
  switch (field.type) {
    case "text":
    case "textarea":
      if (typeof value !== "string") return `${field.label} must be text.`;
      if (field.maxLength && value.length > field.maxLength) return `${field.label} must be ${field.maxLength} characters or fewer.`;
      return null;
    case "url":
      if (typeof value !== "string") return `${field.label} must be a link.`;
      if (value.length > (field.maxLength ?? 300)) return `${field.label} is too long.`;
      return isSafeUrl(value) ? null : `${field.label} must start with https://, mailto:, tel: or /.`;
    case "color":
      return typeof value === "string" && HEX.test(value) ? null : `${field.label} must be a hex colour like #FF5500.`;
    case "font":
    case "select":
      return typeof value === "string" && (!field.options || field.options.includes(value)) ? null : `Choose a valid ${field.label.toLowerCase()}.`;
    case "number": {
      if (typeof value !== "number" || Number.isNaN(value)) return `${field.label} must be a number.`;
      if (field.min !== undefined && value < field.min) return `${field.label} must be at least ${field.min}.`;
      if (field.max !== undefined && value > field.max) return `${field.label} must be at most ${field.max}.`;
      return null;
    }
    case "boolean":
      return typeof value === "boolean" ? null : `${field.label} must be on or off.`;
    case "image":
      return typeof value === "string" && isAllowedAsset(value) ? null : `${field.label} must be chosen from the media library or an uploaded image.`;
    case "stringList": {
      if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) return `${field.label} must be a list of text.`;
      if (field.min !== undefined && value.length < field.min) return `Add at least ${field.min} ${field.label.toLowerCase()}.`;
      if (field.max !== undefined && value.length > field.max) return `Use at most ${field.max} ${field.label.toLowerCase()}.`;
      if (value.some((v) => !String(v).trim())) return `${field.label} can't contain empty entries.`;
      if (field.maxLength && value.some((v) => String(v).length > field.maxLength!)) return `Each entry must be ${field.maxLength} characters or fewer.`;
      return null;
    }
    case "list": {
      if (!Array.isArray(value)) return `${field.label} must be a list.`;
      if (field.min !== undefined && value.length < field.min) return `Add at least ${field.min} ${field.min === 1 ? "item" : "items"}.`;
      if (field.max !== undefined && value.length > field.max) return `Use at most ${field.max} items.`;
      return null;
    }
  }
}

function collect(
  out: FieldError[],
  field: ThemeConfigField,
  value: unknown,
  key: string,
  selection: EditorSelection,
  labelPrefix = "",
) {
  const msg = validateFieldValue(field, value);
  if (msg) out.push({ key, label: labelPrefix + field.label, message: msg, selection });
  if (field.type === "list" && Array.isArray(value) && field.itemFields) {
    value.forEach((item, i) => {
      for (const f of field.itemFields!) {
        collect(out, f, (item as Record<string, unknown>)?.[f.path], `${key}.${i}.${f.path}`, selection, `${labelPrefix}${field.label} #${i + 1} · `);
      }
    });
  }
}

/** Every validation error in a customer config, each pointing at where to fix it. */
export function validateCustomerConfig(
  config: CustomerThemeConfig,
  fields: ThemeConfigField[],
  sectionFields: Partial<Record<ThemeSectionInstance["type"], ThemeConfigField[]>>,
): FieldError[] {
  const out: FieldError[] = [];
  for (const f of fields) collect(out, f, getPath(config.settings, f.path), `settings.${f.path}`, { kind: "global" });
  for (const [page, pageCfg] of Object.entries(config.pages)) {
    for (const s of pageCfg?.sections ?? []) {
      const sel: EditorSelection = { kind: "section", page: page as never, sectionId: s.id };
      for (const f of sectionFields[s.type] ?? []) collect(out, f, s.props[f.path], `section:${page}:${s.id}.${f.path}`, sel);
    }
  }
  return out;
}

/** Blank value for a new list item, from its item field definitions. */
export function emptyItem(fields: ThemeConfigField[] = []): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((f) => [f.path, f.type === "number" ? f.min ?? 0 : f.type === "boolean" ? false : f.type === "select" || f.type === "font" ? f.options?.[0] ?? "" : ""]),
  );
}
