const stills: Record<string, Record<string, string>> = {
  severance: {
    "1:1": "396/991497",
    "1:2": "396/991498",
    "1:3": "396/991499",
    "2:1": "552/1381306",
    "2:2": "552/1381307",
    "2:3": "553/1384260",
  },
  "the-bear": {
    "1:1": "413/1034362",
    "1:2": "465/1164943",
    "1:3": "465/1164944",
    "2:1": "465/1164933",
    "2:2": "465/1162969",
  },
  "the-last-of-us": {
    "1:1": "442/1106184",
    "1:2": "443/1108478",
    "2:1": "563/1409452",
    "2:2": "567/1417701",
  },
  "better-call-saul": {
    "1:1": "399/998482",
    "1:2": "399/998483",
    "6:1": "405/1013168",
  },
  shogun: { "1:1": "506/1265151" },
  dark: {
    "1:1": "408/1020106",
    "1:2": "408/1020107",
    "1:3": "408/1020108",
    "2:1": "202/506564",
    "2:2": "408/1020119",
  },
};

export const episodeStill = (slug: string, season: number, episode: number) => {
  const image = stills[slug]?.[`${season}:${episode}`];
  return image
    ? `https://static.tvmaze.com/uploads/images/original_untouched/${image}.jpg`
    : undefined;
};

export const episodeRatings = [
  { score: 2, key: "poor", share: 1 },
  { score: 4, key: "okay", share: 2 },
  { score: 6, key: "good", share: 8 },
  { score: 8, key: "great", share: 34 },
  { score: 10, key: "wow", share: 55 },
] as const;

export const episodeReactions = [
  { key: "happy", emoji: "😄", share: 12 },
  { key: "confused", emoji: "😕", share: 9 },
  { key: "sad", emoji: "😢", share: 10 },
  { key: "scared", emoji: "😨", share: 4 },
  { key: "frustrated", emoji: "😡", share: 6 },
  { key: "shocked", emoji: "😮", share: 32 },
  { key: "excited", emoji: "😆", share: 25 },
  { key: "bored", emoji: "😒", share: 2 },
] as const;

export type EpisodeRating = (typeof episodeRatings)[number]["score"];
export type EpisodeReaction = (typeof episodeReactions)[number]["key"];
