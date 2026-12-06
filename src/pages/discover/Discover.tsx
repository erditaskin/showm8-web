import { localizedHref } from "../../lib/i18n/paths";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import { useState } from "react";
import { Search } from "lucide-react";
import {
  broadcastStatuses,
  countries,
  discoverPreview,
  genres,
  productionLanguages,
} from "../../lib/data/discover-preview";
import { searchText } from "../../lib/i18n/search-text";
import { AppAutocomplete } from "../../lib/ui/AppAutocomplete";
import { AppLink } from "../../lib/ui/AppLink";
import { ShowGrid } from "../../lib/ui/ShowGrid";

export const Discover = ({ params }: { params: URLSearchParams }) => {
  const { tr, locale } = useLocale();
  const copy = useExtras();
  const fields = [
    { key: "genre", values: genres, labels: tr.discoverGenres },
    { key: "country", values: countries, labels: tr.discoverCountries },
    {
      key: "language",
      values: productionLanguages,
      labels: copy.productionLanguages,
    },
    { key: "status", values: broadcastStatuses, labels: tr.discoverStatuses },
  ] as const;
  const { enabled, catalog } = useBootstrap();
  const data = enabled ? (catalog ?? []).map((record) => ({
    show: showFromWire(record), genre: record.metadata.genre, country: record.metadata.country,
    status: record.metadata.status, collection: record.metadata.collection ?? "popular", language: record.metadata.language,
  })) : discoverPreview;
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const term = searchText(query);
  const selections = fields.map(({ key, values }) => ({
    key,
    value:
      values.find(
        (value) => value === params.get(key === "language" ? "audio" : key),
      ) ?? "",
  }));
  const [draft, setDraft] = useState(() => ({
    genre: selections.find((entry) => entry.key === "genre")?.value ?? "",
    country: selections.find((entry) => entry.key === "country")?.value ?? "",
    language: selections.find((entry) => entry.key === "language")?.value ?? "",
    status: selections.find((entry) => entry.key === "status")?.value ?? "",
  }));
  const active =
    Boolean(term) || selections.some(({ value }) => Boolean(value));
  const results = data.filter(
    (entry) =>
      searchText(entry.show.title).includes(term) &&
      selections.every(({ key, value }) => !value || entry[key] === value),
  );

  const pageSize = 36;
  const requestedPage = Number(params.get("page") ?? 1);
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const page = Math.min(pages, Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1);
  const pageHref = (number: number) => {
    const next = new URLSearchParams(params);
    if (number === 1) next.delete("page");
    else next.set("page", String(number));
    return `/discover?${next}`;
  };

  return (
    <section className="discover-page" aria-labelledby="discover-heading">
      <div className="home-heading">
        <h1 id="discover-heading">{tr.discover}</h1>
      </div>
      <form
        className="surface discover-form"
        action={localizedHref("/discover", locale)}
        method="get"
        aria-label={tr.discoverFilters}
      >
        <div className="discover-form-search">
          <label htmlFor="discover-query">{tr.search}</label>
          <span className="discover-input">
            <Search size={18} aria-hidden="true" />
            <input
              id="discover-query"
              name="q"
              defaultValue={query}
              placeholder={tr.discoverPlaceholder}
              maxLength={100}
              type="search"
            />
          </span>
        </div>
        <div className="discover-fields">
          {fields.map(({ key, values, labels }) => (
            <AppAutocomplete
              key={key}
              label={
                key === "language" ? copy.language : tr.discoverFields[key]
              }
              name={key === "language" ? "audio" : key}
              value={draft[key]}
              onValueChange={(value) =>
                setDraft((current) => ({ ...current, [key]: value }))
              }
              options={[
                { value: "", label: tr.discoverFields.all },
                ...values.map((value) => ({
                  value,
                  label: (labels as Readonly<Record<string, string>>)[value],
                })),
              ]}
            />
          ))}
        </div>
        <div className="discover-form-actions">
          <button type="submit" className="app-link app-link--primary">
            {tr.discoverApply}
          </button>
          <AppLink href="/discover" variant="secondary">
            {tr.discoverClear}
          </AppLink>
        </div>
      </form>
      {active ? (
        <section className="home-section" aria-labelledby="discover-results">
          <div className="section-heading">
            <h2 id="discover-results">{tr.discoverResults}</h2>
            <span className="muted">
              {results.length} {tr.discoverShowCount}
            </span>
          </div>
          {results.length ? (
            <>
              <ShowGrid shows={results.slice((page - 1) * pageSize, page * pageSize).map(({ show }) => show)} />
              {pages > 1 && <nav className="catalog-actions" aria-label={tr.discoverResults}>
                {page > 1 && <AppLink href={pageHref(page - 1)}>{copy.previousResultPage}</AppLink>}
                <span>{page} / {pages}</span>
                {page < pages && <AppLink href={pageHref(page + 1)}>{copy.nextResultPage}</AppLink>}
              </nav>}
            </>
          ) : (
            <p className="surface muted">{tr.noResults}</p>
          )}
        </section>
      ) : (
        <>
          <section className="home-section" aria-labelledby="discover-popular">
            <h2 id="discover-popular">{tr.popular}</h2>
            <ShowGrid
              shows={data
                .filter((entry) => entry.collection === "popular").slice(0, 24)
                .map(({ show }) => show)}
            />
          </section>
          <section className="home-section" aria-labelledby="discover-new">
            <h2 id="discover-new">{tr.discoverNew}</h2>
            <ShowGrid
              shows={data
                .filter((entry) => entry.collection === "new").sort((a, b) => b.show.year - a.show.year).slice(0, 24)
                .map(({ show }) => show)}
            />
          </section>
        </>
      )}
    </section>
  );
};
