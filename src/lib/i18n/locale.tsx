import { createContext, useContext } from "react";
import turkish from "./tr.json";
import english from "./en.json";

export type Locale = "tr" | "en";
export const LocaleContext = createContext<{ locale: Locale; href: string }>({
  locale: "en",
  href: "/",
});
const englishDictionary: typeof turkish = english;
export const translations = { tr: turkish, en: englishDictionary };
export const dictionaries = {
  tr: { tr: turkish.common, socialTr: turkish.social },
  en: { tr: englishDictionary.common, socialTr: englishDictionary.social },
};
export const useLocale = () => {
  const { locale, href } = useContext(LocaleContext);
  return { locale, href, ...dictionaries[locale] };
};
