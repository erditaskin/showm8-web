import { unlocalizedPath } from "./lib/i18n/paths";
import type { WebBootstrap } from "./lib/api/bootstrap";
import type { Locale } from "./lib/i18n/locale";
import { renderToString } from "react-dom/server";
import { App } from "./App";
import { matchRoute } from "./lib/router/routes";
import { metadataFor } from "./lib/seo/metadata";

export const render = (href: string, indexEnabled: boolean, locale: Locale, bootstrap: WebBootstrap, publicOrigin = "https://show8.com") => {
  const url = new URL(href, publicOrigin);
  const route = matchRoute(unlocalizedPath(url.pathname), bootstrap);
  return {
    html: renderToString(<App href={href} locale={locale} bootstrap={bootstrap} />),
    head: metadataFor(url, indexEnabled, locale, bootstrap),
    status: route.key === "notFound" ? 404 : route.key === "admin" && bootstrap.viewer && (!bootstrap.viewer.admin || bootstrap.viewer.state !== "active") ? 403 : 200,
  };
};
