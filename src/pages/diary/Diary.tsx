import { localizedHref } from "../../lib/i18n/paths";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { requestApi } from "../../lib/api/request";
import { useQuery } from "@tanstack/react-query";
import { readMemberActivity, useMembers } from "../../lib/api/social";
import { diaryFromActivity } from "../../lib/data/diary-preview";
import type { ProfileActivityEntry } from "../../lib/data/profile-activity";
import { useState } from "react";
import { CalendarDays, Clapperboard, Film, Sparkles, Tv } from "lucide-react";
import {
  diaryEntries,
  mediaKinds,
  type DiaryEntry,
} from "../../lib/data/diary-preview";
import {
  personById,
  type Person,
} from "../../lib/data/social-preview";
import { memberActivityVisibility } from "../../lib/data/profile-activity";
import { useProfileActivity } from "../../lib/data/useProfileActivity";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import { AppLink } from "../../lib/ui/AppLink";
import { AppSelect } from "../../lib/ui/AppSelect";

const icons = { series: Tv, film: Clapperboard, anime: Sparkles, other: Film };
const periods = ["allTime", "yearly", "monthly"] as const;
const dateKey = (value: string | null) =>
  value && /^\d{4}-\d{2}-\d{2}$/u.test(value) ? value : "";

export const WatchStats = ({ entries }: { entries: DiaryEntry[] }) => {
  const t = useExtras();
  const { locale } = useLocale();
  const [period, setPeriod] = useState<(typeof periods)[number]>("allTime");
  const [date, setDate] = useState("2026-07");
  const years = [
    ...new Set(["2026", ...entries.map((entry) => entry.date.slice(0, 4))]),
  ]
    .sort()
    .reverse();
  const months = [
    ...new Set(["2026-07", ...entries.map((entry) => entry.date.slice(0, 7))]),
  ]
    .sort()
    .reverse();
  const keys = period === "yearly" ? years : months;
  const selected = keys.includes(date) ? date : keys[0];
  const items = entries.filter(
    (entry) => period === "allTime" || entry.date.startsWith(selected),
  );
  return (
    <section className="surface watch-stats">
      <header>
        <h2>{t.stats}</h2>
        <div className="people-tabs" role="group" aria-label={t.period}>
          {periods.map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={period === value}
              onClick={() => {
                setDate(value === "yearly" ? "2026" : "2026-07");
                setPeriod(value);
              }}
            >
              {t[value]}
            </button>
          ))}
        </div>
      </header>
      {period !== "allTime" && (
        <AppSelect
          label={t.period}
          value={selected}
          options={keys.map((key) => ({
            value: key,
            label:
              period === "yearly"
                ? key
                : new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC",
                  }).format(new Date(`${key}-01T12:00:00Z`)),
          }))}
          onValueChange={setDate}
        />
      )}
      <dl>
        {mediaKinds.map((kind) => {
          const Icon = icons[kind];
          return (
            <div key={kind}>
              <dt>
                <Icon size={20} aria-hidden="true" />
                {t[kind]}
              </dt>
              <dd>
                {
                  new Set(
                    items
                      .filter((item) => item.kind === kind)
                      .map((item) => item.title),
                  ).size
                }
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
};

const useDiary = () => {
  const { enabled, viewer } = useBootstrap();
  return useQuery({
    queryKey: ["diary", viewer?.id],
    queryFn: () => requestApi<DiaryEntry[]>("/me/diary"),
    enabled: enabled && !!viewer,
  });
};

export const MemberWatchStats = ({ member, entries }: { member?: Person; entries?: ProfileActivityEntry[] }) => {
  const activity = useProfileActivity();
  const t = useExtras();
  const { enabled, catalog } = useBootstrap();
  const reference = (catalog ?? []).map((item) => showFromWire(item));
  const diary = useDiary();
  return (
    <div className="mock-stack">
      <WatchStats entries={enabled ? [...diaryFromActivity(entries ?? activity.entries, reference), ...(member ? [] : diary.data ?? [])] : diaryEntries(activity.entries, member)} />
      <AppLink
        variant="secondary"
        href={member ? `/diary?member=${member.id}` : "/diary"}
      >
        <CalendarDays size={17} aria-hidden="true" />
        {t.diary}
      </AppLink>
    </div>
  );
};

export const Diary = ({ params }: { params: URLSearchParams }) => {
  const t = useExtras();
  const { locale } = useLocale();
  const activity = useProfileActivity();
  const memberId = params.get("member");
  const { members, relationships, enabled, viewer } = useMembers();
  const { catalog } = useBootstrap();
  const reference = (catalog ?? []).map((item) => showFromWire(item));
  const member = enabled ? members.find((item) => item.id === memberId) ?? members.find((item) => item.alias === memberId) : personById(memberId);
  const remote = useQuery({
    queryKey: ["member-activity", viewer?.id, member?.id],
    queryFn: () => readMemberActivity(member!.id),
    enabled: enabled && !!member,
  });
  const permitted = !memberId || (enabled ? remote.data?.visible : member &&
    relationships[member.id] !== "blocked" &&
    (memberActivityVisibility[member.id] === "public" || relationships[member.id] === "friend"));
  const diary = useDiary();
  const from = dateKey(params.get("from"));
  const to = dateKey(params.get("to"));
  const items = permitted
    ? (enabled ? (memberId ? diaryFromActivity(remote.data?.entries ?? [], reference) : [...diaryFromActivity(activity.entries, reference), ...(diary.data ?? [])].sort((a, b) => b.date.localeCompare(a.date))) : diaryEntries(activity.entries, member)).filter(
        (entry) => (!from || entry.date >= from) && (!to || entry.date <= to),
      )
    : [];
  const groups = new Map<string, DiaryEntry[]>();
  for (const entry of items)
    groups.set(entry.date, [...(groups.get(entry.date) ?? []), entry]);
  const format = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "full",
    timeZone: "UTC",
  });
  const july = `/diary?from=2026-07-01&to=2026-07-31${member ? `&member=${member.id}` : ""}`;
  return (
    <section className="mock-page">
      <div className="home-heading">
        <h1>{t.diary}</h1>
        {member && (
          <AppLink className="show-back" href={`/members/${member.id}`}>
            {member.handle}
          </AppLink>
        )}
      </div>
      <div className="standard-detail-grid">
        <div className="surface mock-panel">
          {groups.size ? (
            [...groups].map(([date, rows]) => (
              <section className="diary-day" key={date}>
                <h2>
                  <time dateTime={date}>
                    {format.format(new Date(date + "T12:00:00Z"))}
                  </time>
                </h2>
                <ul>
                  {rows.map(({ id, title, kind, image, subtitle, href }) => {
                    const Icon = icons[kind];
                    return (
                      <li key={id}>
                        {image ? (
                          <img src={image} alt="" width="36" height="54" />
                        ) : (
                          <span className="diary-icon">
                            <Icon size={19} aria-hidden="true" />
                          </span>
                        )}
                        <span>
                          {href ? (
                            <AppLink href={href}>
                              <strong>{title}</strong>
                            </AppLink>
                          ) : (
                            <strong>{title}</strong>
                          )}
                          <small>
                            {[t[kind], subtitle].filter(Boolean).join(" · ")}
                          </small>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          ) : (
            <p className="muted">{t.empty}</p>
          )}
        </div>
        <aside className="surface mock-panel">
          <form className="mock-form" action={localizedHref("/diary", locale)}>
            {member && <input type="hidden" name="member" value={member.id} />}
            <label>
              {t.dateFrom}
              <input type="date" name="from" defaultValue={from} />
            </label>
            <label>
              {t.dateTo}
              <input type="date" name="to" defaultValue={to} />
            </label>
            <button type="submit" className="app-link app-link--primary">
              {t.apply}
            </button>
            <AppLink href={july} variant="secondary">
              {locale === "tr" ? "Temmuz 2026" : "July 2026"}
            </AppLink>
          </form>
        </aside>
      </div>
    </section>
  );
};
