import { LanguageControl } from "./LanguageControl";
import { useLocale } from "../i18n/locale";
import { Brand } from "./Brand";
import { shows } from "../data/catalog";
import { episodePath, showPath } from "../router/routes";
import { AppLink } from "../ui/AppLink";

export const AppFooter = () => {
  const { tr } = useLocale();
  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <Brand />
          <p>{tr.footerDescription}</p>
        </div>
        <nav className="footer-nav" aria-label={tr.footerNavigation}>
          <section>
            <h2>{tr.discover}</h2>
            <ul>
              <li>
                <AppLink href="/">{tr.home}</AppLink>
              </li>
              <li>
                <AppLink href="/discover">{tr.explore}</AppLink>
              </li>
            </ul>
          </section>
          <section>
            <h2>{tr.popular}</h2>
            <ul>
              {shows.map((show) => (
                <li key={show.slug}>
                  <AppLink href={showPath(show.slug)}>{show.title}</AppLink>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>{tr.footerEpisodes}</h2>
            <ul>
              {shows.slice(0, 3).map((show) => (
                <li key={show.slug}>
                  <AppLink
                    href={episodePath(show.slug, show.season, show.number)}
                  >
                    {show.title} · {show.episode}
                  </AppLink>
                </li>
              ))}
            </ul>
          </section>
        </nav>
      </div>
      <div className="footer-bottom">
        <span>© Showm8</span>
        <a className="muted" href="https://db-ip.com">IP Geolocation by DB-IP</a>
        <LanguageControl />
      </div>
    </footer>
  );
};
