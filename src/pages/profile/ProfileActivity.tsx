import { useQuery } from "@tanstack/react-query";
import { showFromWire, useBootstrap, type CatalogWire } from "../../lib/api/bootstrap";
import type { films } from "../../lib/data/credits-preview";
import { extraDictionary } from "../../lib/i18n/extras";
import { filmBySlug } from "../../lib/data/credits-preview";
import { MentionText } from "../../lib/ui/Mention";
import { readSchema } from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { FriendSuggestions } from "../../lib/layout/SocialRail";
import { useState, type ReactNode } from "react";
import {
  CalendarDays,
  Check,
  Film,
  FolderOpen,
  Heart,
  MessageCircle,
  Star,
} from "lucide-react";
import {
  activityPostKey,
  profileShow,
  targetEpisode,
  type ProfileActivityEntry,
} from "../../lib/data/profile-activity";
import { episodeReactions, episodeStill } from "../../lib/data/episode-preview";
import { useLocale } from "../../lib/i18n/locale";
import { profileEn, profileTr } from "../../lib/i18n/profile-tr";
import { episodePath, seasonPath, showPath } from "../../lib/router/routes";
import { AppSelect } from "../../lib/ui/AppSelect";
import { AppLink } from "../../lib/ui/AppLink";

const emptyLikes: string[] = [];
const tabs = ["all", "rating", "reaction", "comment", "lists"] as const;
const icons = {
  watch: Check,
  rating: Star,
  reaction: Heart,
  comment: MessageCircle,
};
type ProfileList = { title: string; slugs: string[]; href?: string };
const timezone = "Europe/Istanbul";
const monthKey = (date: string) =>
  new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    timeZone: timezone,
  }).format(new Date(date));

