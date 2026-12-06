import { useQueries } from "@tanstack/react-query";
import { readMemberActivity, useMembers } from "../../../lib/api/social";
import { UsersRound } from "lucide-react";
import { useLocale } from "../../../lib/i18n/locale";
import { profileEn, profileTr } from "../../../lib/i18n/profile-tr";
import {
  activityPostKey,
  memberActivity,
} from "../../../lib/data/profile-activity";
import { AppLink } from "../../../lib/ui/AppLink";
import { ActivityCard } from "../../profile/ProfileActivity";
import { MemberAvatar } from "../../../lib/ui/MemberAvatar";

export const FriendActivity = () => {
  const { tr, locale } = useLocale();
  const t = locale === "tr" ? profileTr : profileEn;
  const { members, relationships, enabled, viewer } = useMembers();
  const friends = members.filter((person) => relationships[person.id] === "friend");
  const queries = useQueries({ queries: enabled ? friends.map((person) => ({
    queryKey: ["member-activity", viewer?.id, person.id],
    queryFn: () => readMemberActivity(person.id),
  })) : [] });
  const items = friends
    .flatMap((person, index) => (enabled ? queries[index].data?.entries ?? [] : memberActivity[person.id] ?? [])
      .map((entry) => ({ person, entry })))
    .sort((left, right) => right.entry.date.localeCompare(left.entry.date));
  const groups = new Map<string, typeof items>();
  for (const item of items) {
    const key = `${item.person.id}:${activityPostKey(item.entry)}`;
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }

  return (
    <section
      aria-labelledby="friend-activity-heading"
      className="home-friend-activity"
    >
      <div className="dashboard-heading">
        <h2 id="friend-activity-heading">
          <UsersRound size={20} aria-hidden="true" />
          {tr.activity}
        </h2>
        <AppLink href="/friends" className="show-back">
          {tr.friends}
        </AppLink>
      </div>
      {!items.length ? (
        <p className="surface muted">{t.empty}</p>
      ) : (
        <ol className="activity-stream">
          {Array.from(groups.values()).map(
            ([{ person, entry }, ...related]) => (
              <li key={entry.id}>
                <ActivityCard
                  entry={entry}
                  related={related.map((item) => item.entry)}
                  author={
                    <AppLink
                      className="activity-author"
                      href={`/members/${person.id}`}
                    >
                      <MemberAvatar person={person} />
                      {person.handle}
                    </AppLink>
                  }
                />
              </li>
            ),
          )}
        </ol>
      )}
    </section>
  );
};
