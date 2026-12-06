import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ZodType } from "zod";
import { useBootstrap } from "./bootstrap";
import { ApiError, requestApi } from "./request";

type Stored = { value: unknown; revision: number };
const writes = new Map<string, Promise<void>>();

export const useViewerPreference = <T>(name: string, schema: ZodType<T>, initial: T, enabled: boolean) => {
  const { viewer } = useBootstrap();
  const client = useQueryClient();
  const key = ["viewer-preference", viewer?.id, name];
  const path = `/me/preferences/${encodeURIComponent(name)}`;
  const read = () => requestApi<Stored>(path);
  const decode = (stored?: Stored) => {
    const parsed = schema.safeParse(stored?.value);
    return parsed.success ? parsed.data : initial;
  };
  const query = useQuery({ queryKey: key, queryFn: read, enabled: enabled && !!viewer, staleTime: 30_000 });
  const update = (change: (previous: T) => T) => {
    if (!viewer || !enabled) return;
    const queue = JSON.stringify(key);
    const previous = writes.get(queue) ?? Promise.resolve();
    const next = previous.then(async () => {
      let stored = client.getQueryData<Stored>(key) ?? await read();
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const value = schema.parse(change(decode(stored)));
          const saved = await requestApi<Stored>(path, "PUT", { value, revision: stored.revision });
          client.setQueryData(key, saved);
          return;
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 409 || attempt === 2) throw error;
          stored = await read();
        }
      }
    });
    const settled = next.catch(() => {
      window.dispatchEvent(new Event("showm8-save-failed"));
      void client.invalidateQueries({ queryKey: key });
    });
    writes.set(queue, settled);
    void settled.finally(() => { if (writes.get(queue) === settled) writes.delete(queue); });
    return next.then(() => true, () => false);
  };
  return [decode(query.data), update] as const;
};
