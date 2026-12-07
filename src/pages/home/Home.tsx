import { FriendSuggestions } from "../../lib/layout/SocialRail";
import { genreLabel, synopsisLabel } from "../../lib/i18n/catalog-copy";
import { useLocale } from "../../lib/i18n/locale";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { ArrowRight, Play } from "lucide-react";
import { showFromWire, useBootstrap, type HomeCatalogPage } from "../../lib/api/bootstrap";
import { useExtras } from "../../lib/i18n/extras";
import { featured, shows } from "../../lib/data/catalog";
import { homePreview, type HomePreview } from "../../lib/data/home-preview";
import { showPath } from "../../lib/router/routes";
import { AppLink } from "../../lib/ui/AppLink";
import { ShowGrid } from "../../lib/ui/ShowGrid";
import { FriendActivity } from "./components/FriendActivity";
import { WatchNext } from "./components/WatchNext";

export const Home = () => {
  const { tr, locale } = useLocale();
  const copy = useExtras();
  const bootstrap = useBootstrap();
  const data = bootstrap.enabled
    ? (bootstrap.reference?.home as HomePreview | undefined) ?? { watchNext: [], notStarted: [] }
    : homePreview;
  const more = useRef<HTMLDivElement>(null);
  const catalogQuery = useInfiniteQuery({
    queryKey: ["home-catalog"],
    enabled: bootstrap.enabled,
    initialPageParam: null as string | null,
    initialData: bootstrap.homeCatalog ? { pages: [bootstrap.homeCatalog], pageParams: [null] } : undefined,
    staleTime: 60_000,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams({ mode: "home" });
      if (pageParam) params.set("cursor", pageParam);
      const response = await fetch(`/api/v1/catalog/browse?${params}`, { signal });
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      return response.json() as Promise<HomeCatalogPage>;
    },
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const { fetchNextPage, hasNextPage, isFetching, isError } = catalogQuery;
  useEffect(() => {
    const target = more.current;
    if (!target || !hasNextPage || isFetching || isError || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage({ cancelRefetch: false });
    }, { rootMargin: "180px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetching, isError]);
  const records = catalogQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const catalog = bootstrap.enabled ? Array.from(new Map(records.map((item) => [item.slug, item])).values(), (item) => showFromWire(item)) : shows;
  const highlight = bootstrap.enabled ? catalog[0] : featured;
  const metadata = records[0]?.metadata;
  const summary = bootstrap.enabled ? (locale === "en" ? metadata?.synopsisEn ?? metadata?.synopsis : metadata?.synopsis) : featured.summary;

  return (
    <>
      <div className="home-dashboard">
        <div className="home-feed-column">
          <div className="home-heading">
            <h1>{tr.home}</h1>
          </div>
          <FriendActivity />
          <section
            className="home-section"
            aria-labelledby="home-discover-heading"
          >
            <div className="section-heading">
              <h2 id="home-discover-heading">{tr.discover}</h2>
              <AppLink href="/discover">
                {tr.all}
                <ArrowRight size={16} aria-hidden="true" />
              </AppLink>
            </div>
            {highlight && <section
              className="featured home-featured"
              aria-label={tr.feature}
              style={{
                backgroundImage: `linear-gradient(90deg,#111d20 4%,#111d20d9 34%,#111d2033 100%),url("${highlight.poster}")`,
              }}
            >
              <div className="featured-content">
                <span className="feature-label">{tr.feature}</span>
                <h3>{highlight.title}</h3>
                <p className="featured-meta">
                  {highlight.year} · {genreLabel(highlight, locale)}
                </p>
                <p>{bootstrap.enabled ? summary : synopsisLabel(highlight, summary, locale)}</p>
                <AppLink href={showPath(highlight.slug)} variant="primary">
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  {tr.details}
                </AppLink>
              </div>
            </section>}
            <h3 className="discovery-subheading">{tr.popular}</h3>
            <ShowGrid shows={catalog} />
            {bootstrap.enabled && (hasNextPage || isError) && (
              <div className="catalog-actions" ref={more}>
                {isError && <p role="status">{copy.catalogLoadError}</p>}
                <button type="button" className="app-link app-link--secondary" disabled={isFetching}
                  onClick={() => void (hasNextPage ? fetchNextPage({ cancelRefetch: false }) : catalogQuery.refetch())}>
                  {isFetching ? copy.loading : isError ? copy.catalogRetry : copy.catalogLoadMore}
                </button>
              </div>
            )}
          </section>
        </div>
        <aside className="social-right home-right">
          <FriendSuggestions />
          {(!bootstrap.enabled || bootstrap.viewer) && <WatchNext watchNext={data.watchNext} notStarted={data.notStarted} />}
        </aside>
      </div>
    </>
  );
};
