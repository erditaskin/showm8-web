import { z } from "zod";
import { discoverAdditions, shows } from "./catalog";

export const watchlistStatuses = [
  "watching",
  "not-started",
  "completed",
  "paused",
  "dropped",
] as const;
export type WatchlistStatus = (typeof watchlistStatuses)[number];
type WatchlistFilter = WatchlistStatus | "all";

const statuses: Record<string, WatchlistStatus> = {
  severance: "watching",
  "the-last-of-us": "watching",
  "better-call-saul": "completed",
  "the-bear": "not-started",
  dark: "not-started",
  adolescence: "not-started",
  shogun: "paused",
  fallout: "watching",
  "bir-baskadir": "completed",
};

export const allWatchlistShows = [...shows, ...discoverAdditions];

export const watchlistPreview = allWatchlistShows.flatMap((show) => {
  const status: WatchlistStatus | undefined = statuses[show.slug];
  return status ? [{ show, status }] : [];
});

export const watchlistFilter = (value: string | null): WatchlistFilter =>
  watchlistStatuses.find((status) => status === value) ?? "all";

const watchlistStatus = z.enum([...watchlistStatuses, "none"]);
export type WatchChoice = z.infer<typeof watchlistStatus>;
export const watchChoicesSchema = z.record(
  z.string(),
  z.object({
    status: watchlistStatus,
    manual: z.boolean(),
  }),
);
export const watchChoicesPreview: z.infer<typeof watchChoicesSchema> =
  Object.fromEntries(
    watchlistPreview.map(({ show, status }) => [
      show.slug,
      { status, manual: false },
    ]),
  );
