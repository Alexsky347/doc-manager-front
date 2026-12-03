export type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "theme";
const darkQuery = () => globalThis.matchMedia("(prefers-color-scheme: dark)");

// The same choice is applied before the first paint by a script in index.html
export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(preference: ThemePreference) {
  const dark = preference === "dark" || (preference === "system" && darkQuery().matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function saveThemePreference(preference: ThemePreference) {
  try {
    if (preference === "system") {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, preference);
    }
  } catch {
    // Not saved: the choice still applies until the page is reloaded
  }
  applyTheme(preference);
}

/**
 * Follows the system setting (for the "system" preference). Returns the unsubscribe function.
 */
export function followSystemTheme(): () => void {
  const query = darkQuery();
  const onChange = () => applyTheme("system");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
