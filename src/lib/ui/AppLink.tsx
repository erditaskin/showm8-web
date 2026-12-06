import { useLocale } from "../i18n/locale";
import { localizedHref } from "../i18n/paths";
import type { ComponentProps } from "react";

type AppLinkProps = ComponentProps<"a"> & { variant?: "primary" | "secondary" | "plain" };

export const AppLink = ({ variant = "plain", className = "", href, ...props }: AppLinkProps) => {
  const { locale } = useLocale();
  return <a {...props} href={href ? localizedHref(href, locale) : href} className={`app-link app-link--${variant} ${className}`} />;
};
