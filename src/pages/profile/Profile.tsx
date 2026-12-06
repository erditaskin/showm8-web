import { localizedHref } from "../../lib/i18n/paths";
import { useMembers } from "../../lib/api/social";
import { useBootstrap } from "../../lib/api/bootstrap";
import { MemberWatchStats } from "../diary/Diary";
import { useExtras } from "../../lib/i18n/extras";
import { ProfileActivity } from "./ProfileActivity";
import { useProfileActivity } from "../../lib/data/useProfileActivity";
import { listsPreview, listsSchema } from "../../lib/data/social-preview";
import {
  Bell,
  Bookmark,
  Eye,
  FolderOpen,
  MessageCircle,
  PencilLine,
} from "lucide-react";
import { useLocale } from "../../lib/i18n/locale";
import { useState } from "react";
import {
  profilePreview,
  profileSchema,
  notificationPrefs,
  notificationPrefsSchema,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppLink } from "../../lib/ui/AppLink";
import { AppSelect } from "../../lib/ui/AppSelect";
import { ShowGrid } from "../../lib/ui/ShowGrid";
import { useWatchlist } from "../../lib/data/useWatchlist";
import { setPreviewSession } from "../../lib/bootstrap/useSession";

const notificationKeys = [
  "notifyActivity",
  "notifyAiring",
  "notifyMessages",
] as const;

