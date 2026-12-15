// Theme Hub public API (client-safe), installed from OryCMS (orynticlabs-web). Trimmed to the
// static package registry — this app has no database yet, so the live editor/upload surface
// (theme.store, registration, customer config persistence) is not installed; see
// Restaurant&CaféManagementOS/AGENTS.md "Plan-wise feature gating" for the DB-backed plan.
export * from "./theme.types";
export * from "./theme.constants";
export { COMPONENT_REGISTRIES, THEME_PACKAGES, isThemeInstalled, packageThemes, resolveThemeConfig } from "./theme.registry";
export { planIdFor, customerAvailability, canRemovePlatformCredit } from "./server/theme.availability";
