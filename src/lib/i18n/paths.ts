import type { Locale } from "./locale";

export const unlocalizedPath = (path: string) =>
  path.replace(/^\/(?:tr|en)(?=\/|$)/u, "") || "/";

export const localizedHref = (href: string, locale: Locale) => {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.replace(/^\/(?:tr|en)(?=\/|[?#]|$)/u, "");
  return `/${locale}${path.startsWith("/") ? path : "/" + path}`;
};
