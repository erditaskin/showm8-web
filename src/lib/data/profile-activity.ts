import { z } from "zod";
import { allWatchlistShows } from "./watchlist-preview";
import { catalogPreview } from "./catalog-detail-preview";
import { episodeReactions } from "./episode-preview";
import type { Person } from "./social-preview";

const target = z.object({
  slug: z.string(),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
});
const base = z.object({ id: z.string(), target, date: z.string() });
const reaction = z.enum(episodeReactions.map(({ key }) => key));
const activity = z.discriminatedUnion("kind", [
  base.extend({ kind: z.literal("watch") }),
  base.extend({
    kind: z.literal("rating"),
    score: z.number().int().min(1).max(10),
  }),
  base.extend({ kind: z.literal("reaction"), reaction }),
  base.extend({
    kind: z.literal("comment"),
    body: z.string(),
    spoiler: z.boolean(),
    review: z.boolean().optional(),
  }),
]);
export type ProfileActivityEntry = z.infer<typeof activity>;
export type ActivityTarget = z.infer<typeof target>;
export const profileActivitySchema = z.array(activity);

export const activityKey = (
  kind: ProfileActivityEntry["kind"],
  item: ActivityTarget,
) =>
  [kind, item.slug, item.season, item.episode]
    .filter((value) => value !== undefined)
    .join(":");

const record = (
  id: string,
  daysAgo: number,
  slug: string,
  season?: number,
  episode?: number,
) => ({
  id,
  target: { slug, season, episode },
  date: new Date(Date.UTC(2026, 11, 5 - daysAgo, 17)).toISOString(),
});

export const memberActivity: Record<Person["id"], ProfileActivityEntry[]> = {
  ece: [
    { ...record("ec1", 0, "severance", 2, 1), kind: "watch" },
    { ...record("ec2", 1, "severance", 2, 1), kind: "rating", score: 9 },
    {
      ...record("ec3", 1, "severance", 2, 1),
      kind: "reaction",
      reaction: "shocked",
    },
    { ...record("ec4", 9, "fallout"), kind: "rating", score: 8 },
    {
      ...record("ec5", 22, "dark", 2, 1),
      kind: "comment",
      body: "Bu bölümde ayrıntıların nasıl birbirine bağlandığını izlemek çok iyi hissettirdi.",
      spoiler: false,
    },
    { ...record("ec6", 42, "dark", 2, 1), kind: "watch" },
  ],
  mert: [
    { ...record("me1", 0, "the-bear", 1, 2), kind: "watch" },
    { ...record("me2", 0, "the-bear", 1, 2), kind: "rating", score: 8 },
    { ...record("me3", 1, "the-bear"), kind: "rating", score: 9 },
    {
      ...record("me4", 1, "the-bear", 1, 1),
      kind: "reaction",
      reaction: "excited",
    },
    {
      ...record("me5", 13, "better-call-saul", 6, 1),
      kind: "comment",
      body: "Son sahnedeki ev ve eşyalar, ilk sezonu tekrar izleme isteği uyandırdı.",
      spoiler: true,
    },
    { ...record("me6", 28, "shogun", 1), kind: "rating", score: 9 },
    {
      ...record("me7", 45, "the-bear", 1, 1),
      kind: "comment",
      body: "İlk bölüm mutfağın temposunu daha ilk dakikada hissettiriyor.",
      spoiler: false,
    },
    { ...record("me8", 58, "shogun", 1, 1), kind: "watch" },
  ],
  deniz: [
    { ...record("de1", 0, "the-last-of-us", 2, 1), kind: "rating", score: 9 },
    {
      ...record("de2", 1, "adolescence", 1, 1),
      kind: "reaction",
      reaction: "sad",
    },
    { ...record("de3", 2, "adolescence", 1, 1), kind: "watch" },
    {
      ...record("de4", 40, "the-last-of-us", 2, 1),
      kind: "comment",
      body: "Bölümün sessiz anları aksiyon kadar etkiliydi.",
      spoiler: false,
    },
  ],
  selin: [
    { ...record("se1", 0, "better-call-saul"), kind: "rating", score: 10 },
    { ...record("se2", 1, "bir-baskadir", 1, 1), kind: "watch" },
    {
      ...record("se3", 2, "bir-baskadir", 1, 1),
      kind: "comment",
      body: "Diyaloglar fazla gerçek hissettirdi. Yavaş temposu da çok yakışmış.",
      spoiler: false,
    },
    {
      ...record("se4", 65, "dark", 1, 3),
      kind: "reaction",
      reaction: "confused",
    },
  ],
  irem: [
    { ...record("ir1", 2, "adolescence", 1, 1), kind: "rating", score: 9 },
    { ...record("ir2", 16, "shogun", 1, 1), kind: "watch" },
  ],
  can: [
    {
      ...record("ca1", 3, "fallout", 1, 1),
      kind: "reaction",
      reaction: "excited",
    },
    { ...record("ca2", 11, "dark", 1, 2), kind: "watch" },
  ],
};

