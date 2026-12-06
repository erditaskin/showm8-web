import { extraDictionary } from "../../lib/i18n/extras";
import { useQuery } from "@tanstack/react-query";
import { readMemberActivity, useMembers } from "../../lib/api/social";
import { MemberWatchStats } from "../diary/Diary";
import { MemberAvatar } from "../../lib/ui/MemberAvatar";
import { profileEn, profileTr } from "../../lib/i18n/profile-tr";
import {
  memberActivity,
  memberActivityVisibility,
  memberLists,
} from "../../lib/data/profile-activity";
import { ProfileActivity } from "../profile/ProfileActivity";
import {
  Ellipsis,
  MessageCircle,
  Search,
  ShieldOff,
  UserRound,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import {
  type Person,
} from "../../lib/data/social-preview";
import { useLocale } from "../../lib/i18n/locale";
import { searchText } from "../../lib/i18n/search-text";
import { AppLink } from "../../lib/ui/AppLink";

const sections = ["friends", "requests", "discover", "blocked"] as const;

export const Friends = ({
  member,
  section,
}: {
  member?: Person;
  section?: string | null;
}) => {
  const { locale, socialTr: t, tr } = useLocale();
  const [query, setQuery] = useState("");
  const { members: people, relationships, setRelationship: set, enabled, viewer } = useMembers();
  const remoteActivity = useQuery({
    queryKey: ["member-activity", viewer?.id, member?.id],
    queryFn: () => readMemberActivity(member!.id),
    enabled: enabled && !!member,
  });

  const actions = (person: Person) => {
    if (enabled && !viewer) return <AppLink href="/login">{tr.signIn}</AppLink>;
    const state = relationships[person.id];
    return (
      <div className="people-actions">
        {state === "friend" && (
          <AppLink
            className="people-message"
            variant="secondary"
            aria-label={t.message}
            href={`/messages?member=${person.id}`}
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>{t.message}</span>
          </AppLink>
        )}
        {state === "incoming" && (
          <button
            type="button"
            className="app-link app-link--primary"
            onClick={() => set(person.id, "friend")}
          >
            {t.accept}
          </button>
        )}
        {state === "outgoing" && (
          <button
            type="button"
            className="app-link app-link--secondary"
            onClick={() => set(person.id, undefined)}
          >
            {t.cancelRequest}
          </button>
        )}
        {!state && (
          <button
            type="button"
            className="people-message app-link app-link--primary"
            aria-label={t.addFriend}
            onClick={() => set(person.id, "outgoing")}
          >
            <UserRoundPlus size={17} aria-hidden="true" />
            <span>{t.addFriend}</span>
          </button>
        )}
        {state === "blocked" ? (
          <button
            type="button"
            className="app-link app-link--secondary"
            onClick={() => set(person.id, undefined)}
          >
            {t.unblock}
          </button>
        ) : (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger
              className="people-more"
              aria-label={`${extraDictionary(locale).actions} · ${person.handle}`}
            >
              <Ellipsis size={20} aria-hidden="true" />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="app-choice-menu people-menu"
                align="end"
                sideOffset={5}
                collisionPadding={10}
              >
                {state === "friend" && (
                  <DropdownMenu.Item
                    className="app-choice-option"
                    onSelect={() => set(person.id, undefined)}
                  >
                    {t.removeFriend}
                  </DropdownMenu.Item>
                )}
                {state === "incoming" && (
                  <DropdownMenu.Item
                    className="app-choice-option"
                    onSelect={() => set(person.id, undefined)}
                  >
                    {t.decline}
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Item
                  className="app-choice-option"
                  onSelect={() => set(person.id, "blocked")}
                >
                  {t.block}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    );
  };

  if (member) {
    const activity = enabled ? remoteActivity.data?.entries ?? [] : memberActivity[member.id] ?? [];
    const copy = locale === "tr" ? profileTr : profileEn;
    const blocked = relationships[member.id] === "blocked";
    const visible = !blocked && (enabled ? remoteActivity.data?.visible : (
      memberActivityVisibility[member.id] === "public" || relationships[member.id] === "friend"
    ));
    return (
      <section className="mock-page member-profile-page">
        <AppLink className="show-back" href="/friends">
          {tr.friends}
        </AppLink>
        <header className="surface mock-profile member-profile-hero">
          <MemberAvatar person={member} />
          <div>
            <h1>{member.handle}</h1>
            {!blocked && member.shareName && (
              <p className="muted">{member.fullName}</p>
            )}
            {!blocked && <p>{member.bio}</p>}
            {actions(member)}
          </div>
        </header>
        {visible && (
          <div className="surface profile-stats member-activity-stats">
            <span>
              <strong>
                {activity.filter((item) => item.kind === "watch").length}
              </strong>
              {t.watchedEpisodes}
            </span>
            <span>
              <strong>
                {activity.filter((item) => item.kind === "rating").length}
              </strong>
              {copy.ratedCount}
            </span>
            <span>
              <strong>
                {activity.filter((item) => item.kind === "reaction").length}
              </strong>
              {copy.reactedCount}
            </span>
            <span>
              <strong>
                {activity.filter((item) => item.kind === "comment").length}
              </strong>
              {copy.commentedCount}
            </span>
          </div>
        )}
        {visible && <MemberWatchStats member={member} entries={enabled ? activity : undefined} />}
        <ProfileActivity
          author={
            <AppLink className="activity-author" href={`/members/${member.id}`}>
              <MemberAvatar person={member} />
              {member.handle}
            </AppLink>
          }
          entries={visible ? activity : []}
          visible={Boolean(visible)}
          lists={
            blocked ? [] : enabled ? remoteActivity.data?.lists ?? [] : (memberLists[member.id] ?? []).map((list) => ({
                  title: locale === "tr" ? list.title : list.titleEn,
                  slugs: list.slugs,
                }))
          }
        />
      </section>
    );
  }

  const tabs = {
    friends: {
      title: tr.friends,
      icon: UsersRound,
      groups: [
        {
          members: people.filter(
            (person) => relationships[person.id] === "friend",
          ),
        },
      ],
    },
    requests: {
      title: extraDictionary(locale).requests,
      icon: UserRoundPlus,
      groups: [
        {
          title: t.incoming,
          members: people.filter(
            (person) => relationships[person.id] === "incoming",
          ),
        },
        {
          title: t.outgoing,
          members: people.filter(
            (person) => relationships[person.id] === "outgoing",
          ),
        },
      ],
    },
    discover: {
      title: t.suggestions,
      icon: UserRound,
      groups: [
        { members: people.filter((person) => !relationships[person.id]) },
      ],
    },
    blocked: {
      title: t.blocked,
      icon: ShieldOff,
      groups: [
        {
          members: people.filter(
            (person) => relationships[person.id] === "blocked",
          ),
        },
      ],
    },
  };
  const active = sections.find((item) => item === section) ?? "friends";
  const searchLabel =
    extraDictionary(locale).usernameSearch;
  const groups = tabs[active].groups;

  return (
    <section className="people-page">
      <div className="home-heading">
        <h1>{tr.friends}</h1>
      </div>
      <section className="surface people-panel" aria-label={tabs[active].title}>
        <nav className="people-tabs" aria-label={tr.friends}>
          {sections.map((item) => {
            const { title, icon: Icon, groups } = tabs[item];
            const count = groups.reduce(
              (total, group) => total + group.members.length,
              0,
            );
            return (
              <AppLink
                key={item}
                href={
                  item === "friends" ? "/friends" : `/friends?section=${item}`
                }
                aria-current={active === item ? "page" : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{title}</span>
                <small>{count}</small>
              </AppLink>
            );
          })}
        </nav>
        <div className="people-panel-body">
          <label className="people-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {groups.map((group, index) => {
            const title = "title" in group ? group.title : undefined;
            const members = group.members.filter((person) =>
              searchText(person.handle).includes(searchText(query)),
            );
            return (
              <div className="people-group" key={title ?? index}>
                {title && <h2>{title}</h2>}
                {members.length ? (
                  <ul className="people-rows">
                    {members.map((person) => (
                      <li key={person.id}>
                        <AppLink
                          className="member-link"
                          href={`/members/${person.id}`}
                        >
                          <MemberAvatar person={person} />
                          <strong>{person.handle}</strong>
                        </AppLink>
                        {actions(person)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="people-empty muted">{t.friendEmpty}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </section>
  );
};
