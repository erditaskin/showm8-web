import { featured, type Show } from "./catalog";

type Season = { number: number; episodes: { number: number; title: string }[] };

const previews: Record<string, { synopsis: string; seasons: string[][] }> = {
  sahsiyet: {
    synopsis:
      "Emekli bir adliye memuru aldığı teşhisin ardından geçmişiyle hesaplaşmaya başlar.",
    seasons: [["1. Bölüm"]],
  },
  masum: {
    synopsis:
      "Emekli bir komiserin ailesi, eski bir soruşturmanın yeniden açılmasıyla yüzleşir.",
    seasons: [["1. Bölüm"]],
  },
  adolescence: {
    synopsis:
      "Bir cinayet soruşturması, bir gencin ailesini ve çevresini sarsar.",
    seasons: [["Episode 1"]],
  },
  shogun: {
    synopsis:
      "Japonya’da iç savaşın eşiğinde bir yabancının gelişi, güç dengesini değiştirir.",
    seasons: [["Anjin"]],
  },
  fallout: {
    synopsis:
      "Nükleer felaketin ardından bir sığınak sakini, yeryüzünde ailesini aramaya çıkar.",
    seasons: [["The End"]],
  },
  "bir-baskadir": {
    synopsis:
      "İstanbul’da farklı çevrelerden gelen insanların yolları bir terapi görüşmesiyle kesişir.",
    seasons: [["Bölüm 1"]],
  },
  severance: {
    synopsis: featured.summary,
    seasons: [
      ["Good News About Hell", "Half Loop", "In Perpetuity"],
      ["Hello, Ms. Cobel", "Goodbye, Mrs. Selvig", "Who Is Alive?"],
    ],
  },
  "the-last-of-us": {
    synopsis:
      "Bir salgının ardından Joel, Ellie’yi Amerika boyunca güvenli bir yere götürmekle görevlendirilir.",
    seasons: [
      ["When You're Lost in the Darkness", "Infected"],
      ["Future Days", "Through the Valley"],
    ],
  },
  "better-call-saul": {
    synopsis:
      "Avukat Jimmy McGill, kariyerini kurmaya çalışırken Saul Goodman’a dönüşür.",
    seasons: [["Uno", "Mijo"]],
  },
  "the-bear": {
    synopsis:
      "Genç bir şef, ailesinin Chicago’daki sandviç dükkânını devralır.",
    seasons: [
      ["System", "Hands", "Brigade"],
      ["Beef", "Pasta"],
    ],
  },
  dark: {
    synopsis:
      "Küçük bir kasabada bir çocuğun kaybolması, dört ailenin hayatını birbirine bağlayan sırları ortaya çıkarır.",
    seasons: [
      ["Secrets", "Lies", "Past and Present"],
      ["Beginnings and Endings", "Dark Matter"],
    ],
  },
};

export const catalogPreview = (show: Show) => {
  const preview = previews[show.slug];
  const seasons: Season[] = (preview?.seasons ?? []).map((titles, index) => ({
    number: index + 1,
    episodes: titles.map((title, position) => ({
      number: position + 1,
      title,
    })),
  }));
  if (!seasons.some(({ number }) => number === show.season)) {
    seasons.push({
      number: show.season,
      episodes: [{ number: show.number, title: show.episode }],
    });
  }
  return { synopsis: preview?.synopsis, seasons };
};

export const episodeKey = (season: number, episode: number) =>
  `${season}:${episode}`;
