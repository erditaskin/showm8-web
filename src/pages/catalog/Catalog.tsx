import { localizedHref } from "../../lib/i18n/paths";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { useBootstrap } from "../../lib/api/bootstrap";
import { Credits } from "../credits/Credits";
import { useProfileActivity } from "../../lib/data/useProfileActivity";
import { activityKey } from "../../lib/data/profile-activity";
import { z } from "zod";
import { useWatchlist } from "../../lib/data/useWatchlist";
import { watchlistStatuses } from "../../lib/data/watchlist-preview";
import { genreLabel, synopsisLabel } from "../../lib/i18n/catalog-copy";
import { useLocale } from "../../lib/i18n/locale";
import { useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Circle, Play } from "lucide-react";
import type { Show } from "../../lib/data/catalog";
import {
  catalogPreview,
  episodeKey,
} from "../../lib/data/catalog-detail-preview";
import { episodePath, showPath } from "../../lib/router/routes";
import { AppSelect } from "../../lib/ui/AppSelect";
import { AppLink } from "../../lib/ui/AppLink";
import { Discussion } from "./components/Discussion";
import { EpisodeDetail } from "./components/EpisodeDetail";

const tabs = ["about", "episodes"] as const;
type Tab = (typeof tabs)[number];

const progressSchema = z.object({
  watched: z.array(z.string()),
  listed: z.boolean(),
  rating: z.number().int().min(0).max(10),
  seasonRatings: z
    .record(z.string(), z.number().int().min(0).max(10))
    .default({}),
  watchedDates: z
    .record(z.string(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/u))
    .default({}),
});
type Progress = z.infer<typeof progressSchema>;
const todayInTürkiye = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Istanbul",
    dateStyle: "short",
  }).format(new Date());

