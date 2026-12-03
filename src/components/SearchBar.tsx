import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SearchBarProps {
  readonly query: string;
  readonly onChange: (query: string) => void;
  // Shown under the field while there is a query: results or "searching"
  readonly status?: string;
}

export function SearchBar({ query, onChange, status }: Readonly<SearchBarProps>) {
  const { t } = useTranslation();
  return (
    <div className="mb-6">
      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
        <Input
          type="search"
          placeholder={t("search.placeholder")}
          aria-label={t("search.placeholder")}
          value={query}
          onChange={(e) => onChange(e.target.value)}
          className="pl-10 pr-10 h-11 text-base [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={t("search.clear")}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {query && status && (
        <p className="text-sm text-muted-foreground text-center mt-2" aria-live="polite">
          {status}
        </p>
      )}
    </div>
  );
}
