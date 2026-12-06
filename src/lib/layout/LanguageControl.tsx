import { localizedHref } from "../i18n/paths";
import { extraDictionary } from "../i18n/extras";
import { useBootstrap } from "../api/bootstrap";
import { requestApi } from "../api/request";
import { Globe2 } from "lucide-react";
import { useLocale } from "../i18n/locale";

export const LanguageControl = () => {
  const { viewer } = useBootstrap();
  const { locale, href } = useLocale();
  const target = (language: "tr" | "en") => {
    const url = new URL(href, "https://show8.com");
    return localizedHref(url.pathname + url.search, language);
  };
  const update = async (event: React.MouseEvent<HTMLAnchorElement>, language: "tr" | "en") => {
    document.cookie = `showm8_locale=${language}; Path=/; Max-Age=31536000; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    if (!viewer) return;
    event.preventDefault();
    try {
      await requestApi("/me/language", "PATCH", { locale: language });
      window.location.assign(target(language));
    } catch {
      window.dispatchEvent(new Event("showm8-save-failed"));
    }
  };
  return (
    <nav
      className="language-control"
      aria-label={extraDictionary(locale).uiLanguage}
    >
      <Globe2 size={15} aria-hidden="true" />
      <a
        href={target("tr")}
        onClick={(event) => void update(event, "tr")}
        hrefLang="tr"
        lang="tr"
        aria-current={locale === "tr" ? "true" : undefined}
      >
        Türkçe
      </a>
      <a
        href={target("en")}
        onClick={(event) => void update(event, "en")}
        hrefLang="en"
        lang="en"
        aria-current={locale === "en" ? "true" : undefined}
      >
        English
      </a>
    </nav>
  );
};
