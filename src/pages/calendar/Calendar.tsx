import { localizedHref } from "../../lib/i18n/paths";
import { extraDictionary } from "../../lib/i18n/extras";
import { AppSelect } from "../../lib/ui/AppSelect";
import { useWatchlist } from "../../lib/data/useWatchlist";
import { useLocale } from "../../lib/i18n/locale";
import { useBootstrap } from "../../lib/api/bootstrap";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  calendarPreview,
  calendarPreviewDate,
} from "../../lib/data/calendar-preview";
import { episodePath } from "../../lib/router/routes";
import { AppLink } from "../../lib/ui/AppLink";
import {
  calendarLabels,
  calendarRange,
  dateKey,
  resolveDate,
  resolveView,
  views,
  type CalendarView,
} from "./calendar-date";

const episodeCode = (season: number, episode: number) =>
  `S${String(season).padStart(2, "0")} | E${String(episode).padStart(2, "0")}`;

export const Calendar = ({
  date,
  view,
  filter,
}: {
  date: string | null;
  view: string | null;
  filter: string | null;
}) => {
  const { tr, locale } = useLocale();
  const { dayLabel, rangeLabel, weekdayLabels } = calendarLabels(locale);
  const bootstrap = useBootstrap();
  const today = bootstrap.today ?? calendarPreviewDate;
  const selected = resolveDate(date, today);
  const selectedKey = dateKey(selected);
  const mode = resolveView(view);
  const range = calendarRange(selected, mode);
  const data = bootstrap.enabled
    ? (bootstrap.reference?.calendar as typeof calendarPreview | undefined) ?? []
    : calendarPreview;
  const { choices } = useWatchlist();
  const showOptions = Array.from(
    new Map(data.map((item) => [item.slug, item.show])),
  );
  const selectedFilter =
    filter === "watchlist" || showOptions.some(([slug]) => slug === filter)
      ? filter
      : "all";
  const calendarHref = (
    nextView: typeof mode,
    nextDate: string,
    nextFilter = selectedFilter,
  ) => {
    const params = new URLSearchParams({ view: nextView, date: nextDate });
    if (nextFilter && nextFilter !== "all") params.set("filter", nextFilter);
    return `/calendar?${params}`;
  };
  const startKey = dateKey(range.start);
  const endKey = dateKey(range.end);
  const groups = new Map<string, typeof calendarPreview>();
  for (const item of data) {
    const watch = choices[item.slug]?.status;
    if (selectedFilter === "watchlist" && (!watch || watch === "none"))
      continue;
    if (
      selectedFilter !== "watchlist" &&
      selectedFilter !== "all" &&
      item.slug !== selectedFilter
    )
      continue;
    if (item.date < startKey || item.date >= endKey) continue;
    const group = groups.get(item.date);
    if (group) group.push(item);
    else groups.set(item.date, [item]);
  }

  return (
    <section className="airing-calendar" aria-labelledby="calendar-heading">
      <div className="home-heading">
        <h1 id="calendar-heading">{tr.calendar}</h1>
        <p>{bootstrap.enabled ? extraDictionary(locale).scheduleTime : tr.calendarPreviewLabel}</p>
      </div>
      <div className="calendar-controls">
        <nav className="calendar-views" aria-label={tr.calendarViews}>
          {views.map((option) => (
            <AppLink
              key={option}
              href={calendarHref(option, selectedKey)}
              aria-current={mode === option ? "page" : undefined}
            >
              {tr.calendarView[option]}
            </AppLink>
          ))}
        </nav>
        <div className="calendar-period">
          <AppLink
            href={calendarHref(mode, dateKey(range.previous))}
            aria-label={tr.calendarPrevious}
            className="calendar-arrow"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </AppLink>
          <h2>{rangeLabel(mode, range.start, range.end)}</h2>
          <AppLink
            href={calendarHref(mode, dateKey(range.next))}
            aria-label={tr.calendarNext}
            className="calendar-arrow"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </AppLink>
        </div>
        <AppLink
          href={calendarHref(mode, today)}
          className="calendar-today"
        >
          {tr.calendarToday}
        </AppLink>
      </div>

      <div className="calendar-filter-row">
        <AppSelect
          label={tr.calendarShowFilter}
          value={selectedFilter ?? "all"}
          options={[
            { value: "all", label: tr.calendarAllShows },
            { value: "watchlist", label: tr.calendarWatchlistOnly },
            ...showOptions.map(([value, label]) => ({ value, label })),
          ]}
          onValueChange={(value) =>
            window.location.assign(localizedHref(calendarHref(mode, selectedKey, value), locale))
          }
        />
      </div>

      {range.grid && (
        <div
          className="surface calendar-month"
          aria-label={tr.calendarView.month}
        >
          <div className="calendar-month-grid">
            {weekdayLabels.map((label) => (
              <span key={label} className="calendar-weekday">
                {label}
              </span>
            ))}
            {range.grid.map((day, index) => {
              if (!day)
                return <span key={`blank-${index}`} aria-hidden="true" />;
              const key = dateKey(day);
              const total = groups.get(key)?.length ?? 0;
              return (
                <AppLink
                  key={key}
                  className="calendar-day"
                  href={calendarHref("day", key)}
                  aria-current={key === selectedKey ? "date" : undefined}
                  aria-label={`${dayLabel(day)} · ${total} ${tr.calendarEpisodeCount}`}
                >
                  {day.getUTCDate()}
                  {total > 0 && (
                    <span className="calendar-day-dot" aria-hidden="true" />
                  )}
                </AppLink>
              );
            })}
          </div>
        </div>
      )}

      <div className="calendar-agenda">
        <h2>{tr.upcoming}</h2>
        {groups.size === 0 && (
          <p className="surface muted">{tr.calendarEmpty}</p>
        )}
        {[...groups].map(([key, entries]) => (
          <section
            className="calendar-group"
            key={key}
            aria-labelledby={`calendar-group-${key}`}
          >
            <h3 id={`calendar-group-${key}`}>
              <time dateTime={key}>{dayLabel(resolveDate(key))}</time>
            </h3>
            <ul>
              {entries.map((item) => (
                <li key={`${item.slug}-${item.season}-${item.episode}`}>
                  <AppLink
                    className="calendar-airing"
                    href={episodePath(item.slug, item.season, item.episode)}
                  >
                    <span
                      className="calendar-airing-image"
                      style={{ backgroundColor: item.color }}
                    >
                      <img src={item.image} alt="" />
                    </span>
                    <span className="calendar-airing-title">
                      <strong>{item.show}</strong>
                      <span className="calendar-episode-code">
                        {episodeCode(item.season, item.episode)}
                      </span>
                      <span>{item.title}</span>
                    </span>
                    <span className="calendar-airing-time">
                      <time dateTime={`${item.date}T${item.time}:00+03:00`}>
                        {item.time}
                      </time>
                      <span>{item.network}</span>
                    </span>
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
