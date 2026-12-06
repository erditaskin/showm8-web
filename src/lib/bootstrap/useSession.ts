import { useSyncExternalStore } from "react";

const eventName = "showm8-preview-session";
const storageKey = "showm8.preview-session";

const subscribe = (callback: () => void) => {
  window.addEventListener(eventName, callback);
  return () => window.removeEventListener(eventName, callback);
};

const readPreview = () => import.meta.env.DEV && window.sessionStorage.getItem(storageKey) === "1";

export const useSession = () => useSyncExternalStore(subscribe, readPreview, () => false);

export const setPreviewSession = (signedIn: boolean) => {
  if (!import.meta.env.DEV) return;
  if (signedIn) window.sessionStorage.setItem(storageKey, "1");
  else window.sessionStorage.removeItem(storageKey);
  window.dispatchEvent(new Event(eventName));
};
