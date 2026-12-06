import { useMembers, readMemberActivity } from "../../../lib/api/social";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBootstrap } from "../../../lib/api/bootstrap";
import { requestApi } from "../../../lib/api/request";
import { z } from "zod";
import { MentionInput, MentionText } from "../../../lib/ui/Mention";
import { useExtras } from "../../../lib/i18n/extras";
import { memberActivity } from "../../../lib/data/profile-activity";
import { AppLink } from "../../../lib/ui/AppLink";
import { useProfileActivity } from "../../../lib/data/useProfileActivity";
import type { ActivityTarget } from "../../../lib/data/profile-activity";
import { useLocale } from "../../../lib/i18n/locale";
import {
  reportsPreview,
  reportsSchema,
} from "../../../lib/data/social-preview";
import { usePreviewState } from "../../../lib/data/usePreviewState";
import { useEffect, useState, type FormEvent } from "react";
import { Heart, MessageCircle } from "lucide-react";

const replySchema = z.object({
  id: z.string(),
  body: z.string(),
  spoiler: z.boolean().optional(),
  parent: z.string().optional(),
  author: z.string().optional(),
});
const threadsSchema = z.record(z.string(), z.array(replySchema));
const emptyThreads: z.infer<typeof threadsSchema> = {};
type Reply = z.infer<typeof replySchema>;
type Comment = {
  id: string;
  author: string;
  body: string;
  spoiler: boolean;
  likes: number;
  liked?: boolean;
  replies: Reply[];
  friend?: boolean;
  review?: boolean;
  revealed?: boolean;
  own?: boolean;
  locale?: "tr" | "en";
};
type CommentWire = Omit<Comment, "replies"> & { parentId: string | null; locale: "tr" | "en" };
export const Discussion = ({
  target,
  episode = false,
}: {
  target: ActivityTarget;
  episode?: boolean;
}) => {
  const copy = useExtras();
  const { members, relationships } = useMembers();
  const { socialTr, tr, locale, href } = useLocale();
  const { enabled, viewer } = useBootstrap();
  const [failure, setFailure] = useState(false);
  const [pending, setPending] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const params = new URLSearchParams({ slug: target.slug, language: locale });
  if (target.season && target.episode) {
    params.set("season", String(target.season));
    params.set("episode", String(target.episode));
  }
  const queryClient = useQueryClient();
  const remote = useQuery({
    queryKey: ["discussion", params.toString()],
    queryFn: () => requestApi<CommentWire[]>(`/comments?${params}`),
    enabled,
  });
  const mutate = async (path: string, method: string, body?: unknown) => {
    setPending(true);
    setFailure(false);
    try {
      await requestApi(path, method, body);
      await remote.refetch();
      if (viewer) void queryClient.invalidateQueries({ queryKey: ["member-activity", viewer.id, viewer.username] });
      return true;
    } catch {
      setFailure(true);
      return false;
    } finally {
      setPending(false);
    }
  };
  const examples: Comment[] = [
    {
      id: "ece",
      author: "@eceizliyor",
      body: tr.exampleComment,
      spoiler: false,
      likes: 8,
      replies: [],
    },
    {
      id: "mert",
      author: "@mertk",
      body: tr.exampleSpoiler,
      spoiler: true,
      likes: 3,
      replies: [],
    },
  ];
  const [comments, setComments] = useState(() =>
    episode
      ? examples.map((item) => ({
          ...item,
          body: item.spoiler
            ? tr.episodeExampleSpoiler
            : tr.episodeExampleComment,
        }))
      : examples,
  );
  const activity = useProfileActivity();
  const { slug, season, episode: targetEpisode } = target;
  const [threads, setThreads] = usePreviewState(
    `discussion-replies:${slug}:${season ?? ""}:${targetEpisode ?? ""}`,
    threadsSchema,
    emptyThreads,
  );
  useEffect(() => {
    if (enabled) return;
    setComments((current) => [
      ...activity.entries.flatMap((entry): Comment[] => {
        if (
          entry.kind !== "comment" ||
          entry.target.slug !== slug ||
          entry.target.season !== season ||
          entry.target.episode !== targetEpisode
        )
          return [];
        const existing = current.find((item) => item.id === entry.id);
        return [
          {
            own: true,
            likes: 0,
            replies: [],
            ...existing,
            id: entry.id,
            author: tr.you,
            body: entry.body,
            spoiler: entry.spoiler,
            review: entry.review,
          },
        ];
      }),
      ...current.filter((entry) => !entry.own),
    ]);
  }, [activity.entries, slug, season, targetEpisode, tr.you, enabled]);
  const [, report] = usePreviewState("reports", reportsSchema, reportsPreview);
  const [reportId, setReportId] = useState<string>();
  const [reported, setReported] = useState<string[]>([]);
  const [editId, setEditId] = useState<string>();
  const [deleteId, setDeleteId] = useState<string>();
  const [text, setText] = useState("");
  const [spoiler, setSpoiler] = useState(false);
  const [review, setReview] = useState(false);
  const [revealedReplies, setRevealedReplies] = useState<string[]>([]);
  const [replyTo, setReplyTo] = useState<string>();
  const [reply, setReply] = useState("");
  const [replyParent, setReplyParent] = useState<string>();
  const [replySpoiler, setReplySpoiler] = useState(false);
  const matchingFriends = members.filter((person) => relationships[person.id] === "friend");
  const friends = useQueries({ queries: enabled ? matchingFriends.map((person) => ({
    queryKey: ["member-activity", viewer?.id, person.id],
    queryFn: () => readMemberActivity(person.id),
  })) : [] });
  const friendEntries = matchingFriends.flatMap((person, index) =>
    (enabled ? friends[index].data?.entries ?? [] : memberActivity[person.id] ?? [])
      .filter((item) => item.target.slug === target.slug &&
        (!episode || (item.target.season === target.season && item.target.episode === target.episode)))
      .map((item) => ({ person, item })),
  );
  const watchers = matchingFriends.filter((person) =>
    friendEntries.some(
      (entry) => entry.person.id === person.id && entry.item.kind === "watch",
    ),
  );
  const promoted = friendEntries.flatMap(({ person, item }): Comment[] =>
    item.kind === "comment"
      ? [
          {
            id: item.id,
            author: person.handle,
            body: item.body,
            spoiler: item.spoiler,
            likes: 0,
            replies: [],
            friend: true,
            review: item.review,
            ...comments.find((entry) => entry.id === item.id),
          },
        ]
      : [],
  );
  const rows = remote.data ?? [];
  const friendHandles = new Set(matchingFriends.map((person) => person.handle));
  const visibleComments = enabled ? rows.filter((item) => !item.parentId)
    .sort((left, right) => Number(friendHandles.has(right.author)) - Number(friendHandles.has(left.author))).map((item): Comment => {
    const children = rows.filter((row) => row.parentId === item.id);
    const childIds = new Set(children.map((row) => row.id));
    return {
      ...item,
      friend: friendHandles.has(item.author),
      revealed: revealed.includes(item.id),
      replies: [...children, ...rows.filter((row) => row.parentId && childIds.has(row.parentId))].map((row) => ({
        id: row.id, body: row.body, author: row.author, spoiler: row.spoiler,
        parent: row.parentId === item.id ? undefined : row.parentId ?? undefined,
      })),
    };
  }) : [
    ...promoted,
    ...comments.filter((item) => !item.friend),
  ].map((item) => ({ ...item, replies: threads[item.id] ?? item.replies }));
  const toggleReply = (id: string) =>
    setRevealedReplies((previous) =>
      previous.includes(id)
        ? previous.filter((value) => value !== id)
        : [...previous, id],
    );

  const update = (id: string, change: (comment: Comment) => Comment) =>
    setComments((items) =>
      items.some((item) => item.id === id)
        ? items.map((item) => (item.id === id ? change(item) : item))
        : [...items, ...promoted.filter((item) => item.id === id).map(change)],
    );

  const resetComposer = () => {
    setText("");
    setSpoiler(false);
    setReview(false);
    setEditId(undefined);
  };

  const publish = async (event: FormEvent) => {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    if (enabled) {
      const saved = editId
        ? await mutate(`/comments/${editId}`, "PATCH", { body, spoiler, review })
        : await mutate("/comments", "POST", { ...target, body, spoiler, review, locale });
      if (saved) resetComposer();
      return;
    }
    const id = editId ?? crypto.randomUUID();
    if (editId) update(editId, (item) => ({ ...item, revealed: false }));
    activity.record({
      id,
      target,
      kind: "comment",
      body,
      spoiler,
      review,
      date: new Date().toISOString(),
    });
    resetComposer();
  };

  return (
    <section
      className="surface show-discussion"
      aria-labelledby="discussion-title"
    >
      <div className="discussion-heading">
        <h2 id="discussion-title">
          <MessageCircle size={20} aria-hidden="true" />
          {tr.community}
        </h2>
        {!enabled && <small>{tr.previewActivity}</small>}
      </div>
      {watchers.length > 0 && (
        <div className="discussion-friends">
          <strong>{copy.friendsWatched}</strong>
          {watchers.map((person) => (
            <AppLink href={`/members/${person.id}`} key={person.id}>
              {person.handle}
            </AppLink>
          ))}
        </div>
      )}
      {enabled && (failure || remote.isError) && <p role="alert">{copy.requestFailed}</p>}
      {enabled && remote.isPending && <p role="status">{copy.loading}</p>}
      {enabled && remote.isSuccess && visibleComments.length === 0 && <p>{copy.noComments}</p>}
      {enabled && !viewer ? <AppLink href={`/login?next=${encodeURIComponent(href)}`}>{tr.signIn}</AppLink> :
      <form method="post" className="discussion-form" onSubmit={publish}>
        <label htmlFor="comment-body">
          {episode ? tr.episodeDiscussion : tr.discussion}
        </label>
        <MentionInput
          id="comment-body"
          label={episode ? tr.episodeDiscussion : tr.discussion}
          value={text}
          onChange={setText}
          placeholder={tr.writeComment}
          rows={3}
        />
        <div className="discussion-actions">
          <label>
            <input
              type="checkbox"
              checked={spoiler}
              onChange={(event) => setSpoiler(event.target.checked)}
            />{" "}
            {tr.spoiler}
          </label>
          {!episode && (
            <label>
              <input
                type="checkbox"
                checked={review}
                onChange={(event) => setReview(event.target.checked)}
              />
              {copy.review}
            </label>
          )}
          <button
            className="app-link app-link--primary"
            disabled={pending || !text.trim()}
            type="submit"
          >
            {editId ? socialTr.save : tr.publish}
          </button>
          {editId && (
            <button
              type="button"
              className="mock-text-button"
              onClick={resetComposer}
            >
              {tr.cancel}
            </button>
          )}
        </div>
      </form>}
      <ul className="discussion-list">
        {visibleComments.map((comment) => (
          <li key={comment.id}>
            <strong>
              <MentionText body={comment.author} />
            </strong>
            {comment.friend && (
              <small className="friend-comment-label">
                {copy.friendComment}
              </small>
            )}
            {comment.review && (
              <small className="friend-comment-label">{copy.review}</small>
            )}
            {comment.spoiler && (
              <button
                type="button"
                className="spoiler-button"
                aria-expanded={Boolean(comment.revealed)}
                onClick={() => {
                  if (enabled) setRevealed((ids) => comment.revealed ? ids.filter((id) => id !== comment.id) : [...ids, comment.id]);
                  else update(comment.id, (item) => ({ ...item, revealed: !item.revealed }));
                }}
              >
                {comment.revealed ? tr.hide : tr.reveal}
              </button>
            )}
            {(!comment.spoiler || comment.revealed) && (
              <p>
                <MentionText body={comment.body} />
              </p>
            )}
            <div className="comment-actions">
              <button
                type="button"
                aria-pressed={Boolean(comment.liked)}
                disabled={enabled && (!viewer || pending)}
                onClick={() => {
                  if (enabled) void mutate(`/comments/${comment.id}/like`, "PUT", { liked: !comment.liked });
                  else update(comment.id, (item) => ({ ...item, liked: !item.liked }));
                }}
              >
                <Heart size={15} aria-hidden="true" />
                {tr.like} · {comment.likes + Number(!enabled && Boolean(comment.liked))}
              </button>
              <button
                type="button"
                disabled={enabled && !viewer}
                aria-expanded={replyTo === comment.id}
                onClick={() => {
                  setReplyTo(replyTo === comment.id ? undefined : comment.id);
                  setReply("");
                  setReplyParent(undefined);
                  setReplySpoiler(false);
                }}
              >
                {replyTo === comment.id ? tr.cancel : tr.reply}
              </button>
              {comment.own && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(comment.id);
                      setText(comment.body);
                      setSpoiler(comment.spoiler);
                      setReview(Boolean(comment.review));
                      document.getElementById("comment-body")?.focus();
                    }}
                  >
                    {tr.editComment}
                  </button>
                  <button type="button" onClick={() => setDeleteId(comment.id)}>
                    {tr.deleteComment}
                  </button>
                </>
              )}
              {(!enabled || viewer) && !comment.own && (
                <button
                  type="button"
                  disabled={reported.includes(comment.id)}
                  onClick={() => setReportId(comment.id)}
                >
                  {reported.includes(comment.id)
                    ? socialTr.reportSent
                    : socialTr.report}
                </button>
              )}
            </div>
            {deleteId === comment.id && (
              <div
                className="discussion-actions comment-confirm"
                role="group"
                aria-label={tr.confirmDeleteComment}
              >
                <span>{tr.confirmDeleteComment}</span>
                <button
                  type="button"
                  className="app-link app-link--secondary"
                  disabled={pending}
                  onClick={async () => {
                    if (enabled) {
                      if (!await mutate(`/comments/${comment.id}`, "DELETE")) return;
                      setDeleteId(undefined);
                      if (editId === comment.id) resetComposer();
                      return;
                    }
                    activity.remove(comment.id);
                    setThreads((previous) => ({
                      ...previous,
                      [comment.id]: [],
                    }));
                    setComments((items) =>
                      items.filter((item) => item.id !== comment.id),
                    );
                    setDeleteId(undefined);
                    if (editId === comment.id) resetComposer();
                  }}
                >
                  {tr.deleteComment}
                </button>
                <button
                  type="button"
                  className="mock-text-button"
                  onClick={() => setDeleteId(undefined)}
                >
                  {tr.cancel}
                </button>
              </div>
            )}
            {reportId === comment.id && (
              <form
                method="post"
                className="reply-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const reason = String(
                    new FormData(event.currentTarget).get("reason") ?? "",
                  ).trim();
                  if (!reason) return;
                  if (enabled) {
                    if (!await mutate(`/comments/${comment.id}/report`, "POST", { reason })) return;
                    setReported((previous) => [...previous, comment.id]);
                    setReportId(undefined);
                    return;
                  }
                  const id = crypto.randomUUID();
                  report((previous) => [
                    { id, subject: comment.author, reason, resolved: false },
                    ...previous,
                  ]);
                  setReported((previous) => [...previous, comment.id]);
                  setReportId(undefined);
                }}
              >
                <input
                  name="reason"
                  aria-label={socialTr.reportReason}
                  placeholder={socialTr.reportReason}
                  maxLength={300}
                  required
                />
                <button className="app-link app-link--secondary" type="submit">
                  {socialTr.report}
                </button>
                <button
                  className="mock-text-button"
                  type="button"
                  onClick={() => setReportId(undefined)}
                >
                  {tr.cancel}
                </button>
              </form>
            )}
            {(!comment.spoiler || comment.revealed) &&
              comment.replies
                .filter((item) => !item.parent)
                .map((first) => (
                  <div className="comment-reply" key={first.id}>
                    <strong>{first.author ?? tr.you}</strong>
                    {first.spoiler && (
                      <button
                        type="button"
                        className="mock-text-button"
                        aria-expanded={revealedReplies.includes(first.id)}
                        onClick={() => toggleReply(first.id)}
                      >
                        {revealedReplies.includes(first.id)
                          ? tr.hide
                          : tr.reveal}
                      </button>
                    )}
                    {(!first.spoiler || revealedReplies.includes(first.id)) && (
                      <>
                        <p>
                          <MentionText body={first.body} />
                        </p>
                        <button
                          type="button"
                          className="mock-text-button"
                          disabled={enabled && !viewer}
                          onClick={() => {
                            setReplyTo(comment.id);
                            setReplyParent(first.id);
                            setReply("");
                            setReplySpoiler(false);
                          }}
                        >
                          {copy.replyToReply}
                        </button>
                        {comment.replies
                          .filter((item) => item.parent === first.id)
                          .map((second) => (
                            <div className="comment-reply" key={second.id}>
                              <strong>{second.author ?? tr.you}</strong>
                              {second.spoiler ? (
                                <details>
                                  <summary>{tr.reveal}</summary>
                                  <p>
                                    <MentionText body={second.body} />
                                  </p>
                                </details>
                              ) : (
                                <p>
                                  <MentionText body={second.body} />
                                </p>
                              )}
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                ))}
            {replyTo === comment.id && (
              <form
                method="post"
                className="reply-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const body = reply.trim();
                  if (!body) return;
                  if (enabled) {
                    if (!await mutate("/comments", "POST", { ...target, body, spoiler: replySpoiler, review: false, locale, parentId: replyParent ?? comment.id })) return;
                    setReplyTo(undefined);
                    setReply("");
                    return;
                  }
                  const id = crypto.randomUUID();
                  setThreads((previous) => ({
                    ...previous,
                    [comment.id]: [
                      ...(previous[comment.id] ?? []),
                      { id, body, spoiler: replySpoiler, parent: replyParent },
                    ],
                  }));
                  setReplyTo(undefined);
                  setReply("");
                }}
              >
                <MentionInput
                  label={tr.reply}
                  placeholder={replyParent ? copy.replyToReply : tr.reply}
                  value={reply}
                  onChange={setReply}
                />
                <label className="reply-spoiler">
                  <input
                    type="checkbox"
                    checked={replySpoiler}
                    onChange={(event) => setReplySpoiler(event.target.checked)}
                  />
                  {tr.spoiler}
                </label>
                <button
                  className="app-link app-link--secondary"
                  type="submit"
                  disabled={pending || !reply.trim()}
                >
                  {tr.publish}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
