import { translations, useLocale, type Locale } from "./locale";

export const extraDictionary = (locale: Locale) => translations[locale].extra;
export const useExtras = () => extraDictionary(useLocale().locale);
