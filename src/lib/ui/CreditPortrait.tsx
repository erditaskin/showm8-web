import { useState } from "react";

export function CreditPortrait({ name, url }: { name: string; url?: string }) {
  const [failed, setFailed] = useState<string>();
  const initials = name.trim().split(/\s+/u).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("tr");
  return <span className="credit-portrait" aria-hidden="true">
    {url && failed !== url ? <img src={url} alt="" width="42" height="52" loading="lazy" decoding="async"
      onError={() => setFailed(url)} /> : initials}
  </span>;
}