export const Catalog = ({
  show,
  season,
  episode,
  episodeTitle,
}: {
  show: Show;
  season?: string;
  episode?: string;
  episodeTitle?: string;
}) => {
  const { socialTr, tr, locale } = useLocale();
  const activity = useProfileActivity();
  const { choices, setStatus } = useWatchlist();
  const { detail, enabled, viewer } = useBootstrap();
  const fixture = catalogPreview(show);
  const { seasons, synopsis } = detail?.slug === show.slug ? { seasons: detail.seasons, synopsis: locale === "en" ? detail.metadata.synopsisEn ?? detail.metadata.synopsis : detail.metadata.synopsis } : fixture;
  const [tab, setTab] = useState<Tab>(
    season && !episode ? "episodes" : "about",
  );
  const tabButtons = useRef<Partial<Record<Tab, HTMLButtonElement>>>({});
  const defaults: Progress = {
    watched: seasons
      .filter((item) => item.number < show.season)
      .flatMap((item) =>
        item.episodes.map((entry) => episodeKey(item.number, entry.number)),
      ),
    listed: false,
    rating: 0,
    seasonRatings: {},
    watchedDates: {},
  };
  const [progress, setProgress] = usePreviewState(`progress:${show.slug}`, progressSchema, defaults, { ...defaults, watched: [] });
  const updateProgress = (next: Progress) => {
    if (enabled && !viewer) { window.location.assign(localizedHref("/login", locale)); return; }
    return setProgress(() => next);
  };

  const allEntries = seasons.flatMap((item) =>
    item.episodes.map((entry) => ({ ...entry, season: item.number })),
  );
  const shownSeasons =
    season && !episode
      ? seasons.filter((item) => item.number === Number(season))
      : seasons;
  const entries = allEntries.filter(
    (item) => !season || Boolean(episode) || item.season === Number(season),
  );
  const watchedCount = entries.filter((item) =>
    progress.watched.includes(episodeKey(item.season, item.number)),
  ).length;
  const next = entries.find(
    (item) => !progress.watched.includes(episodeKey(item.season, item.number)),
  );

  const toggleWatched = (seasonNumber: number, episodeNumber: number) => {
    const key = episodeKey(seasonNumber, episodeNumber);
    const watched = progress.watched.includes(key)
      ? progress.watched.filter((item) => item !== key)
      : [...progress.watched, key];
    const watchedDates = { ...progress.watchedDates };
    if (watched.includes(key)) watchedDates[key] = todayInTürkiye();
    else delete watchedDates[key];
    updateProgress({ ...progress, watched, watchedDates });
    const target = {
      slug: show.slug,
      season: seasonNumber,
      episode: episodeNumber,
    };
    const id = activityKey("watch", target);
    if (watched.includes(key))
      activity.record({
        id,
        target,
        kind: "watch",
        date: new Date().toISOString(),
      });
    else activity.remove(id);
    setStatus(
      show.slug,
      allEntries.every((item) =>
        watched.includes(episodeKey(item.season, item.number)),
      )
        ? "completed"
        : watched.length
          ? "watching"
          : "not-started",
      false,
    );
  };

  const heading =
    episodeTitle ?? (season ? `${tr.season} ${season}` : show.title);
  const navigateTabs = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Partial<Record<string, Tab>> = {
      Home: "about",
      End: "episodes",
      ArrowRight: tab === "about" ? "episodes" : "about",
      ArrowLeft: tab === "about" ? "episodes" : "about",
    };
    const requested = keys[event.key];
    if (!requested) return;
    event.preventDefault();
    setTab(requested);
    tabButtons.current[requested]?.focus();
  };

  if (episode && season) {
    const watched = progress.watched.includes(
      episodeKey(Number(season), Number(episode)),
    );
    return (
      <EpisodeDetail
        key={`${show.slug}:${season}:${episode}`}
        show={show}
        season={Number(season)}
        episode={Number(episode)}
        title={heading}
        watched={watched}
        watchedDate={
          progress.watchedDates[episodeKey(Number(season), Number(episode))] ??
          ""
        }
        maxWatchedDate={todayInTürkiye}
        onChangeWatchedDate={(value) => {
          if (!/^\d{4}-\d{2}-\d{2}$/u.test(value) || value > todayInTürkiye())
            return;
          updateProgress({
            ...progress,
            watchedDates: {
              ...progress.watchedDates,
              [episodeKey(Number(season), Number(episode))]: value,
            },
          });
        }}
        onToggleWatched={() => toggleWatched(Number(season), Number(episode))}
      />
    );
  }

  return (
    <article className="show-detail">
      {season && (
        <AppLink href={showPath(show.slug)} className="show-back">
          {show.title}
        </AppLink>
      )}
      <header
        className="show-cover"
        style={{
          backgroundImage: `linear-gradient(0deg,#111c21 0%,#111c2170 62%,#111c2155),url("${show.poster}")`,
        }}
      >
        <div className="show-cover-content">
          <p>
            {show.year} · {genreLabel(show, locale)} · ★ {show.rating}
          </p>
          <h1>{heading}</h1>
          <div className="show-cover-actions">
            <div className="rate-show">
              <AppSelect
                label={tr.watchStatus}
                value={
                  choices[show.slug]?.status ??
                  (progress.listed ? "not-started" : "none")
                }
                options={[
                  { value: "none", label: tr.notInList },
                  ...watchlistStatuses.map((value) => ({
                    value,
                    label: tr.watchlistStatus[value],
                  })),
                ]}
                onValueChange={(value) => {
                  const status =
                    watchlistStatuses.find((item) => item === value) ?? "none";
                  setStatus(show.slug, status);
                  updateProgress({ ...progress, listed: status !== "none" });
                }}
              />
            </div>
            <div className="rate-show">
              <AppSelect
                label={season ? tr.seasonRating : tr.rateShow}
                value={String(
                  season
                    ? (progress.seasonRatings[season] ?? 0)
                    : progress.rating,
                )}
                options={[
                  { value: "0", label: tr.unrated },
                  ...Array.from({ length: 10 }, (_, index) => ({
                    value: String(index + 1),
                    label: `${index + 1}/10`,
                  })),
                ]}
                onValueChange={(value) => {
                  const score = Number(value);
                  updateProgress(
                    season
                      ? {
                          ...progress,
                          seasonRatings: {
                            ...progress.seasonRatings,
                            [season]: score,
                          },
                        }
                      : { ...progress, rating: score },
                  );
                  const target = {
                    slug: show.slug,
                    season: season ? Number(season) : undefined,
                  };
                  const id = activityKey("rating", target);
                  if (score)
                    activity.record({
                      id,
                      target,
                      kind: "rating",
                      score,
                      date: new Date().toISOString(),
                    });
                  else activity.remove(id);
                }}
              />
            </div>
          </div>
        </div>
      </header>
      <div className="show-tabs" role="tablist" aria-label={show.title}>
        {tabs.map((name) => (
          <button
            type="button"
            role="tab"
            key={name}
            id={`show-tab-${name}`}
            aria-controls={`show-panel-${name}`}
            ref={(element) => {
              if (element) tabButtons.current[name] = element;
            }}
            aria-selected={tab === name}
            tabIndex={tab === name ? 0 : -1}
            onClick={() => setTab(name)}
            onKeyDown={navigateTabs}
          >
            {tr[name]}
          </button>
        ))}
      </div>
      <div className="show-detail-grid">
        <div className="show-tab-content">
          <section
            className="surface show-about"
            id="show-panel-about"
            role="tabpanel"
            aria-labelledby="show-tab-about"
            hidden={tab !== "about"}
          >
            <h2>{tr.about}</h2>
            <p>{enabled ? synopsis : synopsisLabel(show, synopsis, locale)}</p>
            {detail?.metadata.sourceUrl?.startsWith("https://www.tvmaze.com/") && (
              <p className="muted">
                <a href={detail.metadata.sourceUrl}>TVmaze</a>
                {" · "}
                <a href="https://www.tvmaze.com/api#licensing">CC BY-SA</a>
              </p>
            )}
            <AppLink
              className="show-back catalog-correction-link"
              href={`/catalog-corrections?show=${show.slug}`}
            >
              {socialTr.newCorrection}
            </AppLink>
          </section>
          {tab === "about" && <Credits slug={show.slug} />}
          <section
            id="show-panel-episodes"
            role="tabpanel"
            aria-labelledby="show-tab-episodes"
            hidden={tab !== "episodes"}
          >
            <div className="surface show-progress">
              <div>
                <h2>{tr.progress}</h2>
                <strong aria-live="polite">
                  {watchedCount}/{entries.length}
                </strong>
              </div>
              <progress
                aria-label={tr.progress}
                value={watchedCount}
                max={entries.length}
              />
              <small className="muted">{tr.exampleEpisodes}</small>
            </div>
            <div className="surface show-next">
              <h2>{tr.next}</h2>
              {next ? (
                <div className="show-next-row">
                  <AppLink
                    href={episodePath(show.slug, next.season, next.number)}
                  >
                    <Play size={17} aria-hidden="true" />
                    <span>
                      <small>
                        {tr.season} {next.season} · {tr.episode} {next.number}
                      </small>
                      <strong>{next.title}</strong>
                    </span>
                  </AppLink>
                  <button
                    type="button"
                    className="episode-toggle"
                    aria-label={tr.markWatched}
                    title={tr.markWatched}
                    onClick={() => toggleWatched(next.season, next.number)}
                  >
                    <Check size={20} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <p>{tr.allWatched}</p>
              )}
            </div>
            <div className="show-seasons">
              {shownSeasons.map((item) => {
                const count = item.episodes.filter((entry) =>
                  progress.watched.includes(
                    episodeKey(item.number, entry.number),
                  ),
                ).length;
                return (
                  <details key={item.number} className="surface show-season">
                    <summary>
                      <strong>
                        {tr.season} {item.number}
                      </strong>
                      <span className="season-count">
                        {count}/{item.episodes.length}
                      </span>
                      {count === item.episodes.length && (
                        <Check
                          className="season-complete"
                          size={18}
                          aria-label={tr.watchedEpisode}
                        />
                      )}
                      <ChevronDown
                        className="season-chevron"
                        size={17}
                        aria-hidden="true"
                      />
                    </summary>
                    <ul>
                      {item.episodes.map((entry) => {
                        const watched = progress.watched.includes(
                          episodeKey(item.number, entry.number),
                        );
                        return (
                          <li key={entry.number}>
                            <AppLink
                              href={episodePath(
                                show.slug,
                                item.number,
                                entry.number,
                              )}
                            >
                              <small>
                                E{String(entry.number).padStart(2, "0")}
                              </small>
                              {entry.title}
                            </AppLink>
                            <button
                              type="button"
                              className="episode-toggle"
                              aria-label={`${tr.watchedEpisode} · ${entry.title}`}
                              aria-pressed={watched}
                              onClick={() =>
                                toggleWatched(item.number, entry.number)
                              }
                            >
                              {watched ? (
                                <Check size={18} aria-hidden="true" />
                              ) : (
                                <Circle size={18} aria-hidden="true" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          </section>
        </div>
        <Discussion
          target={{
            slug: show.slug,
            season: season ? Number(season) : undefined,
          }}
        />
      </div>
    </article>
  );
};