export const Profile = ({
  settings,
  publicView,
  signedIn,
}: {
  settings?: boolean;
  publicView?: boolean;
  signedIn: boolean;
}) => {
  const copy = useExtras();
  const { enabled, viewer } = useBootstrap();
  const [signoutError, setSignoutError] = useState(false);
  const { socialTr: t, tr, locale } = useLocale();
  const visibility = [
    { value: "public", label: t.public },
    { value: "private", label: t.private },
  ];
  const activity = useProfileActivity();
  const [lists] = usePreviewState("lists", listsSchema, listsPreview);
  const profileLists = lists.map((list) => ({
    title: list.name,
    slugs: list.shows,
    href: `/lists?id=${list.id}`,
  }));
  const { entries: watchlist } = useWatchlist();
  const [profile, update] = usePreviewState(
    "profile",
    profileSchema,
    profilePreview,
    { ...profilePreview, username: viewer?.username ?? "", name: viewer?.username ?? "", bio: "" },
  );
  const { relationships } = useMembers();
  const [prefs, updatePrefs] = usePreviewState(
    "notification-prefs",
    notificationPrefsSchema,
    notificationPrefs,
  );
  const [saved, setSaved] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const avatar = (
    <span
      className="friend-avatar friend-avatar--lavender profile-avatar"
      aria-hidden="true"
    >
      {profile.photo ? (
        <img src={profile.photo} alt="" />
      ) : (
        profile.username.slice(0, 2).toUpperCase()
      )}
    </span>
  );

  if (publicView)
    return (
      <section className="mock-page">
        <AppLink href="/profile" className="show-back">
          {tr.profile}
        </AppLink>
        {profile.profile === "private" ? (
          <div className="surface mock-profile">
            <h1>{t.privateProfile}</h1>
          </div>
        ) : (
          <header className="surface mock-profile">
            {avatar}
            <div>
              <h1>@{viewer?.username ?? profile.username}</h1>
              {profile.shareName && <p className="muted">{profile.name}</p>}
              <p>{profile.bio}</p>
            </div>
          </header>
        )}
        {profile.profile === "public" && (
          <ProfileActivity
            entries={profile.activity === "public" ? activity.entries : []}
            visible={profile.activity === "public"}
            lists={
              profile.lists === "public"
                ? profileLists
                    .filter((_, index) => lists[index].visibility === "public")
                    .map(({ title, slugs }) => ({ title, slugs }))
                : []
            }
          />
        )}
      </section>
    );

  if (settings)
    return (
      <section className="mock-page">
        <div className="home-heading">
          <h1>{t.editProfile}</h1>
          {!enabled && <p>{t.preview}</p>}
        </div>
        <div className="standard-detail-grid settings-grid">
          <div className="mock-stack">
            <form
              id="settings-profile"
              method="post"
              className="surface mock-panel mock-form"
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                const next = profileSchema.safeParse({
                  ...profile,
                  username: viewer?.username ?? String(form.get("username") ?? ""),
                  shareName: form.has("shareName"),
                  name: String(form.get("name") ?? "").trim(),
                  bio: String(form.get("bio") ?? "").trim(),
                });
                if (next.success) {
                  if (await update(() => next.data) !== false) setSaved(true);
                }
              }}
            >
              <div className="profile-photo-control">
                {avatar}
                <div>
                  <label>
                    {t.profilePhoto}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        if (!file) return;
                        setPhotoError(false);
                        if (
                          file.size > 1_048_576 ||
                          !["image/jpeg", "image/png", "image/webp"].includes(
                            file.type,
                          )
                        ) {
                          setPhotoError(true);
                          event.currentTarget.value = "";
                          return;
                        }
                        const reader = new FileReader();
                        reader.onerror = () => setPhotoError(true);
                        reader.onload = () => {
                          const result = profileSchema.safeParse({
                            ...profile,
                            photo: reader.result,
                          });
                          if (result.success)
                            update((previous) => ({
                              ...previous,
                              photo: result.data.photo,
                            }));
                          else setPhotoError(true);
                        };
                        reader.readAsDataURL(file);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <small className="muted">{t.photoHint}</small>
                  {profile.photo && (
                    <button
                      type="button"
                      className="mock-text-button"
                      onClick={() =>
                        update((previous) => ({
                          ...previous,
                          photo: undefined,
                        }))
                      }
                    >
                      {t.removePhoto}
                    </button>
                  )}
                  {photoError && <p role="alert">{t.photoError}</p>}
                </div>
              </div>
              <label>
                {t.username}
                <input
                  name="username"
                  defaultValue={viewer?.username ?? profile.username}
                  readOnly={enabled}
                  key={profile.username}
                  pattern="[A-Za-z0-9_.]{3,32}"
                  required
                  maxLength={32}
                  aria-describedby="username-hint"
                />
              </label>
              <small id="username-hint" className="muted">
                {t.usernameHint}
              </small>
              <label>
                {t.name}
                <input
                  name="name"
                  defaultValue={profile.name}
                  key={profile.name}
                  required
                  maxLength={60}
                />
              </label>
              <label className="mock-check">
                <input
                  name="shareName"
                  type="checkbox"
                  defaultChecked={profile.shareName}
                  key={String(profile.shareName)}
                />
                {t.shareFullName}
              </label>
              <label>
                {t.bio}
                <textarea
                  name="bio"
                  defaultValue={profile.bio}
                  key={profile.bio}
                  maxLength={240}
                  rows={3}
                />
              </label>
              <button className="app-link app-link--primary" type="submit">
                {t.save}
              </button>
              {saved && <p role="status">{t.saved}</p>}
            </form>
            <div className="mock-stack">
              <section className="surface mock-panel mock-form">
                <h2 id="settings-privacy">{t.privacy}</h2>
                <AppSelect
                  label={t.profileVisibility}
                  options={visibility}
                  value={profile.profile}
                  onValueChange={(value) =>
                    update((previous) => ({
                      ...previous,
                      profile: value === "private" ? "private" : "public",
                    }))
                  }
                />
                <AppSelect
                  label={t.activityVisibility}
                  options={[
                    visibility[0],
                    { value: "friendsVisibility", label: t.friendsVisibility },
                    visibility[1],
                  ]}
                  value={profile.activity}
                  onValueChange={(value) =>
                    update((previous) => ({
                      ...previous,
                      activity:
                        value === "private" || value === "friendsVisibility"
                          ? value
                          : "public",
                    }))
                  }
                />
                <AppSelect
                  label={t.listVisibility}
                  options={visibility}
                  value={profile.lists}
                  onValueChange={(value) =>
                    update((previous) => ({
                      ...previous,
                      lists: value === "private" ? "private" : "public",
                    }))
                  }
                />
              </section>
              <section className="surface mock-panel mock-form">
                <h2 id="settings-notifications">{t.notificationSettings}</h2>
                {notificationKeys.map((key) => (
                  <label className="mock-check" key={key}>
                    <input
                      type="checkbox"
                      checked={prefs[key]}
                      onChange={(event) => {
                        const checked = event.currentTarget.checked;
                        void updatePrefs((previous) => ({ ...previous, [key]: checked }));
                      }}
                    />
                    {t[key]}
                  </label>
                ))}
              </section>
            </div>
          </div>
          <aside className="surface settings-rail">
            <h2>{copy.settings}</h2>
            <nav>
              <AppLink href="#settings-profile">{copy.profileBasics}</AppLink>
              <AppLink href="#settings-privacy">{t.privacy}</AppLink>
              <AppLink href="#settings-notifications">
                {t.notificationSettings}
              </AppLink>
            </nav>
          </aside>
        </div>
      </section>
    );

  const friendCount = Object.values(relationships).filter(
    (item) => item === "friend",
  ).length;
  return (
    <section className="mock-page">
      <header className="surface mock-profile">
        {avatar}
        <div>
          <h1>@{viewer?.username ?? profile.username}</h1>
          <p className="muted">{t[profile.profile]}</p>
          {profile.shareName && <p>{profile.name}</p>}
          <p>{profile.bio}</p>
        </div>
        <AppLink href="/profile/settings" variant="secondary">
          {t.editProfile}
        </AppLink>
      </header>
      <div className="surface profile-stats">
        <AppLink href="/friends">
          <strong>{friendCount}</strong>
          {tr.friends}
        </AppLink>
        <AppLink href="/watchlist">
          <strong>
            {
              new Set(
                activity.entries
                  .filter((item) => item.kind === "watch")
                  .map((item) => item.target.slug),
              ).size
            }
          </strong>
          {t.watchedShows}
        </AppLink>
        <span>
          <strong>
            {activity.entries.filter((item) => item.kind === "watch").length}
          </strong>
          {t.watchedEpisodes}
        </span>
      </div>
      <nav className="surface profile-shortcuts" aria-label={tr.profile}>
        {[
          { href: "/watchlist", title: tr.watchlist, icon: Bookmark },
          { href: "/profile/preview", title: t.publicProfile, icon: Eye },
          { href: "/lists", title: t.lists, icon: FolderOpen },
          { href: "/messages", title: t.messages, icon: MessageCircle },
          { href: "/notifications", title: t.notifications, icon: Bell },
          {
            href: "/catalog-corrections",
            title: t.corrections,
            icon: PencilLine,
          },
        ].map(({ href, title, icon: Icon }) => (
          <AppLink href={href} key={href}>
            <Icon size={18} aria-hidden="true" />
            {title}
          </AppLink>
        ))}
        {signedIn && (
          <button
            type="button"
            className="app-link app-link--secondary"
            onClick={() => {
              if (!enabled) { setPreviewSession(false); window.location.assign(localizedHref("/", locale)); return; }
              void (async () => {
                try {
                  const response = await fetch("/api/v1/session", { method: "DELETE" });
                  if (response.ok) window.location.assign(localizedHref("/", locale));
                  else setSignoutError(true);
                } catch { setSignoutError(true); }
              })();
            }}
          >
            {enabled ? copy.signOut : t.logOut}
          </button>
        )}
      </nav>
      {signoutError && <p role="alert">{t.apiAccountFeedback.unavailable}</p>}
      <MemberWatchStats />
      <ProfileActivity entries={activity.entries} lists={profileLists} />
      <section className="home-section profile-completed">
        <h2>{t.completedShows}</h2>
        <ShowGrid
          shows={watchlist
            .filter((entry) => entry.status === "completed")
            .map((entry) => entry.show)}
        />
      </section>
    </section>
  );
};
