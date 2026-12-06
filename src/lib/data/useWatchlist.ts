import { showFromWire, useBootstrap } from "../api/bootstrap";
import { usePreviewState } from "./usePreviewState";
import {
  allWatchlistShows,
  watchChoicesPreview,
  watchChoicesSchema,
  type WatchChoice,
} from "./watchlist-preview";

export const useWatchlist = () => {
  const [choices, update] = usePreviewState(
    "watch-status",
    watchChoicesSchema,
    watchChoicesPreview,
    {},
  );
  const bootstrap = useBootstrap();
  const source = bootstrap.enabled ? (bootstrap.catalog ?? []).map((show) => showFromWire(show)) : allWatchlistShows;
  const entries = source.flatMap((show) => {
    const status = choices[show.slug]?.status;
    return status && status !== "none" ? [{ show, status }] : [];
  });
  const setStatus = (slug: string, status: WatchChoice, manual = true) =>
    update((previous) =>
      !manual && previous[slug]?.manual
        ? previous
        : { ...previous, [slug]: { status, manual } },
    );
  return { choices, entries, setStatus };
};
