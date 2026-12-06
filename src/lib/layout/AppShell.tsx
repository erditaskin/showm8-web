import { UserMenu } from "./UserMenu";
import { localizedHref } from "../../lib/i18n/paths";
import { PageRail, SocialMenu } from "./SocialRail";
import { useLocale } from "../i18n/locale";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  Compass,
  House,
  MessagesSquare,
  Search,
  UserRound,
  UsersRound,
} from "lucide-react";
import { navigation } from "../router/routes";
import { ThemeControl } from "../theme/ThemeControl";
import { AppLink } from "../ui/AppLink";
import { AppFooter } from "./AppFooter";
import { Brand } from "./Brand";

const icons = {
  home: House,
  discover: Compass,
  calendar: CalendarDays,
  friends: UsersRound,
  profile: UserRound,
};

export const AppShell = ({
  active,
  signedIn,
  children,
}: {
  active: string;
  signedIn: boolean;
  children: ReactNode;
}) => {
  const { socialTr, tr, locale } = useLocale();
  const account = [
    "signIn",
    "register",
    "forgotPassword",
    "resetPassword",
  ].includes(active);
  if (account)
    return (
      <div className="shell account-shell">
        <header className="app-header account-header">
          <Brand />
          <div className="header-actions">
            <ThemeControl />
            <AppLink href="/" variant="secondary">
              <ArrowLeft size={15} aria-hidden="true" />
              {tr.home}
            </AppLink>
          </div>
        </header>
        <main className="app-main account-main">{children}</main>
      </div>
    );

  const ownRail = [
    "home",
    "member",
    "profile",
    "profilePreview",
    "diary",
    "settings",
    "messages",
    "corrections",
    "catalog",
    "film",
  ].includes(active);
  return (
    <div className="shell social-shell">
      <header className="app-header">
        <Brand />
        <nav className="app-nav" aria-label={tr.navigation}>
          {navigation.map(({ key, path }) => {
            const Icon = icons[key];
            return (
              <AppLink
                key={key}
                href={path}
                aria-current={active === key ? "page" : undefined}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{tr[key]}</span>
              </AppLink>
            );
          })}
        </nav>
        <div className="header-actions">
          <form className="header-search" action={localizedHref("/discover", locale)}>
            <Search size={17} aria-hidden="true" />
            <input name="q" aria-label={tr.search} placeholder={tr.search} />
          </form>
          <ThemeControl />
          <AppLink
            className="header-social-link"
            href="/notifications"
            aria-label={socialTr.notifications}
            title={socialTr.notifications}
          >
            <Bell size={18} aria-hidden="true" />
          </AppLink>
          <AppLink
            className="header-social-link"
            href="/messages"
            aria-label={socialTr.messages}
            title={socialTr.messages}
          >
            <MessagesSquare size={18} aria-hidden="true" />
          </AppLink>
          {signedIn ? <UserMenu /> : <AppLink href="/login" variant="secondary">{tr.signIn}</AppLink>}
        </div>
      </header>
      <main className="app-main social-layout">
        <SocialMenu active={active} />
        <div
          className={`social-content ${ownRail ? "" : "standard-detail-grid"}`}
        >
          {ownRail ? (
            children
          ) : (
            <>
              <div className="route-main-content">{children}</div>
              <PageRail />
            </>
          )}
        </div>
      </main>
      <AppFooter />
    </div>
  );
};
