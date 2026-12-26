// The colours chosen for this browser: the system's, or always day's or night's.
export const THEME_COOKIE = "theme";
export type Theme = "system" | "day" | "night";

export const isTheme = (value: unknown): value is "day" | "night" =>
  value === "day" || value === "night";
