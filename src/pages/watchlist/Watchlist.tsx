import { useLocale } from "../../lib/i18n/locale";
import { useWatchlist } from "../../lib/data/useWatchlist";
import { Check, Circle, CirclePause, Play, X } from "lucide-react";
import {
  watchlistFilter,
  watchlistStatuses,
} from "../../lib/data/watchlist-preview";
import { showPath, watchlistPath } from "../../lib/router/routes";
import { AppLink } from "../../lib/ui/AppLink";

const icons = {
  watching: Play,
  "not-started": Circle,
  completed: Check,
  paused: CirclePause,
  dropped: X,
};
const filters = ["all", ...watchlistStatuses] as const;

export const Watchlist = ({ status }: { status: string | null }) => {
  const { tr } = useLocale();
  const filter = watchlistFilter(status);
  const { entries } = useWatchlist();
  const visible =
    filter === "all"
      ? entries
      : entries.filter((entry) => entry.status === filter);

  return (
    <section className="watch-archive" aria-labelledby="watch-archive-heading">
      <div className="home-heading">
        <h1 id="watch-archive-heading">{tr.watchlist}</h1>
      </div>
      <nav className="watch-archive-filters" aria-label={tr.watchlistFilters}>
        {filters.map((value) => {
          const count =
            value === "all"
              ? entries.length
              : entries.filter((entry) => entry.status === value).length;
          const href =
            value === "all"
              ? watchlistPath
              : `${watchlistPath}?status=${value}`;
          return (
            <AppLink
              href={href}
              aria-current={filter === value ? "page" : undefined}
              key={value}
            >
              {tr.watchlistStatus[value]} <span>{count}</span>
            </AppLink>
          );
        })}
      </nav>
      {visible.length ? (
        <ul className="watch-archive-grid">
          {visible.map(({ show, status }) => {
            const StatusIcon = icons[status];
            return (
              <li key={show.slug}>
                <AppLink
                  href={showPath(show.slug)}
                  className={`watch-archive-card watch-archive-card--${status}`}
                >
                  <div
                    className="show-poster watch-archive-poster"
                    style={{ backgroundColor: show.color }}
                  >
                    <img src={show.poster} alt="" width="200" height="300" />
                  </div>
                  <strong>{show.title}</strong>
                  <span className="watch-archive-status">
                    <StatusIcon size={13} aria-hidden="true" />
                    {tr.watchlistStatus[status]}
                  </span>
                </AppLink>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="surface muted">{tr.watchlistEmpty}</p>
      )}
    </section>
  );
};
