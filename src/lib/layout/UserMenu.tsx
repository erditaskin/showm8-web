import { ChevronDown, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import { useBootstrap } from "../api/bootstrap";
import { setPreviewSession } from "../bootstrap/useSession";
import { translations, useLocale } from "../i18n/locale";
import { localizedHref } from "../i18n/paths";

export const UserMenu = () => {
  const { locale, tr } = useLocale();
  const copy = translations[locale].admin;
  const { enabled, viewer } = useBootstrap();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const initials = viewer?.username.split(/[_.-]/u).filter(Boolean).map((part) => part[0]).join("").slice(0, 2) || viewer?.username.slice(0, 2) || "S8";
  const logout = async () => {
    setPending(true);
    setError(false);
    try {
      if (enabled) {
        const response = await fetch("/api/v1/session", { method: "DELETE" });
        if (!response.ok) throw new Error("Sign out failed");
      } else setPreviewSession(false);
      window.location.assign(localizedHref("/", locale));
    } catch {
      setError(true);
      setPending(false);
    }
  };
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger className="user-menu-trigger" aria-label={copy.accountMenu}>
      <span className="user-menu-avatar" aria-hidden="true">{initials.toLocaleUpperCase(locale)}</span>
      <ChevronDown size={15} aria-hidden="true" />
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content className="surface user-menu" align="end" sideOffset={8}>
        {viewer && <DropdownMenu.Label className="user-menu-label">@{viewer.username}</DropdownMenu.Label>}
        <DropdownMenu.Item asChild><a href={localizedHref("/profile", locale)}><UserRound size={17} />{tr.profile}</a></DropdownMenu.Item>
        <DropdownMenu.Item asChild><a href={localizedHref("/profile/settings", locale)}><Settings size={17} />{translations[locale].extra.settings}</a></DropdownMenu.Item>
        {viewer?.admin && viewer.state === "active" && <DropdownMenu.Item asChild><a href={localizedHref("/admin", locale)}><ShieldCheck size={17} />{copy.admin}</a></DropdownMenu.Item>}
        <DropdownMenu.Separator className="user-menu-divider" />
        <DropdownMenu.Item disabled={pending} onSelect={(event) => { event.preventDefault(); void logout(); }}>
          <LogOut size={17} />{copy.signOut}
        </DropdownMenu.Item>
        {error && <p role="alert">{copy.failed}</p>}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
};
