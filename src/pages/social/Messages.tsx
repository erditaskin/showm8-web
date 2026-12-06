import { useQuery } from "@tanstack/react-query";
import { useMembers } from "../../lib/api/social";
import { requestApi } from "../../lib/api/request";
import { CheckCheck } from "lucide-react";
import { MentionInput, MentionText } from "../../lib/ui/Mention";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import { useEffect, useRef, useState } from "react";
import {
  chatsPreview,
  chatsSchema,
  personById,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppLink } from "../../lib/ui/AppLink";
import { PreviewHeading } from "../../lib/ui/PreviewHeading";
import { MemberAvatar } from "../../lib/ui/MemberAvatar";

export const Messages = ({ member }: { member: string | null }) => {
  const copy = useExtras();
  const { socialTr: t, locale } = useLocale();
  const { members, relationships, enabled, viewer } = useMembers();
  const [chats, update] = usePreviewState("chats", chatsSchema, chatsPreview);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(false);
  const clientMessage = useRef<{ body: string; id: string } | null>(null);
  const person = enabled ? members.find((item) => item.id === member) ?? members.find((item) => item.alias === member) : personById(member);
  const allowed = person && relationships[person.id] === "friend" ? person : undefined;
  const path = `/messages/${encodeURIComponent(allowed?.id ?? "")}`;
  type ChatMessage = { id: string; body: string; from: "me" | "member"; at?: string; readAt?: string | null };
  const thread = useQuery({
    queryKey: ["messages", viewer?.id, allowed?.id],
    queryFn: () => requestApi<ChatMessage[]>(path),
    enabled: enabled && !!allowed && !!viewer,
  });
  const unread = thread.data?.findLast((item) => item.from === "member" && !item.readAt);
  useEffect(() => {
    if (!unread?.id) return;
    void requestApi(`${path}/read`, "PUT", { through: unread.id }).catch(() => setFailure(true));
  }, [unread?.id, path]);  const scroll = useRef<HTMLDivElement>(null);
  const entries: ChatMessage[] = enabled ? thread.data ?? [] : allowed
    ? (chats[allowed.id] ?? []).map((item) => ({
        ...item,
        at:
          item.at ??
          chatsPreview[allowed.id]?.find((seed) => seed.id === item.id)?.at,
      }))
    : [];
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [allowed?.id, entries.length]);
  const format = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    dateStyle: "long",
    timeZone: "Europe/Istanbul",
  });
  const hour = new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Istanbul",
  });
  const day = (iso?: string) => (iso ? format.format(new Date(iso)) : "");
  const friends = members.filter((item) => relationships[item.id] === "friend");
  return (
    <section className="mock-page">
      <PreviewHeading title={t.messages} />
      <div className={`mock-columns inbox ${member ? "inbox--selected" : ""}`}>
        <aside className="surface mock-panel inbox-list">
          <h2>{t.chooseChat}</h2>
          {friends.length ? (
            <ul className="mock-rows">
              {friends.map((item) => (
                <li key={item.id}>
                  <AppLink
                    className="member-link"
                    href={`/messages?member=${item.id}`}
                    aria-current={item.id === allowed?.id ? "page" : undefined}
                  >
                    <MemberAvatar person={item} />
                    <span>
                      <strong>{item.name}</strong>
                      <small>{(enabled ? (allowed?.id === item.id ? entries.at(-1)?.body : undefined) : chats[item.id]?.at(-1)?.body) ?? t.noChat}</small>
                    </span>
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t.chatFriendsOnly}</p>
          )}
        </aside>
        <section className="surface mock-panel inbox-thread">
          {member && (
            <AppLink className="show-back inbox-back" href="/messages">
              {t.backToMessages}
            </AppLink>
          )}
          {allowed ? (
            <>
              <AppLink className="member-link" href={`/members/${allowed.id}`}>
                <MemberAvatar person={allowed} />
                <h2>{allowed.name}</h2>
              </AppLink>
              <div
                className="chat-log"
                role="log"
                aria-label={allowed.name}
                ref={scroll}
              >
                {entries.length ? (
                  entries.map((item, index) => {
                    const date = day(item.at);
                    return (
                      <div className="chat-entry" key={item.id}>
                        {date && date !== day(entries[index - 1]?.at) && (
                          <div className="chat-day">{date}</div>
                        )}
                        <div
                          className={`chat-message chat-message--${item.from}`}
                        >
                          <p>
                            <MentionText body={item.body} />
                          </p>
                          <footer>
                            {item.at && (
                              <time dateTime={item.at}>
                                {hour.format(new Date(item.at))}
                              </time>
                            )}
                            {item.from === "me" && (
                              <CheckCheck
                                size={15}
                                aria-label={
                                  (enabled ? item.readAt : entries.slice(index + 1).some((later) => later.from === "member"))
                                    ? copy.read
                                    : copy.delivered
                                }
                              />
                            )}
                          </footer>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="muted">{t.noChat}</p>
                )}
              </div>
              {(failure || thread.isError) && <p role="alert">{copy.requestFailed}</p>}
              <form
                method="post"
                className="chat-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const body = draft.trim();
                  if (!body) return;
                  const id = clientMessage.current?.body === body ? clientMessage.current.id : crypto.randomUUID();
                  if (enabled) {
                    clientMessage.current = { id, body };
                    setPending(true);
                    setFailure(false);
                    try {
                      await requestApi(path, "POST", { id, body });
                      clientMessage.current = null;
                      setDraft("");
                      await thread.refetch();
                    } catch {
                      setFailure(true);
                    } finally {
                      setPending(false);
                    }
                    return;
                  }
                  update((previous) => ({
                    ...previous,
                    [allowed.id]: [
                      ...(previous[allowed.id] ?? []),
                      { id, from: "me", body, at: new Date().toISOString() },
                    ],
                  }));
                  setDraft("");
                }}
              >
                <MentionInput
                  label={t.messagePlaceholder}
                  placeholder={t.messagePlaceholder}
                  value={draft}
                  onChange={setDraft}
                />
                <button
                  type="submit"
                  className="app-link app-link--primary"
                  disabled={pending || !draft.trim()}
                >
                  {t.send}
                </button>
              </form>
            </>
          ) : (
            <p className="muted">{member ? t.chatFriendsOnly : t.chooseChat}</p>
          )}
        </section>
      </div>
    </section>
  );
};
