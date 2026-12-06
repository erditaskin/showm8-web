import { discoverAdditions, shows } from "./catalog";

export const genres = [
  "sci-fi",
  "drama",
  "crime",
  "mystery",
  "history",
] as const;
export const countries = ["us", "de", "gb", "tr"] as const;
export const productionLanguages = ["tr", "en", "de", "ja"] as const;
export const broadcastStatuses = ["ongoing", "ended"] as const;

type Classification = {
  genre: (typeof genres)[number];
  country: (typeof countries)[number];
  status: (typeof broadcastStatuses)[number];
  collection: "popular" | "new";
};

const classification: Partial<Record<string, Classification>> = {
  sahsiyet: {
    genre: "crime",
    country: "tr",
    status: "ended",
    collection: "popular",
  },
  masum: {
    genre: "crime",
    country: "tr",
    status: "ended",
    collection: "popular",
  },
  severance: {
    genre: "sci-fi",
    country: "us",
    status: "ongoing",
    collection: "popular",
  },
  "the-last-of-us": {
    genre: "drama",
    country: "us",
    status: "ongoing",
    collection: "popular",
  },
  "better-call-saul": {
    genre: "crime",
    country: "us",
    status: "ended",
    collection: "popular",
  },
  "the-bear": {
    genre: "drama",
    country: "us",
    status: "ongoing",
    collection: "popular",
  },
  dark: {
    genre: "mystery",
    country: "de",
    status: "ended",
    collection: "popular",
  },
  adolescence: {
    genre: "crime",
    country: "gb",
    status: "ended",
    collection: "new",
  },
  shogun: {
    genre: "history",
    country: "us",
    status: "ongoing",
    collection: "new",
  },
  fallout: {
    genre: "sci-fi",
    country: "us",
    status: "ongoing",
    collection: "new",
  },
  "bir-baskadir": {
    genre: "drama",
    country: "tr",
    status: "ended",
    collection: "popular",
  },
};

const originalLanguage: Partial<
  Record<string, (typeof productionLanguages)[number]>
> = {
  dark: "de",
  shogun: "ja",
  "bir-baskadir": "tr",
  sahsiyet: "tr",
  masum: "tr",
};

export const discoverPreview = [...shows, ...discoverAdditions].flatMap(
  (show) => {
    const entry = classification[show.slug];
    return entry
      ? [
          {
            show,
            ...entry,
            language: originalLanguage[show.slug] ?? ("en" as const),
          },
        ]
      : [];
  },
);
