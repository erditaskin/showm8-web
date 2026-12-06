import type { Show } from "./catalog";
import { allWatchlistShows } from "./watchlist-preview";
import { memberActivity, type ProfileActivityEntry } from "./profile-activity";
import type { Person } from "./social-preview";
import { episodePath, showPath } from "../router/routes";

export const mediaKinds = ["series", "film", "anime", "other"] as const;
export type MediaKind = (typeof mediaKinds)[number];
export type DiaryEntry = {
  id: string;
  title: string;
  date: string;
  kind: MediaKind;
  image?: string;
  subtitle?: string;
  href?: string;
};
const sample = [
  ["severance", "2026-07-29", 1, 1],
  ["the-bear", "2026-07-25", 1, 2],
  ["bir-baskadir", "2026-07-22", 1, 1],
  ["dark", "2026-07-18", 1, 2],
  ["shogun", "2026-07-10", 1, 1],
  ["adolescence", "2026-07-05", 1, 1],
  ["better-call-saul", "2026-11-21", 6, 1],
  ["fallout", "2026-12-04", 1, 1],
  ["the-last-of-us", "2026-12-03", 2, 1],
] as const;
const metadata = [
  {
    title: "Perfect Days",
    href: "/films/perfect-days",
    kind: "film",
    date: "2026-07-27",
  },
  { title: "Spirited Away", kind: "anime", date: "2026-07-20" },
  { title: "Blue Planet II", kind: "other", date: "2026-07-14" },
  {
    title: "Arrival",
    href: "/films/arrival",
    kind: "film",
    date: "2026-11-03",
  },
  { title: "Cowboy Bebop", kind: "anime", date: "2025-12-18" },
] as const;

export const diaryFromActivity = (
  entries: ProfileActivityEntry[],
  catalog: readonly Show[] = allWatchlistShows,
): DiaryEntry[] =>
  entries.flatMap((entry) => {
    if (entry.kind !== "watch") return [];
    const { slug, season, episode } = entry.target;
    const show = catalog.find((item) => item.slug === slug);
    if (!show) return [];
    return [
      {
        id: entry.id,
        title: show.title,
        date: entry.date.slice(0, 10),
        kind: "series",
        image: show.poster,
        subtitle:
          season && episode
            ? `S${String(season).padStart(2, "0")} · E${String(episode).padStart(2, "0")}`
            : undefined,
        href:
          season && episode
            ? episodePath(slug, season, episode)
            : showPath(slug),
      },
    ];
  });

export const diaryEntries = (
  entries: ProfileActivityEntry[],
  member?: Person,
) => {
  const offset = member
    ? ["ece", "mert", "deniz", "selin", "irem", "can"].indexOf(member.id)
    : 0;
  const preview = sample
    .filter((_, index) => !member || (index + offset) % 4 !== 0)
    .flatMap(([slug, date, season, episode]) =>
      diaryFromActivity([
        {
          id: `${slug}-${date}`,
          kind: "watch",
          target: { slug, season, episode },
          date,
        },
      ]),
    );
  return [
    ...diaryFromActivity(member ? memberActivity[member.id] : entries),
    ...preview,
    ...metadata
      .filter((_, index) => !member || (index + offset) % 3 !== 0)
      .map((entry) => ({ ...entry, id: `${entry.title}-${entry.date}` })),
  ].sort((a, b) => b.date.localeCompare(a.date));
};
