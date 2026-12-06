import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const changeEvent = "showm8-admin-location";
const indexKey = "showm8AdminIndex";
type Guard = { confirm: (proceed: () => void) => void };
const guards = new Set<Guard>();
export function guardAdminExit(confirm: Guard["confirm"]) {
  const guard = { confirm };
  guards.add(guard);
  return () => { guards.delete(guard); };
}
const view = (search: string) => {
  const params = new URLSearchParams(search);
  return [params.get("section"), params.get("show")].join(":");
};

export function updateAdminLocation(update: (params: URLSearchParams) => void, replace = false) {
  const url = new URL(window.location.href);
  const previous = url.search;
  update(url.searchParams);
  if (previous === url.search) return;
  const current = Number(window.history.state?.[indexKey] ?? 0);
  window.history[replace ? "replaceState" : "pushState"]({
    ...window.history.state, [indexKey]: current + (replace ? 0 : 1),
  }, "", url);
  window.dispatchEvent(new Event(changeEvent));
}

export const setParam = (params: URLSearchParams, key: string, value?: string) => {
  if (value) params.set(key, value);
  else params.delete(key);
};

const Search = createContext("");
export function AdminLocation({ href, children }: { href: string; children: ReactNode }) {
  const [search, setSearch] = useState(() => new URL(href, "https://show8.com").search);
  useEffect(() => {
    if (!Number.isInteger(window.history.state?.[indexKey])) {
      window.history.replaceState({ ...window.history.state, [indexKey]: 0 }, "");
    }
    let index = Number(window.history.state[indexKey]);
    let current = window.location.search;
    let pending: { delta: number; guard: Guard } | undefined;
    let bypass = false;
    const track = () => {
      index = Number(window.history.state?.[indexKey] ?? 0);
      current = window.location.search;
      setSearch(current);
    };
    const pop = (event: PopStateEvent) => {
      const next = Number(event.state?.[indexKey]);
      if (pending) {
        event.stopImmediatePropagation();
        const { delta, guard } = pending;
        pending = undefined;
        guard.confirm(() => { bypass = true; window.history.go(delta); });
        return;
      }
      const guard = [...guards].at(-1);
      if (!bypass && guard && Number.isInteger(next) && next !== index && view(current) !== view(window.location.search)) {
        event.stopImmediatePropagation();
        pending = { delta: next - index, guard };
        window.history.go(index - next);
        return;
      }
      bypass = false;
      track();
    };
    window.addEventListener(changeEvent, track);
    window.addEventListener("popstate", pop, true);
    return () => {
      window.removeEventListener(changeEvent, track);
      window.removeEventListener("popstate", pop, true);
    };
  }, []);
  return <Search.Provider value={search}>{children}</Search.Provider>;
}
export const useAdminLocation = () => new URLSearchParams(useContext(Search));

const showTables = ["seasons", "episodes", "credits", "people"];
export function openShow(slug: string) {
  updateAdminLocation((params) => {
    if (params.get("show") !== slug && params.get("lastShow") !== slug) {
      for (const key of [...params.keys()]) {
        if (showTables.some((table) => key.startsWith(`${table}.`))) params.delete(key);
      }
      params.delete("tab");
    }
    params.set("show", slug);
    params.delete("lastShow");
  });
}

export function closeShow() {
  updateAdminLocation((params) => {
    setParam(params, "lastShow", params.get("show") ?? undefined);
    params.delete("show");
  });
}
