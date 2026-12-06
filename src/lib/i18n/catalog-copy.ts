import type { Show } from "../data/catalog";
import { translations, type Locale } from "./locale";

const englishSynopses: Record<string, string> = {
  sahsiyet:
    "A retired court clerk confronts his past after receiving a diagnosis.",
  masum:
    "A retired commissioner’s family faces the consequences of a reopened investigation.",
  severance:
    "A group of employees discovers the truth behind a procedure that separates their work memories from their personal lives.",
  "the-last-of-us":
    "After a pandemic, Joel is tasked with taking Ellie across the United States to safety.",
  "better-call-saul":
    "Lawyer Jimmy McGill transforms into Saul Goodman as he tries to build his career.",
  "the-bear": "A young chef takes over his family’s sandwich shop in Chicago.",
  dark: "The disappearance of a child in a small town exposes secrets linking four families.",
  adolescence:
    "A murder investigation shakes a boy’s family and the community around him.",
  shogun:
    "On the brink of civil war in Japan, the arrival of a foreigner shifts the balance of power.",
  fallout:
    "After a nuclear catastrophe, a vault dweller ventures to the surface to find her family.",
  "bir-baskadir":
    "People from different walks of life in Istanbul cross paths through a therapy session.",
};

export const genreLabel = (show: Show, locale: Locale) =>
  ((translations[locale].extra.genreLabels as Record<string, string>)[show.genre] ?? show.genre);
export const synopsisLabel = (
  show: Show,
  synopsis: string | undefined,
  locale: Locale,
) => (locale === "en" ? (englishSynopses[show.slug] ?? synopsis) : synopsis);
export const relativePreviewTime = (time: string, locale: Locale) =>
  locale === "tr"
    ? time
    : time
        .replace(/(\d+) dk önce/u, "$1 min ago")
        .replace(
          /(\d+) sa önce/u,
          (_, count: string) => `${count} ${count === "1" ? "hr" : "hrs"} ago`,
        )
        .replace("Dün", "Yesterday");
