import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useBootstrap } from "./bootstrap";
import { requestApi } from "./request";
import { people, relationshipsPreview, relationshipsSchema, type Person } from "../data/social-preview";
import { usePreviewState } from "../data/usePreviewState";
import { profileActivitySchema } from "../data/profile-activity";

type Relationship = (typeof relationshipsPreview)[string];
type MemberWire = Person & { state?: Relationship };

export const useMembers = () => {
  const { enabled, viewer } = useBootstrap();
  const client = useQueryClient();
  const queryKey = ["members", viewer?.id];
  const query = useQuery({
    queryKey,
    queryFn: () => requestApi<MemberWire[]>("/members"),
    enabled,
    staleTime: 30_000,
  });
  const [preview, updatePreview] = usePreviewState("relationships", relationshipsSchema, relationshipsPreview);
  const members: readonly Person[] = enabled ? query.data ?? [] : people;
  const relationships: Record<string, Relationship> = enabled
    ? Object.fromEntries((query.data ?? []).map((item) => [item.id, item.state]))
    : preview;
  const setRelationship = async (id: string, state: Relationship) => {
    if (!enabled) {
      updatePreview((previous) => ({ ...previous, [id]: state }));
      return;
    }
    if (!viewer || state === "incoming") return;
    try {
      await requestApi(`/members/${encodeURIComponent(id)}/relationship`, "PUT", { state: state ?? "none" });
      await client.invalidateQueries({ queryKey });
    } catch {
      window.dispatchEvent(new Event("showm8-save-failed"));
    }
  };
  return { members, relationships, setRelationship, enabled, viewer };
};

export const readMemberActivity = async (id: string) => {
  const data = await requestApi<{ visible: boolean; entries: unknown; lists?: { title: string; slugs: string[] }[] }>(`/members/${encodeURIComponent(id)}/activity`);
  return { visible: data.visible, entries: profileActivitySchema.parse(data.entries), lists: data.lists ?? [] };
};

export const useRealtime = (enabled: boolean) => {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let socket: WebSocket | undefined;
    let timer: number | undefined;
    let stopped = false;
    let retry = 1000;
    const connect = () => {
      socket = new WebSocket(new URL("/api/v1/realtime", window.location.href));
      socket.onopen = () => { retry = 1000; };
      socket.onmessage = ({ data }) => {
        if (data !== "sync") return;
        void client.invalidateQueries({ queryKey: ["members"] });
        void client.invalidateQueries({ queryKey: ["messages"] });
        void client.invalidateQueries({ queryKey: ["notifications"] });
        void client.invalidateQueries({ queryKey: ["member-activity"] });
      };
      socket.onclose = (event) => {
        if (stopped || event.code === 1008) return;
        timer = window.setTimeout(connect, retry);
        retry = Math.min(retry * 2, 15_000);
      };
    };
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      socket?.close();
    };
  }, [client, enabled]);
};
