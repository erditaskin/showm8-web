import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const production = process.argv.includes("--production");
const vite = production
  ? null
  : await (await import("vite")).createServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
const dist = resolve("dist");
const countryHeader = (
  process.env.SHOWM8_COUNTRY_HEADER ?? "cf-ipcountry"
).toLowerCase();
const productionRender = production
  ? (await import("./dist/server/entry-server.js")).render
  : null;
const productionTemplate = production
  ? await readFile(resolve(dist, "index.html"), "utf8")
  : null;
const assetTypes = {
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  png: "image/png",
};

const publicOrigin = new URL(process.env.SHOWM8_PUBLIC_ORIGIN ?? "https://show8.com").origin;
const apiOrigin = process.env.SHOWM8_API_ORIGIN;
const catalogRoute = /^\/shows\/([a-z0-9-]+)(?:\/|$)/u;

const readApi = async (path, cookie) => {
  const response = await fetch(new URL(path, apiOrigin), {
    headers: cookie ? { Cookie: cookie } : undefined,
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    if (response.status === 404) return undefined;
    throw new Error(`API response ${response.status}`);
  }
  return response.json();
};

const loadBootstrap = async (path, cookies) => {
  if (!apiOrigin) return { enabled: false };
  const slug = catalogRoute.exec(path)?.[1];
  const filmSlug = /^\/films\/([a-z0-9-]+)$/u.exec(path)?.[1];
  const person = /^\/people\/([a-z0-9-]+)$/u.exec(path)?.[1];
  const referenceNames = [
    ...(path === "/calendar" ? ["calendar"] : []),
    ...(slug ? ["stills"] : []),
    ...(/^(\/shows\/|\/films\/|\/people\/)/u.test(path) ? ["credits", "films"] : []),
    ...(["/", "/profile", "/profile/preview", "/diary"].includes(path) || path.startsWith("/members/") ? ["films"] : []),
  ];
  const memberName = /^\/members\/([a-z0-9_.]{2,32})$/u.exec(path)?.[1];
  const [viewer, catalogResult, detail, memberResult, reference] = await Promise.all([
    cookies?.includes("showm8_session=") ? readApi("/v1/session", cookies) : null,
    ["/discover", "/", "/watchlist", "/calendar", "/profile", "/profile/preview", "/lists", "/catalog-corrections", "/notifications", "/diary"].includes(path) || /^(\/people\/|\/members\/)/u.test(path) ? readApi("/v1/catalog") : undefined,
    slug ? readApi(`/v1/catalog/${slug}`) : undefined,
    memberName ? readApi(`/v1/members?username=${encodeURIComponent(memberName)}`, cookies) : undefined,
    Promise.all(referenceNames.map(async (name) => {
      const query = new URLSearchParams();
      if (name === "credits" && (slug || filmSlug)) query.set("slug", slug ?? filmSlug);
      if (name === "credits" && person) query.set("person", person);
      if (name === "stills" && slug) query.set("slug", slug);
      return [name, await readApi(`/v1/reference/${name}${query.size ? `?${query}` : ""}`)];
    })),
  ]);
  if (path === "/" && viewer) reference.push(["home", await readApi("/v1/me/home", cookies)]);
  return { enabled: true, member: path.startsWith("/members/") ? memberResult?.[0] ?? null : undefined, reference: Object.fromEntries(reference),
    today: new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Istanbul", dateStyle: "short" }).format(new Date()),
    viewer: viewer ?? undefined, catalog: catalogResult?.items, detail: slug ? detail ?? null : undefined };
};

const renderRequest = async (request, response) => {
  try {
    const href = request.url ?? "/";
    const url = new URL(href, "http://localhost");
    const pathname = url.pathname;
    if (
      production &&
      (pathname.startsWith("/assets/") || pathname === "/favicon.png")
    ) {
      const asset = resolve(dist, "." + pathname);
      if (
        pathname !== "/favicon.png" &&
        !asset.startsWith(dist + sep + "assets" + sep)
      ) {
        response.writeHead(404).end();
        return;
      }
      const content = await readFile(asset).catch(() => null);
      if (!content) {
        response.writeHead(404).end();
        return;
      }
      response
        .writeHead(200, {
          "Content-Type":
            assetTypes[asset.split(".").at(-1)] ?? "application/octet-stream",
          "Cache-Control":
            pathname === "/favicon.png"
              ? "public,max-age=86400"
              : "public,max-age=31536000,immutable",
        })
        .end(content);
      return;
    }
    const explicit = /^\/(tr|en)(?=\/|$)/u.exec(pathname)?.[1];
    const viewPath = explicit ? pathname.slice(3) || "/" : pathname;
    const requested = url.searchParams.get("language");
    const queryLocale = requested === "tr" || requested === "en" ? requested : undefined;
    const preferred = /(?:^|;\s*)showm8_locale=(tr|en)(?:;|$)/u.exec(request.headers.cookie ?? "")?.[1];
    const country = request.headers[countryHeader] ?? process.env.SHOWM8_DEFAULT_COUNTRY;
    const countryLocale = String(country).trim().toUpperCase() === "TR" ? "tr" : "en";
    if (pathname === "/" && !queryLocale) {
      response.writeHead(302, {
        Location: `/${countryLocale}/${url.search}`,
        "Cache-Control": "private, no-store",
        Vary: countryHeader,
      }).end();
      return;
    }
    const bootstrap = await loadBootstrap(viewPath, request.headers.cookie);
    const locale = explicit ?? queryLocale ?? bootstrap.viewer?.locale ?? preferred ?? countryLocale;
    if (queryLocale || !explicit || pathname === `/${explicit}`) {
      if (queryLocale) url.searchParams.delete("language");
      response.writeHead(queryLocale ? 303 : explicit ? 308 : 302, {
        Location: `/${locale}${viewPath}${url.search}`,
        "Cache-Control": "private, no-store",
        ...(queryLocale && { "Set-Cookie": `showm8_locale=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${production ? "; Secure" : ""}` }),
      }).end();
      return;
    }
    const template =
      productionTemplate ??
      (await vite.transformIndexHtml(
        href,
        await readFile("index.html", "utf8"),
      ));
    const render =
      productionRender ??
      (await vite.ssrLoadModule("/src/entry-server.tsx")).render;
    const page = render(
      href,
      production && process.env.SHOWM8_INDEXING === "1",
      locale,
      bootstrap,
      publicOrigin,
    );
    response
      .writeHead(page.status, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Language": locale,
        "Referrer-Policy": viewPath === "/reset-password" ? "no-referrer" : "strict-origin-when-cross-origin",
        "Cache-Control": "private, no-cache",
        Vary: `Cookie, ${countryHeader}`,
      })
      .end(
        template
          .replace(/lang="tr"/u, `lang="${locale}"`)
          .replace("<!--seo-->", () => page.head)
          .replace("<!--bootstrap-->", () => `<script type="application/json" id="showm8-bootstrap">${JSON.stringify(bootstrap).replace(/</gu, "\\u003c")}</script>`)
          .replace("<!--app-->", () => page.html),
      );
  } catch (error) {
    vite?.ssrFixStacktrace(error);
    process.stderr.write(String(error.stack ?? error));
    response.writeHead(500).end("Internal Server Error");
  }
};

const server = createHttpServer((request, response) => {
  if (vite)
    vite.middlewares(
      request,
      response,
      () => void renderRequest(request, response),
    );
  else void renderRequest(request, response);
});

const port = Number(process.env.PORT ?? 3201);
server.listen(port, process.env.HOST ?? "127.0.0.1", () =>
  process.stdout.write(`Showm8 http://127.0.0.1:${port}\n`),
);
