import { useQuery } from "@tanstack/react-query";
import { useBootstrap } from "../../lib/api/bootstrap";
import { requestApi } from "../../lib/api/request";
import { useMembers } from "../../lib/api/social";
import { Bell } from "lucide-react";
import { personById } from "../../lib/data/social-preview";
import { profileShow } from "../../lib/data/profile-activity";
import { MemberAvatar } from "../../lib/ui/MemberAvatar";
import { relativePreviewTime } from "../../lib/i18n/catalog-copy";
import { useLocale } from "../../lib/i18n/locale";
import { notifications as notificationPreview, readSchema } from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppLink } from "../../lib/ui/AppLink";
import { PreviewHeading } from "../../lib/ui/PreviewHeading";

const noticeMedia: Record<string, { person?: string; show?: string }> = {
  mention: { person: "mert", show: "the-bear" },
  friend: { person: "deniz" },
  episode: { show: "severance" },
  comment: { person: "ece", show: "severance" },
  correction: { show: "dark" },
  rating: { person: "mert", show: "the-bear" },
  message: { person: "ece" },
  list: { person: "mert" },
};

export const Notifications = ({ unreadOnly }: { unreadOnly: boolean }) => {
  const { socialTr: t, locale, tr } = useLocale();
  const { enabled, viewer, catalog } = useBootstrap();
  const { members } = useMembers();
  const remote = useQuery({
    queryKey: ["notifications", viewer?.id],
    queryFn: () => requestApi<{ id: string; title: string; titleEn: string; at: string; href: string; actor?: string; show?: string }[]>("/me/notifications"),
    enabled: enabled && !!viewer,
  });
  const notifications = enabled ? remote.data ?? [] : notificationPreview;
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
  const [read, update] = usePreviewState("notifications-read", readSchema, []);
  const mark = (id: string) =>
    update((previous) =>
      previous.includes(id) ? previous : [...previous, id],
    );
  const unread = notifications.filter((item) => !read.includes(item.id));
  const visible = unreadOnly ? unread : notifications;
  return (
    <section className="mock-page">
      <PreviewHeading title={t.notifications} />
      <div className="mock-actions">
        <button
          className="app-link app-link--primary"
          type="button"
          onClick={() => update(() => notifications.map((item) => item.id))}
        >
          {t.allRead}
        </button>
        <AppLink variant="secondary" href="/profile/settings">
          {t.notificationSettings}
        </AppLink>
      </div>
      <section className="surface people-panel">
        <nav className="people-tabs compact-tabs" aria-label={t.notifications}>
          <AppLink
            href="/notifications"
            aria-current={!unreadOnly ? "page" : undefined}
          >
            {tr.watchlistStatus.all} <small>{notifications.length}</small>
          </AppLink>
          <AppLink
            href="/notifications?filter=unread"
            aria-current={unreadOnly ? "page" : undefined}
          >
            {t.unread} <small>{unread.length}</small>
          </AppLink>
        </nav>
        <div className="people-panel-body">
          {!visible.length && (
            <p className="people-empty muted">{t.noNotifications}</p>
          )}
          <ul className="mock-rows notification-list">
            {visible.map((item) => {
              const media = noticeMedia[item.id];
              const person = "at" in item ? members.find((member) => member.id === item.actor) : media?.person ? personById(media.person) : undefined;
              const show = "at" in item ? catalog?.find((record) => record.slug === item.show) : media?.show ? profileShow(media.show) : undefined;
              return (
                <li
                  key={item.id}
                  data-unread={!read.includes(item.id) || undefined}
                >
                  <AppLink
                    href={item.href}
                    onClick={() => mark(item.id)}
                    className="notice-link"
                  >
                    <span className="notice-avatar">
                      {person ? (
                        <MemberAvatar person={person} />
                      ) : (
                        <Bell size={18} aria-hidden="true" />
                      )}
                    </span>
                    <strong>
                      {locale === "en" ? item.titleEn : item.title}
                    </strong>
                    {show && (
                      <img
                        src={show.poster}
                        alt=""
                        width="32"
                        height="46"
                        className="notice-poster"
                      />
                    )}
                  </AppLink>
                  <div className="mock-actions">
                    <small className="muted">
                      {"at" in item ? format.format(new Date(item.at)) : relativePreviewTime(item.time, locale)}
                    </small>
                    {!read.includes(item.id) && (
                      <button
                        className="mock-text-button"
                        aria-label={`${t.markRead} · ${locale === "en" ? item.titleEn : item.title}`}
                        onClick={() => mark(item.id)}
                      >
                        {t.unread}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </section>
  );
};
