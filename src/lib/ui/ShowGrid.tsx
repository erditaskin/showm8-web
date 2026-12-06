import { useLocale } from "../i18n/locale";
import { genreLabel } from "../i18n/catalog-copy";
import { Star } from "lucide-react";
import type { Show } from "../data/catalog";
import { showPath } from "../router/routes";
import { AppLink } from "./AppLink";

export const ShowGrid = ({ shows }: { shows: Show[] }) => {
  const { locale } = useLocale();
  return (
    <div className="show-grid">
      {shows.map((show) => (
        <AppLink
          href={showPath(show.slug)}
          key={show.slug}
          className="show-card"
        >
          <div
            className="show-poster"
            style={{
              backgroundColor: show.color,
              backgroundImage: `url("${show.poster}")`,
            }}
          />
          <div className="show-info">
            <strong>{show.title}</strong>
            <span className="rating">
              <Star size={13} fill="currentColor" />
              {show.rating}
            </span>
          </div>
          <div className="muted show-meta">
            {show.year} · {genreLabel(show, locale)}
          </div>
        </AppLink>
      ))}
    </div>
  );
};
