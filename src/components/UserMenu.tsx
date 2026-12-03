import { useAuth } from "@/contexts/useAuth";
import { changeLanguage, LANGUAGES, type Language } from "@/i18n";
import { followSystemTheme, readThemePreference, saveThemePreference, type ThemePreference } from "@/lib/theme";
import { ChevronDown, Languages, LogOut, Monitor, Moon, Palette, Shield, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const THEMES = [
  { value: "system", icon: Monitor },
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
] as const satisfies readonly { value: ThemePreference; icon: unknown }[];

// Each language is named in itself, so that it can be found whatever the current one
const LANGUAGE_NAMES: Record<Language, string> = { fr: "Français", en: "English" };

/**
 * Account menu of the signed-in user: administration, theme, language and logout.
 */
export function UserMenu() {
  const { t, i18n } = useTranslation();
  const { username, isAdmin, logout } = useAuth();
  const [theme, setTheme] = useState<ThemePreference>(readThemePreference);
  // Only "system" reacts to the system setting changing
  useEffect(() => (theme === "system" ? followSystemTheme() : undefined), [theme]);

  const name = username ?? "";
  const chooseTheme = (preference: ThemePreference) => {
    setTheme(preference);
    saveThemePreference(preference);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 px-2 md:h-11 md:px-3" aria-label={t("header.account", { name })}>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-semibold uppercase text-primary-foreground"
            aria-hidden="true"
          >
            {name.charAt(0) || "?"}
          </span>
          <span className="hidden max-w-40 truncate lg:inline">{name}</span>
          <ChevronDown className="hidden h-4 w-4 text-muted-foreground lg:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate text-sm text-foreground">{name}</DropdownMenuLabel>
        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin">
              <Shield aria-hidden="true" />
              {t("header.admin")}
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="flex items-center gap-2">
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          {t("header.theme")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} aria-label={t("header.theme")}>
          {THEMES.map(({ value, icon: Icon }) => (
            // Stays open: the effect of the choice shows behind the menu
            <DropdownMenuRadioItem
              key={value}
              value={value}
              onSelect={(event) => {
                event.preventDefault();
                chooseTheme(value);
              }}
            >
              <Icon aria-hidden="true" />
              {t(`theme.${value}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />
        <DropdownMenuLabel className="flex items-center gap-2">
          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
          {t("header.language")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup value={i18n.language} aria-label={t("header.language")}>
          {LANGUAGES.map((language) => (
            <DropdownMenuRadioItem
              key={language}
              value={language}
              lang={language}
              onSelect={(event) => {
                event.preventDefault();
                changeLanguage(language);
              }}
            >
              <span className="w-4 text-xs font-semibold uppercase text-muted-foreground" aria-hidden="true">
                {language}
              </span>
              {LANGUAGE_NAMES[language]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => logout()}>
          <LogOut aria-hidden="true" />
          {t("header.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
