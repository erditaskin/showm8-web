import { discoverAdditions, shows } from "./catalog";
import { episodeStill } from "./episode-preview";

const [severance, lastOfUs, saul, bear, dark] = shows;
const [adolescence, shogun, fallout, birBaskadir] = discoverAdditions;
export const calendarPreviewDate = "2026-12-05";

const airing = (
  show: (typeof shows)[number],
  date: string,
  time: string,
  network: string,
  episode = show.number,
  title = show.episode,
) => ({
  slug: show.slug,
  show: show.title,
  date,
  time,
  network,
  title,
  season: show.season,
  episode,
  color: show.color,
  image: episodeStill(show.slug, show.season, episode) ?? show.poster,
});

export const calendarPreview = [
  airing(fallout, "2026-12-05", "17:30", "Prime Video"),
  airing(bear, "2026-12-05", "19:00", "FX"),
  airing(severance, "2026-12-05", "22:00", "Apple TV"),
  airing(shogun, "2026-12-06", "15:30", "FX"),
  airing(dark, "2026-12-06", "18:00", "Netflix"),
  airing(lastOfUs, "2026-12-06", "21:30", "HBO"),
  airing(saul, "2026-12-08", "21:00", "AMC"),
  airing(adolescence, "2026-12-10", "20:00", "Netflix"),
  airing(bear, "2026-12-11", "19:00", "FX", 2, "Hands"),
  airing(
    severance,
    "2026-12-12",
    "22:00",
    "Apple TV",
    2,
    "Goodbye, Mrs. Selvig",
  ),
  airing(lastOfUs, "2026-12-13", "21:30", "HBO", 2, "Through the Valley"),
  airing(dark, "2026-12-16", "18:00", "Netflix", 2, "Lies"),
  airing(birBaskadir, "2026-12-18", "20:30", "Netflix"),
  airing(severance, "2026-12-19", "22:00", "Apple TV", 3, "Who Is Alive?"),
  airing(bear, "2027-01-02", "19:00", "FX", 3, "Brigade"),
];
