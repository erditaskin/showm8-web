import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useBootstrap } from "../api/bootstrap";
import { discoverPreview } from "../data/discover-preview";
import { useLocale } from "../i18n/locale";
import { searchText } from "../i18n/search-text";
import { AppAutocomplete } from "./AppAutocomplete";

export const CatalogAutocomplete = ({ initialValue = "", filters, compact = false }: {
  initialValue?: string;
  filters?: { genre: string; country: string; language: string; status: string };
  compact?: boolean;
}) => {
  const { tr } = useLocale();
  const { enabled } = useBootstrap();
  const field = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState(initialValue);
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [input]);
  const params = new URLSearchParams({ mode: "suggestions", q: search });
  if (filters) {
    params.set("genre", filters.genre);
    params.set("country", filters.country);
    params.set("audio", filters.language);
    params.set("status", filters.status);
  }
  const suggestions = useQuery({
    queryKey: ["catalog-suggestions", params.toString()],
    enabled: enabled && search.length >= 2,
    staleTime: 30_000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/v1/catalog/browse?${params}`, { signal });
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      return response.json() as Promise<{ items: { slug: string; title: string; year: number }[] }>;
    },
  });
  const hints = input.trim().length < 2 ? [] : enabled
    ? (search === input.trim() ? suggestions.data?.items ?? [] : [])
    : discoverPreview.map(({ show }) => show).filter((show) => searchText(show.title).includes(searchText(input))).slice(0, 8);
  const chooseTitle = (title: string) => {
    const form = field.current?.closest("form");
    if (!form) return;
    const target = new URL(form.action);
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && value) target.searchParams.set(key, value);
    });
    target.searchParams.set("q", title);
    window.location.assign(target);
  };
  return (
    <div ref={field}>
      <AppAutocomplete label={tr.search} name="q" value={input} onValueChange={setInput}
        freeText hideLabel={compact} placeholder={compact ? tr.search : tr.discoverPlaceholder} maxLength={100}
        onOptionSelect={chooseTitle}
        options={hints.map(({ slug, title, year }) => ({ value: slug, label: `${title} · ${year}`, inputValue: title }))}
      />
    </div>
  );
};