export const memberActivityVisibility: Record<
  Person["id"],
  "public" | "friendsVisibility"
> = {
  ece: "public",
  mert: "friendsVisibility",
  deniz: "friendsVisibility",
  selin: "public",
  irem: "public",
  can: "public",
};

export const memberLists: Record<
  Person["id"],
  { title: string; titleEn: string; slugs: string[] }[]
> = {
  ece: [
    {
      title: "Gerçeklikle oynayan diziler",
      titleEn: "Shows that bend reality",
      slugs: ["severance", "dark", "fallout"],
    },
  ],
  mert: [
    {
      title: "Tekrar izlerim",
      titleEn: "I’d watch these again",
      slugs: ["the-bear", "better-call-saul", "shogun"],
    },
    {
      title: "Hafta sonuna ayırdıklarım",
      titleEn: "Saved for the weekend",
      slugs: ["fallout", "the-last-of-us"],
    },
  ],
  deniz: [
    {
      title: "Kısa ama etkili",
      titleEn: "Short but memorable",
      slugs: ["adolescence", "bir-baskadir"],
    },
  ],
  selin: [
    {
      title: "Karakterleri için izlediklerim",
      titleEn: "Here for the characters",
      slugs: ["better-call-saul", "bir-baskadir", "the-bear"],
    },
  ],
  irem: [
    {
      title: "Kısa diziler",
      titleEn: "Short series",
      slugs: ["adolescence", "bir-baskadir"],
    },
  ],
  can: [
    {
      title: "Bir bölüm daha",
      titleEn: "One more episode",
      slugs: ["fallout", "dark"],
    },
  ],
};

export const profileShow = (slug: string) =>
  allWatchlistShows.find((show) => show.slug === slug);
export const targetEpisode = (item: ActivityTarget) => {
  const show = profileShow(item.slug);
  return (
    show &&
    catalogPreview(show)
      .seasons.find((entry) => entry.number === item.season)
      ?.episodes.find((entry) => entry.number === item.episode)
  );
};

export const ownActivityPreview: ProfileActivityEntry[] = [
  {
    ...record("sample-rating", 0, "dark"),
    id: activityKey("rating", { slug: "dark" }),
    kind: "rating",
    score: 8,
  },
  {
    ...record("sample-watch", 1, "severance", 1, 3),
    id: activityKey("watch", { slug: "severance", season: 1, episode: 3 }),
    kind: "watch",
  },
  {
    ...record("sample-reaction", 32, "the-bear", 1, 2),
    id: activityKey("reaction", { slug: "the-bear", season: 1, episode: 2 }),
    kind: "reaction",
    reaction: "excited",
  },
  {
    ...record("sample-comment", 49, "severance", 1, 1),
    kind: "comment",
    body: "Açılış bölümünün atmosferi çok iyi kurulmuş.",
    spoiler: false,
  },
];

export const activityPostKey = (entry: ProfileActivityEntry) =>
  entry.kind === "comment"
    ? entry.id
    : [
        entry.target.slug,
        entry.target.season,
        entry.target.episode,
        entry.date.slice(0, 10),
      ].join(":");