export const ActivityCard = ({
  entry,
  author,
  related = [],
}: {
  entry: ProfileActivityEntry;
  author?: ReactNode;
  related?: ProfileActivityEntry[];
}) => {
  const { locale, tr } = useLocale();
  const t = locale === "tr" ? profileTr : profileEn;
  const [likes, setLikes] = usePreviewState(
    "feed-likes",
    readSchema,
    emptyLikes,
  );
  const liked = likes.includes(entry.id);
  const [revealed, setRevealed] = useState(false);
  const { target, kind } = entry;
  const bootstrap = useBootstrap();
  const catalogRecord = bootstrap.catalog?.find((show) => show.slug === target.slug);
  const filmsSource = bootstrap.reference?.films as typeof films | undefined;
  const catalogCard = useQuery({
    queryKey: ["catalog-card", target.slug],
    enabled: bootstrap.enabled && !catalogRecord && !filmsSource?.some((item) => item.slug === target.slug),
    staleTime: 300_000,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/v1/catalog/${encodeURIComponent(target.slug)}/card`, { signal });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
      return response.json() as Promise<CatalogWire>;
    },
  });
  const record = catalogRecord ?? catalogCard.data;
  const show = bootstrap.enabled ? record && showFromWire(record) : profileShow(target.slug);
  const film = !show ? bootstrap.enabled ? filmsSource?.find((item) => item.slug === target.slug) : filmBySlug(target.slug) : undefined;
  const title = show?.title ?? film?.title;
  const presentation = useQuery({
    queryKey: ["episode-presentation", target.slug, target.season, target.episode],
    enabled: bootstrap.enabled && !!show && !!target.season && !!target.episode,
    staleTime: 300_000,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/v1/catalog/${target.slug}/episodes/${target.season}/${target.episode}/presentation`, { signal });
      if (!response.ok) return null;
      return response.json() as Promise<{ title: string; still: string | null }>;
    },
  });
  if (!show && !film) return null;
  const episode = bootstrap.enabled ? presentation.data?.title : targetEpisode(target)?.title;
  const href = film
    ? `/films/${film.slug}`
    : target.season && target.episode
      ? episodePath(target.slug, target.season, target.episode)
      : target.season
        ? seasonPath(target.slug, target.season)
        : showPath(target.slug);
  const still =
    target.season && target.episode
      ? bootstrap.enabled ? presentation.data?.still : episodeStill(target.slug, target.season, target.episode)
      : undefined;
  const Icon = icons[kind];
  const label =
    kind === "rating"
      ? target.episode
        ? t.ratedEpisode
        : target.season
          ? t.ratedSeason
          : t.ratedShow
      : kind === "reaction"
        ? t.reacted
        : kind === "comment"
          ? t.commented
          : t.watch;
  const rating =
    entry.kind === "rating"
      ? entry
      : related.find((item) => item.kind === "rating");
  const reaction =
    entry.kind === "reaction"
      ? entry
      : related.find((item) => item.kind === "reaction");
  const emoji =
    reaction &&
    episodeReactions.find((item) => item.key === reaction.reaction)?.emoji;
  const date = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "medium",
    timeZone: timezone,
  }).format(new Date(entry.date));
  return (
    <article className="surface activity-card">
      <header className="activity-card-head">
        <div>
          {author}
          <p className="profile-event-meta">
            <Icon size={15} aria-hidden="true" />
            {label}
          </p>
        </div>
        <time dateTime={entry.date}>{date}</time>
      </header>
      <AppLink
        href={href}
        className={`activity-media ${still ? "activity-media--still" : "activity-media--poster"}`}
        style={{ backgroundColor: still ? undefined : show?.color }}
      >
        {still || show?.poster ? (
          <img
            src={still ?? show?.poster}
            alt=""
            loading="lazy"
            width={still ? 640 : 250}
            height={still ? 360 : 375}
          />
        ) : (
          <Film size={42} aria-hidden="true" />
        )}
      </AppLink>
      <div className="activity-card-caption">
        <AppLink href={href} className="activity-post-title">
          {title}
        </AppLink>
        {target.season && (
          <span className="muted">
            {tr.season} {target.season}
            {target.episode ? ` · ${tr.episode} ${target.episode}` : ""}
            {episode ? ` · ${episode}` : ""}
          </span>
        )}
      </div>
      {(rating || reaction || entry.kind === "comment") && (
        <div className="activity-card-body">
          {rating && (
            <strong className="profile-score">
              <Star size={16} aria-hidden="true" />
              {rating.score}/10
            </strong>
          )}
          {reaction && (
            <p className="activity-emoji">
              <span aria-hidden="true">{emoji}</span>
              {tr.episodeReactions[reaction.reaction]}
            </p>
          )}
          {entry.kind === "comment" && (
            <>
              {(!entry.spoiler || revealed) && (
                <p>
                  <MentionText body={entry.body} />
                </p>
              )}
              {entry.spoiler && (
                <button
                  type="button"
                  className="app-link app-link--secondary"
                  aria-expanded={revealed}
                  onClick={() => setRevealed(!revealed)}
                >
                  {revealed ? tr.hide : tr.reveal}
                </button>
              )}
            </>
          )}
        </div>
      )}
      <footer className="activity-post-actions">
        <button
          type="button"
          aria-pressed={liked}
          onClick={() =>
            setLikes((previous) =>
              liked
                ? previous.filter((id) => id !== entry.id)
                : [...previous, entry.id],
            )
          }
        >
          <Heart size={19} aria-hidden="true" />
          {tr.like}
        </button>
        <AppLink href={`${href}#discussion-title`}>
          <MessageCircle size={19} aria-hidden="true" />
          {tr.community}
        </AppLink>
      </footer>
    </article>
  );
};

