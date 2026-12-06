import { extraDictionary } from "../i18n/extras";
import { useMembers } from "../api/social";
import { useExtras } from "../i18n/extras";
import {
  Bell,
  Bookmark,
  CalendarDays,
  Compass,
  House,
  MessagesSquare,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { useLocale } from "../i18n/locale";
import { AppLink } from "../ui/AppLink";
import { MemberAvatar } from "../ui/MemberAvatar";

export const SocialMenu = ({ active }: { active: string }) => {
  const copy = useExtras();
  const { tr, socialTr: t } = useLocale();
  const links = [
    { key: "home", href: "/", name: tr.home, Icon: House },
    { key: "discover", href: "/discover", name: tr.discover, Icon: Compass },
    {
      key: "watchlist",
      href: "/watchlist",
      name: tr.watchlist,
      Icon: Bookmark,
    },
    {
      key: "calendar",
      href: "/calendar",
      name: tr.calendar,
      Icon: CalendarDays,
    },
    { key: "friends", href: "/friends", name: tr.friends, Icon: UsersRound },
    {
      key: "messages",
      href: "/messages",
      name: t.messages,
      Icon: MessagesSquare,
    },
    {
      key: "notifications",
      href: "/notifications",
      name: t.notifications,
      Icon: Bell,
    },
    { key: "profile", href: "/profile", name: tr.profile, Icon: UserRound },
  ];
  return (
    <nav className="surface social-menu" aria-label={tr.navigation}>
      {links.map(({ key, href, name, Icon }) => (
        <AppLink
          key={key}
          href={href}
          aria-current={
            active === key || (active === "member" && key === "friends")
              ? "page"
              : undefined
          }
        >
          <Icon size={20} aria-hidden="true" />
          <span>{name}</span>
        </AppLink>
      ))}
    </nav>
  );
};

export const FriendSuggestions = () => {
  const { locale, tr, socialTr: t } = useLocale();
  const { members: people, relationships, setRelationship, enabled, viewer } = useMembers();
  const candidates = people
    .filter((person) => {
      const state = relationships[person.id];
      return state !== "friend" && state !== "blocked";
    })
    .sort(
      (a, b) =>
        Number(Boolean(relationships[a.id])) -
        Number(Boolean(relationships[b.id])),
    )
    .slice(0, 4);
  return (
    <section
      className="surface social-suggestions"
      aria-labelledby="social-suggestions-title"
    >
      <header>
        <h2 id="social-suggestions-title">
          {extraDictionary(locale).friendSuggestions}
        </h2>
        <AppLink href="/friends?section=discover">{tr.all}</AppLink>
      </header>
      {candidates.length ? (
        <ul>
          {candidates.map((person) => {
            const state = relationships[person.id];
            return (
              <li key={person.id}>
                <AppLink href={`/members/${person.id}`} className="member-link">
                  <MemberAvatar person={person} />
                  <strong>{person.handle}</strong>
                </AppLink>
                {state === "outgoing" ? (
                  <small className="muted">
                    {extraDictionary(locale).sent}
                  </small>
                ) : (
                  <button
                    type="button"
                    className="social-suggestion-action"
                    aria-label={`${state === "incoming" ? t.accept : t.addFriend} · ${person.handle}`}
                    disabled={enabled && !viewer}
                    onClick={() => void setRelationship(person.id, state === "incoming" ? "friend" : "outgoing")}
                  >
                    <UserRoundPlus size={17} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">{t.friendEmpty}</p>
      )}
    </section>
  );
};

export const PageRail = () => {
  const copy = useExtras();
  const { tr, socialTr: t } = useLocale();
  return (
    <aside className="surface settings-rail page-rail">
      <h2>Showm8</h2>
      <nav>
        <AppLink href="/watchlist">{tr.watchlist}</AppLink>
        <AppLink href="/diary">{copy.diary}</AppLink>
        <AppLink href="/calendar">{tr.calendar}</AppLink>
        <AppLink href="/profile/settings">{copy.settings}</AppLink>
        <AppLink href="/friends">{t.members}</AppLink>
      </nav>
    </aside>
  );
};
