import { translations } from "../i18n/locale";
import { localizedHref, unlocalizedPath } from "../i18n/paths";
import type { WebBootstrap } from "../api/bootstrap";
import { extraDictionary } from "../i18n/extras";
import { genreLabel } from "../i18n/catalog-copy";
import { dictionaries, type Locale } from "../i18n/locale";
import { episodeStill } from "../data/episode-preview";
import { matchRoute } from "../router/routes";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/gu, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

export const metadataFor = (
  url: URL,
  indexEnabled: boolean,
  locale: Locale,
  bootstrap?: WebBootstrap,
) => {
  const { tr, socialTr } = dictionaries[locale];
  const path = unlocalizedPath(url.pathname);
  const route = matchRoute(path, bootstrap);
  const catalog = route.key === "catalog" ? route : null;
  const previewLabels = {
    member: socialTr.members,
    profilePreview: socialTr.publicProfile,
    settings: socialTr.editProfile,
    lists: socialTr.lists,
    messages: socialTr.messages,
    notifications: socialTr.notifications,
    corrections: socialTr.corrections,
    moderation: socialTr.moderation,
    register: socialTr.register,
    forgotPassword: socialTr.forgotPassword,
    resetPassword: socialTr.resetPassword,
  };
  const labels: Record<string, unknown> = { ...tr, ...previewLabels };
  const routeLabel = labels[route.key];
  const extra = extraDictionary(locale);
  const label = catalog
    ? [
        catalog.show.title,
        catalog.season && `${tr.season} ${catalog.season}`,
        catalog.episodeTitle,
      ]
        .filter(Boolean)
        .join(" · ")
    : route.key === "member"
      ? route.member.name
      : typeof routeLabel === "string"
        ? routeLabel
        : "";
  const clean = path.replace(/\/+$/u, "") || "/";
  const absolute = (href: string) => escapeHtml(new URL(href, url.origin).href);
  const canonical = absolute(localizedHref(clean, locale));
  const indexable = ["home", "discover", "catalog", "film", "creditPerson"].includes(route.key);
  const alternates = indexable && !url.search ? [
    ...(["tr", "en"] as const).map((language) =>
      `<link rel="alternate" hreflang="${language}" href="${absolute(localizedHref(clean, language))}">`),
    ...(route.key === "home" ? [`<link rel="alternate" hreflang="x-default" href="${absolute("/en/")}">`] : []),
  ] : [];
  const named =
    route.key === "admin" ? translations[locale].admin.admin : route.key === "creditPerson"
      ? route.person.name
      : route.key === "film"
        ? route.film.title
        : route.key === "diary"
          ? extra.diary
          : label;
  const title = escapeHtml(`${named} · Showm8`);
  const description = escapeHtml(
    catalog
      ? `${label} · ${catalog.show.year} · ${genreLabel(catalog.show, locale)}`
      : tr.description,
  );

  const shareImage =
    catalog &&
    ((catalog.episode &&
      episodeStill(
        catalog.show.slug,
        Number(catalog.season),
        Number(catalog.episode),
      )) ||
      catalog.show.poster);

  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<meta name="robots" content="${indexEnabled && indexable && !url.search ? "index,follow" : "noindex,follow"}">`,
    `<link rel="canonical" href="${canonical}">`,
    ...alternates,
    `<meta property="og:locale" content="${locale === "tr" ? "tr_TR" : "en_US"}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:url" content="${canonical}">`,
    shareImage
      ? `<meta property="og:image" content="${escapeHtml(shareImage)}">`
      : "",
  ].join("\n");
};
