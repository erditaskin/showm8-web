import { Admin } from "./pages/admin/Admin";
import { unlocalizedPath } from "./lib/i18n/paths";
import { useEffect } from "react";
import { useRealtime } from "./lib/api/social";
import { useExtras } from "./lib/i18n/extras";
import { BootstrapContext, useBootstrap, type WebBootstrap } from "./lib/api/bootstrap";
import { Diary } from "./pages/diary/Diary";
import { CreditPerson, FilmDetails } from "./pages/credits/Credits";
import { LocaleContext, useLocale, type Locale } from "./lib/i18n/locale";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSession } from "./lib/bootstrap/useSession";
import { AppShell } from "./lib/layout/AppShell";
import { matchRoute } from "./lib/router/routes";
import { AppLink } from "./lib/ui/AppLink";
import { Calendar } from "./pages/calendar/Calendar";
import { Catalog } from "./pages/catalog/Catalog";
import { Discover } from "./pages/discover/Discover";
import { Home } from "./pages/home/Home";
import { Watchlist } from "./pages/watchlist/Watchlist";
import { Account } from "./pages/account/Account";
import { Profile } from "./pages/profile/Profile";
import { Lists } from "./pages/profile/Lists";
import { Friends } from "./pages/social/Friends";
import { Messages } from "./pages/social/Messages";
import { Notifications } from "./pages/social/Notifications";
import { Corrections } from "./pages/moderation/Corrections";
import { Moderation } from "./pages/moderation/Moderation";

const RouteContent = ({ url, signedIn }: { url: URL; signedIn: boolean }) => {
  const { tr } = useLocale();
  const bootstrap = useBootstrap();
  const route = matchRoute(url.pathname, bootstrap);
  if (route.requiresAuth && !signedIn) {
    return (
      <section className="surface gate">
        <h1>{tr.signIn}</h1>
        <p>{tr.signInRequired}</p>
        <AppLink href={`/login?next=${encodeURIComponent(url.pathname + url.search)}`} variant="primary">
          {tr.signIn}
        </AppLink>
      </section>
    );
  }
  switch (route.key) {
    case "admin":
      return <Admin />;
    case "home":
      return <Home />;
    case "discover":
      return <Discover params={url.searchParams} />;
    case "calendar":
      return (
        <Calendar
          date={url.searchParams.get("date")}
          view={url.searchParams.get("view")}
          filter={url.searchParams.get("filter")}
        />
      );
    case "watchlist":
      return <Watchlist status={url.searchParams.get("status")} />;
    case "diary":
      return <Diary params={url.searchParams} />;
    case "creditPerson":
      return <CreditPerson id={route.person.id} name={route.person.name} />;
    case "film":
      return <FilmDetails film={route.film} />;
    case "catalog":
      return (
        <Catalog
          show={route.show}
          season={route.season}
          episode={route.episode}
          episodeTitle={route.episodeTitle}
        />
      );
    case "friends":
      return <Friends section={url.searchParams.get("section")} />;
    case "member":
      return <Friends member={route.member} />;
    case "profile":
      return <Profile signedIn={signedIn} />;
    case "profilePreview":
      return <Profile signedIn={signedIn} publicView />;
    case "settings":
      return <Profile signedIn={signedIn} settings />;
    case "lists":
      return (
        <Lists
          id={url.searchParams.get("id")}
          creating={url.searchParams.get("new") === "1"}
        />
      );
    case "messages":
      return <Messages member={url.searchParams.get("member")} />;
    case "notifications":
      return (
        <Notifications
          unreadOnly={url.searchParams.get("filter") === "unread"}
        />
      );
    case "corrections":
      return <Corrections show={url.searchParams.get("show")} />;
    case "moderation":
      return <Moderation queue={url.searchParams.get("queue")} />;
    case "signIn":
    case "register":
    case "forgotPassword":
    case "resetPassword":
      return <Account mode={route.key} />;
    default:
      return (
        <section className="surface gate">
          <h1>{tr[route.key]}</h1>
          <p>{tr.empty}</p>
        </section>
      );
  }
};

const RuntimeStatus = () => {
  const { enabled, viewer } = useBootstrap();
  const copy = useExtras();
  const [message, setMessage] = useState("");
  useRealtime(enabled && !!viewer);
  useEffect(() => {
    const failure = () => setMessage(copy.requestFailed);
    window.addEventListener("showm8-save-failed", failure);
    return () => window.removeEventListener("showm8-save-failed", failure);
  }, [copy.requestFailed]);
  return message ? <div className="surface mock-panel" role="alert" onClick={() => setMessage("")}>{message}</div> : null;
};

export const App = ({ href, locale, bootstrap }: { href: string; locale: Locale; bootstrap: WebBootstrap }) => {
  const [queryClient] = useState(() => new QueryClient());
  const preview = useSession();
  const signedIn = bootstrap.enabled ? Boolean(bootstrap.viewer) : preview;
  const url = new URL(href, "https://show8.com");
  url.pathname = unlocalizedPath(url.pathname);
  const route = matchRoute(url.pathname, bootstrap);
  return (
    <BootstrapContext.Provider value={bootstrap}>
    <LocaleContext.Provider value={{ locale, href }}>
      <QueryClientProvider client={queryClient}>
        {route.key === "admin" ? <Admin /> : <AppShell active={route.key} signedIn={signedIn}>
          <RuntimeStatus />
          <RouteContent url={url} signedIn={signedIn} />
        </AppShell>}
      </QueryClientProvider>
    </LocaleContext.Provider>
    </BootstrapContext.Provider>
  );
};