export const ProfileActivity = ({
  entries,
  lists,
  visible = true,
  author,
}: {
  entries: ProfileActivityEntry[];
  lists: ProfileList[];
  visible?: boolean;
  author?: ReactNode;
}) => {
  const { locale, tr } = useLocale();
  const t = locale === "tr" ? profileTr : profileEn;
  const dateTitle = extraDictionary(locale).timeline;
  const allMonths = extraDictionary(locale).allDates;
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [month, setMonth] = useState("all");
  const allowed = visible ? entries : [];
  const ordered = [...allowed].sort((left, right) =>
    right.date.localeCompare(left.date),
  );
  const months = [...new Set(ordered.map((entry) => monthKey(entry.date)))];
  const years = [...new Set(months.map((key) => key.slice(0, 4)))];
  const monthLabel = (key: string, year = false) =>
    new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
      month: "long",
      ...(year ? { year: "numeric" } : {}),
      timeZone: "UTC",
    }).format(new Date(`${key}-01T12:00:00Z`));
  const current = ordered.filter(
    (entry) =>
      (tab === "all" || entry.kind === tab) &&
      (month === "all" || monthKey(entry.date) === month),
  );
  const posts = new Map<string, ProfileActivityEntry[]>();
  for (const entry of current) {
    const key = tab === "all" ? activityPostKey(entry) : entry.id;
    const group = posts.get(key);
    if (group) group.push(entry);
    else posts.set(key, [entry]);
  }
  const monthOptions = [
    { value: "all", label: allMonths },
    ...months.map((key) => ({ value: key, label: monthLabel(key, true) })),
  ];

  return (
    <section className="profile-activity" aria-label={t.activityTitle}>
      <div
        className="surface people-tabs profile-activity-tabs"
        role="group"
        aria-label={t.activityTitle}
      >
        {tabs.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {t[name]}
          </button>
        ))}
      </div>
      {tab === "lists" ? (
        <div className="profile-timeline-layout">
          <div className="surface people-panel-body">
            {lists.length ? (
              <ul className="people-rows profile-list-rows">
                {lists.map(({ title, slugs, href }) => (
                  <li key={title}>
                    <details>
                      <summary>
                        <FolderOpen size={18} aria-hidden="true" />
                        <strong>{title}</strong>
                        <small>
                          {slugs.length} {t.shows}
                        </small>
                      </summary>
                      <div className="profile-list-shows">
                        {slugs.map((slug) => {
                          const show = profileShow(slug);
                          return (
                            show && (
                              <AppLink href={showPath(slug)} key={slug}>
                                <img
                                  src={show.poster}
                                  alt=""
                                  width="56"
                                  height="82"
                                />
                                <span>{show.title}</span>
                              </AppLink>
                            )
                          );
                        })}
                      </div>
                      {href && (
                        <AppLink href={href} className="show-back">
                          {tr.all}
                        </AppLink>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="people-empty muted">{t.noLists}</p>
            )}
          </div>
          <aside className="social-right profile-right">
            <FriendSuggestions />
          </aside>
        </div>
      ) : (
        <div
          className="profile-timeline-layout"
          data-has-dates={Boolean(months.length)}
        >
          {months.length > 0 && (
            <div className="profile-mobile-dates surface">
              <AppSelect
                label={dateTitle}
                options={monthOptions}
                value={month}
                onValueChange={setMonth}
              />
            </div>
          )}
          <div className="profile-card-feed">
            {!visible ? (
              <p className="surface muted">{t.privateActivity}</p>
            ) : current.length ? (
              <ol className="activity-stream">
                {Array.from(posts.values()).map(([entry, ...related]) => (
                  <li key={entry.id}>
                    <ActivityCard
                      entry={entry}
                      related={related}
                      author={author}
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="surface muted">
                <Film size={16} aria-hidden="true" /> {t.empty}
              </p>
            )}
          </div>
          <aside className="social-right profile-right">
            {months.length > 0 && (
              <section
                className="surface profile-timeline"
                aria-label={dateTitle}
              >
                <h2>
                  <CalendarDays size={17} aria-hidden="true" />
                  {dateTitle}
                </h2>
                <button
                  type="button"
                  aria-pressed={month === "all"}
                  onClick={() => setMonth("all")}
                >
                  {allMonths}
                </button>
                {years.map((year) => (
                  <div className="profile-timeline-year" key={year}>
                    <h3>{year}</h3>
                    {months
                      .filter((key) => key.startsWith(year))
                      .map((key) => (
                        <button
                          type="button"
                          key={key}
                          aria-pressed={month === key}
                          onClick={() => setMonth(key)}
                        >
                          {monthLabel(key)}
                        </button>
                      ))}
                  </div>
                ))}
              </section>
            )}
            <FriendSuggestions />
          </aside>
        </div>
      )}
    </section>
  );
};
