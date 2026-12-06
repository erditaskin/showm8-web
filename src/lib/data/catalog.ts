const image = (file: string) => `https://image.tmdb.org/t/p/w500/${file}`;

export const shows = [
  {
    slug: "severance",
    title: "Severance",
    year: 2022,
    genre: "Bilim kurgu",
    rating: "8,7",
    poster: image("pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg"),
    color: "#42676d",
    episode: "Hello, Ms. Cobel",
    season: 2,
    number: 1,
  },
  {
    slug: "the-last-of-us",
    title: "The Last of Us",
    year: 2023,
    genre: "Drama",
    rating: "8,6",
    poster: image("uDgy6hyPd82kOHh6I95FLtLnj6p.jpg"),
    color: "#5b4c38",
    episode: "Future Days",
    season: 2,
    number: 1,
  },
  {
    slug: "better-call-saul",
    title: "Better Call Saul",
    year: 2015,
    genre: "Suç",
    rating: "9,0",
    poster: image("fC2HDm5t0kHl7mTm7jxMR31b7by.jpg"),
    color: "#977330",
    episode: "Wine and Roses",
    season: 6,
    number: 1,
  },
  {
    slug: "the-bear",
    title: "The Bear",
    year: 2022,
    genre: "Drama",
    rating: "8,5",
    poster: image("sHFlbKS3WLqMnp9t2ghADIJFnuQ.jpg"),
    color: "#3c526f",
    episode: "System",
    season: 1,
    number: 1,
  },
  {
    slug: "dark",
    title: "Dark",
    year: 2017,
    genre: "Gizem",
    rating: "8,7",
    poster: image("apbrbWs8M9lyOpJYU5WXrpFbk1Z.jpg"),
    color: "#403b33",
    episode: "Secrets",
    season: 1,
    number: 1,
  },
];

export type Show = (typeof shows)[number];

export const featured = {
  ...shows[0],
  summary:
    "Bir grup çalışan, iş anılarını kişisel hayatlarından ayıran bir prosedürün ardındaki gerçeği keşfetmeye başlar.",
};

export const discoverAdditions: Show[] = [
  {
    slug: "adolescence",
    title: "Adolescence",
    year: 2025,
    genre: "Suç",
    rating: "8,2",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/558/1395109.jpg",
    color: "#47505b",
    episode: "Episode 1",
    season: 1,
    number: 1,
  },
  {
    slug: "shogun",
    title: "Shōgun",
    year: 2024,
    genre: "Tarih",
    rating: "8,6",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/506/1265637.jpg",
    color: "#493b35",
    episode: "Anjin",
    season: 1,
    number: 1,
  },
  {
    slug: "fallout",
    title: "Fallout",
    year: 2024,
    genre: "Bilim kurgu",
    rating: "8,4",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/599/1499142.jpg",
    color: "#526441",
    episode: "The End",
    season: 1,
    number: 1,
  },
  {
    slug: "bir-baskadir",
    title: "Bir Başkadır",
    year: 2020,
    genre: "Drama",
    rating: "8,5",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/282/707240.jpg",
    color: "#70453f",
    episode: "Bölüm 1",
    season: 1,
    number: 1,
  },
  {
    slug: "sahsiyet",
    title: "Şahsiyet",
    year: 2018,
    genre: "Suç",
    rating: "9,0",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/486/1217294.jpg",
    color: "#493732",
    episode: "1. Bölüm",
    season: 1,
    number: 1,
  },
  {
    slug: "masum",
    title: "Masum",
    year: 2017,
    genre: "Suç",
    rating: "8,3",
    poster:
      "https://static.tvmaze.com/uploads/images/original_untouched/129/322789.jpg",
    color: "#313941",
    episode: "1. Bölüm",
    season: 1,
    number: 1,
  },
];
