import { Button } from "@/components/ui/button";
import { followSystemTheme, readThemePreference, saveThemePreference, type ThemePreference } from "@/lib/theme";
import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

const NEXT: Record<ThemePreference, ThemePreference> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<ThemePreference, string> = {
  system: "Theme: same as the system",
  light: "Theme: light",
  dark: "Theme: dark",
};

/**
 * Cycles between the system theme, light and dark.
 */
export function ThemeToggle({ className }: Readonly<{ className?: string }>) {
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference);
  // Only "system" reacts to the system setting changing
  useEffect(() => (preference === "system" ? followSystemTheme() : undefined), [preference]);

  const Icon = preference === "dark" ? Moon : preference === "light" ? Sun : Monitor;
  return (
    <Button
      variant="outline"
      className={className}
      title={LABEL[preference]}
      aria-label={LABEL[preference]}
      onClick={() => {
        const next = NEXT[preference];
        setPreference(next);
        saveThemePreference(next);
      }}
    >
      <Icon className="h-5 w-5" />
    </Button>
  );
}
