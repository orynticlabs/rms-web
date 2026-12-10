// Helpers for theme variants: a new theme (own id, content and colours) that reuses another
// package's approved components. Configs are deep-cloned; the base package is never mutated.
import type { ThemeConfig, ThemePageType } from "@/themes";

/** Merges `props` into the section `sectionId` on `page` (throws if it doesn't exist). */
export function patchSection(config: ThemeConfig, page: ThemePageType, sectionId: string, props: Record<string, unknown>): void {
  const section = config.pages[page]?.sections.find((s) => s.id === sectionId);
  if (!section) throw new Error(`Variant patch: no section “${sectionId}” on page “${page}”.`);
  section.props = { ...section.props, ...props };
}

/** Replaces the options of a select/font field (or a list item field via "list.item"). */
export function setFieldOptions(config: ThemeConfig, path: string, options: string[]): void {
  const [top, item] = path.split(":");
  const field = config.fields.find((f) => f.path === top);
  const target = item ? field?.itemFields?.find((f) => f.path === item) : field;
  if (!target) throw new Error(`Variant patch: no field “${path}”.`);
  target.options = options;
}
