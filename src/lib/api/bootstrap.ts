import type { Person } from "../data/social-preview";
import type { Show } from "../data/catalog";
import { createContext, useContext } from "react";

export type CatalogWire = {
  slug: string; title: string; year: number; genre: string; rating: string; poster: string; color: string;
  featuredSeason: number; featuredEpisode: number;
  metadata: { sourceUrl?: string; synopsis?: string; synopsisEn?: string; genre?: string; country?: string; status?: string; collection?: string; language?: string };
};
export type CatalogDetailWire = CatalogWire & { seasons: { number: number; episodes: { number: number; title: string }[] }[] };
export type HomeCatalogPage = { items: CatalogWire[]; nextCursor: string | null };
export type DiscoverCatalogPage = { items: CatalogWire[]; total: number; page: number; pages: number };
export type WebBootstrap = {
  enabled: boolean;
  today?: string;
  member?: Person | null;
  reference?: Record<string, unknown>;
  viewer?: { id: string; username: string; locale: "tr" | "en"; moderator: boolean; admin?: boolean; state?: string };
  catalog?: CatalogWire[];
  homeCatalog?: HomeCatalogPage;
  discovery?: { results?: DiscoverCatalogPage; popular?: DiscoverCatalogPage; newShows?: DiscoverCatalogPage };
  detail?: CatalogDetailWire | null;
};
export const BootstrapContext = createContext<WebBootstrap>({ enabled: false });
export const useBootstrap = () => useContext(BootstrapContext);
export const apiStill = (bootstrap: WebBootstrap, slug: string, season: number, episode: number) =>
  (bootstrap.reference?.stills as Record<string, Record<string, string>> | undefined)?.[slug]?.[`${season}:${episode}`];


export const submitCredentials = async (mode: "signIn" | "register", form: FormData) => {
  const response = await fetch(mode === "register" ? "/api/v1/accounts" : "/api/v1/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
      ...(mode === "register" ? { username: String(form.get("username") ?? "").trim(), locale: document.documentElement.lang === "tr" ? "tr" : "en" } : {}),
    }),
  });
  return response.ok ? "ok" : response.status === 409 ? "conflict" : response.status === 422 ? "validation" : response.status === 401 ? "invalid" : "unavailable";
};

export const showFromWire = (record: CatalogWire, featuredTitle = ""): Show => ({
  slug: record.slug, title: record.title, year: record.year, genre: record.genre, rating: record.rating,
  poster: record.poster, color: record.color, season: record.featuredSeason,
  number: record.featuredEpisode, episode: featuredTitle,
});
