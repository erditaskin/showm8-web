import { allWatchlistShows } from "./watchlist-preview";

export const creditKinds = ["actor", "director", "writer"] as const;
type Role = (typeof creditKinds)[number];
type Credit = {
  id: string;
  name: string;
  kind: Role;
  character?: string;
  profile?: {
    birthDate?: string;
    portrait?: string;
    portraitSourceUrl?: string;
    portraitCredit?: string;
    portraitLicenseUrl?: string;
    bio?: Record<"tr" | "en", string>;
    sourceUrl?: string;
    sourceLabel?: string;
  };
};
const credit = (
  id: string,
  name: string,
  kind: Role,
  character?: string,
): Credit => ({ id, name, kind, character });
export const credits: Record<string, Credit[]> = {
  sahsiyet: [
    credit("haluk-bilginer", "Haluk Bilginer", "actor", "Agâh Beyoğlu"),
    credit("cansu-dere", "Cansu Dere", "actor", "Nevra Elmas"),
    credit("onur-saylak", "Onur Saylak", "director"),
    credit("hakan-gunday", "Hakan Günday", "writer"),
  ],
  masum: [
    credit("haluk-bilginer", "Haluk Bilginer", "actor", "Cevdet"),
    credit("ali-atay", "Ali Atay", "actor", "Yusuf"),
    credit("seren-yuce", "Seren Yüce", "director"),
    credit("berkun-oya", "Berkun Oya", "writer"),
  ],
  severance: [
    credit("adam-scott", "Adam Scott", "actor", "Mark Scout"),
    credit("britt-lower", "Britt Lower", "actor", "Helly Riggs"),
    credit("ben-stiller", "Ben Stiller", "director"),
    credit("dan-erickson", "Dan Erickson", "writer"),
  ],
  "the-bear": [
    credit(
      "jeremy-allen-white",
      "Jeremy Allen White",
      "actor",
      "Carmy Berzatto",
    ),
    credit("ayo-edebiri", "Ayo Edebiri", "actor", "Sydney Adamu"),
    credit("christopher-storer", "Christopher Storer", "director"),
    credit("christopher-storer", "Christopher Storer", "writer"),
  ],
  "the-last-of-us": [
    credit("pedro-pascal", "Pedro Pascal", "actor", "Joel Miller"),
    credit("bella-ramsey", "Bella Ramsey", "actor", "Ellie Williams"),
    credit("craig-mazin", "Craig Mazin", "director"),
    credit("neil-druckmann", "Neil Druckmann", "writer"),
  ],
  "bir-baskadir": [
    credit("oyku-karayel", "Öykü Karayel", "actor", "Meryem"),
    credit("fatih-artman", "Fatih Artman", "actor", "Yasin"),
    credit("berkun-oya", "Berkun Oya", "director"),
    credit("berkun-oya", "Berkun Oya", "writer"),
  ],
  dark: [
    credit("louis-hofmann", "Louis Hofmann", "actor", "Jonas"),
    credit("baran-bo-odar", "Baran bo Odar", "director"),
    credit("jantje-friese", "Jantje Friese", "writer"),
  ],
  "better-call-saul": [
    credit("bob-odenkirk", "Bob Odenkirk", "actor", "Jimmy McGill"),
    credit("rhea-seehorn", "Rhea Seehorn", "actor", "Kim Wexler"),
    credit("peter-gould", "Peter Gould", "director"),
    credit("vince-gilligan", "Vince Gilligan", "writer"),
  ],
  shogun: [
    credit("hiroyuki-sanada", "Hiroyuki Sanada", "actor", "Yoshii Toranaga"),
    credit("anna-sawai", "Anna Sawai", "actor", "Toda Mariko"),
    credit("frederick-e-o-toye", "Frederick E. O. Toye", "director"),
    credit("rachel-kondo", "Rachel Kondo", "writer"),
  ],
  fallout: [
    credit("ella-purnell", "Ella Purnell", "actor", "Lucy MacLean"),
    credit("walton-goggins", "Walton Goggins", "actor", "The Ghoul"),
    credit("jonathan-nolan", "Jonathan Nolan", "director"),
    credit("geneva-robertson-dworet", "Geneva Robertson-Dworet", "writer"),
  ],
  adolescence: [
    credit("stephen-graham", "Stephen Graham", "actor", "Eddie Miller"),
    credit("philip-barantini", "Philip Barantini", "director"),
    credit("jack-thorne", "Jack Thorne", "writer"),
    credit("stephen-graham", "Stephen Graham", "writer"),
  ],
  arrival: [
    credit("amy-adams", "Amy Adams", "actor", "Louise Banks"),
    credit("denis-villeneuve", "Denis Villeneuve", "director"),
    credit("eric-heisserer", "Eric Heisserer", "writer"),
  ],
  "perfect-days": [
    credit("koji-yakusho", "Kōji Yakusho", "actor", "Hirayama"),
    credit("wim-wenders", "Wim Wenders", "director"),
    credit("wim-wenders", "Wim Wenders", "writer"),
  ],
  "dune-part-two": [
    credit("denis-villeneuve", "Denis Villeneuve", "director"),
    credit("denis-villeneuve", "Denis Villeneuve", "writer"),
  ],
  bottoms: [credit("ayo-edebiri", "Ayo Edebiri", "actor", "Josie")],
  "burning-days": [credit("fatih-artman", "Fatih Artman", "actor", "Şahin")],
};

export const films = [
  { slug: "arrival", title: "Arrival", year: 2016 },
  { slug: "perfect-days", title: "Perfect Days", year: 2023 },
  { slug: "dune-part-two", title: "Dune: Part Two", year: 2024 },
  { slug: "bottoms", title: "Bottoms", year: 2023 },
  { slug: "burning-days", title: "Kurak Günler", year: 2022 },
];
export const creditPerson = (id: string) =>
  Object.values(credits)
    .flat()
    .find((item) => item.id === id);
export const filmBySlug = (slug: string) =>
  films.find((item) => item.slug === slug);
export const filmography = (id: string) =>
  Object.entries(credits).flatMap(([slug, cast]) => {
    const roles = cast.filter((person) => person.id === id);
    const show = allWatchlistShows.find((entry) => entry.slug === slug);
    const film = filmBySlug(slug);
    return roles.length && (show || film)
      ? [
          {
            slug,
            title: (show ?? film)?.title,
            year: (show ?? film)?.year,
            poster: show?.poster,
            film: Boolean(film),
            roles,
          },
        ]
      : [];
  });
