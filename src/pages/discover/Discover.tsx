import { localizedHref } from "../../lib/i18n/paths";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import { useState } from "react";
import {
  broadcastStatuses,
  countries,
  discoverPreview,
  genres,
  productionLanguages,
} from "../../lib/data/discover-preview";
import { searchText } from "../../lib/i18n/search-text";
import { AppAutocomplete } from "../../lib/ui/AppAutocomplete";
import { CatalogAutocomplete } from "../../lib/ui/CatalogAutocomplete";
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
  const { enabled, discovery } = useBootstrap();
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
  const section = params.get("section");
  const active = !!discovery?.results || Boolean(term) || selections.some(({ value }) => Boolean(value)) || section === "popular" || section === "new";
  const previewResults = enabled ? [] : discoverPreview.filter(
    (entry) =>
      searchText(entry.show.title).includes(term) &&
      (section !== "new" && section !== "popular" || entry.collection === section) &&
      selections.every(({ key, value }) => !value || entry[key] === value),
  );

  const pageSize = 36;
  const requestedPage = Number(params.get("page") ?? 1);
  const total = discovery?.results?.total ?? previewResults.length;
  const pages = discovery?.results?.pages ?? Math.max(1, Math.ceil(total / pageSize));
  const page = discovery?.results?.page ?? Math.min(pages, Number.isSafeInteger(requestedPage) ? Math.max(1, requestedPage) : 1);
  const pageNumbers = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((number) => number >= 1 && number <= pages).sort((left, right) => left - right);
  const results = enabled ? (discovery?.results?.items ?? []).map((item) => showFromWire(item))
    : previewResults.slice((page - 1) * pageSize, page * pageSize).map(({ show }) => show);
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
        <CatalogAutocomplete initialValue={query} filters={draft} />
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
            <h2 id="discover-results">{section === "new" ? tr.discoverNew : section === "popular" ? tr.popular : tr.discoverResults}</h2>
            <span className="muted">
              {total} {tr.discoverShowCount}
            </span>
          </div>
          {results.length ? (
            <>
              <ShowGrid shows={results} />
              {pages > 1 && <nav className="catalog-actions catalog-pagination" aria-label={tr.discoverResults}>
                {page > 1 && <AppLink variant="secondary" href={pageHref(page - 1)} rel="prev">{copy.previousResultPage}</AppLink>}
                <div className="catalog-page-numbers">
                  {pageNumbers.map((number, index) => (
                    <span key={number} className="catalog-page-number">
                      {index > 0 && number - pageNumbers[index - 1] > 1 && <span aria-hidden="true">…</span>}
                      <AppLink href={pageHref(number)} variant={number === page ? "primary" : "secondary"}
                        aria-current={number === page ? "page" : undefined}>{number}</AppLink>
                    </span>
                  ))}
                </div>
                {page < pages && <AppLink variant="secondary" href={pageHref(page + 1)} rel="next">{copy.nextResultPage}</AppLink>}
              </nav>}
            </>
          ) : (
            <p className="surface muted">{tr.noResults}</p>
          )}
        </section>
      ) : (
        <>
          <section className="home-section" aria-labelledby="discover-popular">
            <div className="section-heading">
              <h2 id="discover-popular">{tr.popular}</h2>
              <AppLink href="/discover?section=popular">{tr.all}</AppLink>
            </div>
            <ShowGrid
              shows={enabled ? (discovery?.popular?.items ?? []).map((item) => showFromWire(item))
                : discoverPreview.filter((entry) => entry.collection === "popular").slice(0, 12).map(({ show }) => show)}
            />
          </section>
          <section className="home-section" aria-labelledby="discover-new">
            <div className="section-heading">
              <h2 id="discover-new">{tr.discoverNew}</h2>
              <AppLink href="/discover?section=new">{tr.all}</AppLink>
            </div>
            <ShowGrid
              shows={enabled ? (discovery?.newShows?.items ?? []).map((item) => showFromWire(item))
                : discoverPreview.filter((entry) => entry.collection === "new").sort((a, b) => b.show.year - a.show.year).slice(0, 12).map(({ show }) => show)}
            />
          </section>
        </>
      )}
    </section>
  );
};
