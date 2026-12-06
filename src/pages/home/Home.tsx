import { FriendSuggestions } from "../../lib/layout/SocialRail";
import { genreLabel, synopsisLabel } from "../../lib/i18n/catalog-copy";
import { useLocale } from "../../lib/i18n/locale";
import { ArrowRight, Play } from "lucide-react";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { featured, shows } from "../../lib/data/catalog";
import { homePreview, type HomePreview } from "../../lib/data/home-preview";
import { showPath } from "../../lib/router/routes";
import { AppLink } from "../../lib/ui/AppLink";
import { ShowGrid } from "../../lib/ui/ShowGrid";
import { FriendActivity } from "./components/FriendActivity";
import { WatchNext } from "./components/WatchNext";

export const Home = () => {
  const { tr, locale } = useLocale();
  const bootstrap = useBootstrap();
  const data = bootstrap.enabled
    ? (bootstrap.reference?.home as HomePreview | undefined) ?? { watchNext: [], notStarted: [] }
    : homePreview;
  const catalog = bootstrap.enabled ? (bootstrap.catalog ?? []).map((item) => showFromWire(item)) : shows;
  const highlight = bootstrap.enabled ? catalog[0] : featured;
  const metadata = bootstrap.catalog?.[0]?.metadata;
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
