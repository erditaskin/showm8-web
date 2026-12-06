import { useLocale } from "../../../lib/i18n/locale";
import { ChevronRight, Grid2X2, ListVideo } from "lucide-react";
import type { HomePreview } from "../../../lib/data/home-preview";
import { episodePath, watchlistPath } from "../../../lib/router/routes";
import { AppLink } from "../../../lib/ui/AppLink";

const episodeCode = (season: number, episode: number) =>
  `S${String(season).padStart(2, "0")} | E${String(episode).padStart(2, "0")}`;

export const WatchNext = ({
  watchNext,
  notStarted,
}: Pick<HomePreview, "watchNext" | "notStarted">) => {
  const { tr } = useLocale();
  return (
    <section aria-labelledby="watch-next-heading">
      <div className="dashboard-heading">
        <h2 id="watch-next-heading">
          <ListVideo size={20} aria-hidden="true" />
          {tr.next}
        </h2>
        <AppLink
          href={watchlistPath}
          className="watch-archive-entry"
          title={tr.watchlist}
          aria-label={tr.watchlist}
        >
          <Grid2X2 size={18} aria-hidden="true" />
        </AppLink>
      </div>
      <div className="watch-groups">
        {[
          { label: tr.continueWatching, items: watchNext },
          { label: tr.notStarted, items: notStarted },
        ].map(({ label, items }) => (
          <section className="watch-group" key={label}>
            <h3>{label}</h3>
            <ul className="watch-list">
              {items.map(({ show, network }) => (
                <li key={show.slug}>
                  <AppLink
                    className="watch-card"
                    href={episodePath(show.slug, show.season, show.number)}
                  >
                    <span
                      className="watch-still"
                      style={{ backgroundColor: show.color }}
                    >
                      <img src={show.poster} alt="" />
                    </span>
                    <span className="watch-details">
                      <span className="watch-topline">
                        <strong>{show.title}</strong>
                        <span>{network}</span>
                      </span>
                      <span className="watch-code">
                        {episodeCode(show.season, show.number)}
                      </span>
                      <span className="watch-title">{show.episode}</span>
                    </span>
                    <ChevronRight
                      size={16}
                      className="watch-arrow"
                      aria-hidden="true"
                    />
                  </AppLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
};
