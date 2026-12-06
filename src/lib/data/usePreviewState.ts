import { useBootstrap } from "../api/bootstrap";
import { useViewerPreference } from "../api/useViewerPreference";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { ZodType } from "zod";

const persisted = /^(?:watch-status|lists|notification-prefs|notifications-read|correction-draft|profile-activity|profile|feed-likes|progress:[a-z0-9-]+|feedback:[a-z0-9-]+:[0-9]+:[0-9]+)$/u;
const eventName = "showm8-preview-updated";
const subscribe = (listener: () => void) => {
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener("storage", listener);
  };
};

export const usePreviewState = <T>(
  name: string,
  schema: ZodType<T>,
  initial: T,
  accountDefault: T = Array.isArray(initial) ? [] as T : initial,
) => {
  const { enabled } = useBootstrap();
  const remote = enabled && persisted.test(name);
  const preference = useViewerPreference(name, schema, accountDefault, remote);
  const key = `showm8.mock.${name}`;
  const read = useCallback(() => {
    if (remote) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key, remote]);
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const decode = useCallback(
    (value: string | null) => {
      if (!value) return initial;
      try {
        const result = schema.safeParse(JSON.parse(value));
        return result.success ? result.data : initial;
      } catch {
        return initial;
      }
    },
    [initial, schema],
  );
  const state = useMemo(() => decode(raw), [decode, raw]);
  const update = (change: (previous: T) => T) => {
    try {
      localStorage.setItem(key, JSON.stringify(change(decode(read()))));
      window.dispatchEvent(new Event(eventName));
      return true;
    } catch {
      return false;
    }
  };
  return remote ? preference : [state, update] as const;
};
