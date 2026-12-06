import { useQuery } from "@tanstack/react-query";
import { useBootstrap } from "../api/bootstrap";
import { readMemberActivity } from "../api/social";
import {
  ownActivityPreview,
  profileActivitySchema,
  type ProfileActivityEntry,
} from "./profile-activity";
import { usePreviewState } from "./usePreviewState";

export const useProfileActivity = () => {
  const [saved, update] = usePreviewState(
    "profile-activity",
    profileActivitySchema,
    ownActivityPreview,
  );
  const { enabled, viewer } = useBootstrap();
  const query = useQuery({
    queryKey: ["member-activity", viewer?.id, viewer?.username],
    queryFn: () => readMemberActivity(viewer!.username),
    enabled: enabled && !!viewer,
  });
  const comments = query.data?.entries.filter((item) => item.kind === "comment") ?? [];
  const ids = new Set(comments.map((item) => item.id));
  const entries = comments.length ? [...comments, ...saved.filter((item) => !ids.has(item.id))] : saved;
  const record = (entry: ProfileActivityEntry) =>
    update((previous) => [
      entry,
      ...previous.filter((item) => item.id !== entry.id),
    ]);
  const remove = (id: string) =>
    update((previous) => previous.filter((item) => item.id !== id));
  return { entries, record, remove };
};
