import { showFromWire, type WebBootstrap } from "../api/bootstrap";
import { creditPerson, credits, filmBySlug, films } from "../data/credits-preview";
import { personById } from "../data/social-preview";
import { catalogPreview } from "../data/catalog-detail-preview";
import { discoverAdditions, shows } from "../data/catalog";

export const navigation = [
  { key: "home", path: "/", requiresAuth: false },
  { key: "discover", path: "/discover", requiresAuth: false },
  { key: "calendar", path: "/calendar", requiresAuth: false },
  { key: "friends", path: "/friends", requiresAuth: false },
  { key: "profile", path: "/profile", requiresAuth: false },
] as const;

export const watchlistPath = "/watchlist";

export const showPath = (slug: string) => `/shows/${slug}`;

export const seasonPath = (slug: string, season: number) =>
  `${showPath(slug)}/seasons/${season}`;

export const episodePath = (slug: string, season: number, episode: number) =>
  `${seasonPath(slug, season)}/episodes/${episode}`;

const previewRoutes = {
  "/diary": "diary",
  "/login": "signIn",
  "/register": "register",
  "/forgot-password": "forgotPassword",
  "/reset-password": "resetPassword",
  "/profile/settings": "settings",
  "/profile/preview": "profilePreview",
  "/lists": "lists",
  "/notifications": "notifications",
  "/messages": "messages",
  "/catalog-corrections": "corrections",
  "/moderation": "moderation",
} as const;

export const matchRoute = (pathname: string, bootstrap: WebBootstrap = { enabled: false }) => {
  const { detail, member: remoteMember } = bootstrap;
  const path = pathname.replace(/\/+$/u, "") || "/";
  const page = navigation.find((item) => item.path === path);
  if (page) return { ...page, requiresAuth: bootstrap.enabled && page.key === "profile" };
  if (path === "/admin") return { key: "admin", requiresAuth: true } as const;
  if (path === watchlistPath)
    return { key: "watchlist", requiresAuth: bootstrap.enabled } as const;
  const matchPreview = Object.entries(previewRoutes).find(
    ([pathname]) => pathname === path,
  )?.[1];
  if (matchPreview) return { key: matchPreview, requiresAuth: ["messages", "notifications", "settings", "profilePreview", "lists", "moderation", "corrections"].includes(matchPreview) } as const;
  const member = path.startsWith("/members/")
    ? remoteMember === undefined ? personById(path.slice(9)) : remoteMember
    : undefined;
  if (member) return { key: "member", member, requiresAuth: false } as const;

  if (path.startsWith("/people/")) {
    const id = path.slice(8);
    const source = bootstrap.reference?.credits as typeof credits | undefined;
    const person = bootstrap.enabled ? Object.values(source ?? {}).flat().find((item) => item.id === id) : creditPerson(id);
    if (person)
      return { key: "creditPerson", person, requiresAuth: false } as const;
  }
  if (path.startsWith("/films/")) {
    const slug = path.slice(7);
    const source = bootstrap.reference?.films as typeof films | undefined;
    const film = bootstrap.enabled ? source?.find((item) => item.slug === slug) : filmBySlug(slug);
    if (film) return { key: "film", film, requiresAuth: false } as const;
  }

  const match =
    /^\/shows\/([a-z0-9-]+)(?:\/seasons\/([1-9][0-9]*)(?:\/episodes\/([1-9][0-9]*))?)?$/u.exec(
      path,
    );
  const show = detail === undefined
    ? [...shows, ...discoverAdditions].find((item) => item.slug === match?.[1])
    : detail && detail.slug === match?.[1] ? showFromWire(detail, detail.seasons.find((item) => item.number === detail.featuredSeason)?.episodes.find((item) => item.number === detail.featuredEpisode)?.title) : undefined;
  if (show) {
    const season = (detail?.seasons ?? catalogPreview(show).seasons).find(
      (item) => item.number === Number(match?.[2]),
    );
    const episode = season?.episodes.find(
      (item) => item.number === Number(match?.[3]),
    );
    if ((!match?.[2] || season) && (!match?.[3] || episode)) {
      return {
        key: "catalog",
        show,
        season: match?.[2],
        episode: match?.[3],
        episodeTitle: episode?.title,
        requiresAuth: false,
      } as const;
    }
  }
  return { key: "notFound", requiresAuth: false } as const;
};
