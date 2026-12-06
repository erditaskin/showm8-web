import { CreditPortrait } from "../../lib/ui/CreditPortrait";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { Discussion } from "../catalog/components/Discussion";
import { Clapperboard, Film, PencilLine, UserRound, UsersRound } from "lucide-react";
import {
  credits,
  creditKinds,
  filmography,
  films,
} from "../../lib/data/credits-preview";
import { useLocale } from "../../lib/i18n/locale";
import { useExtras } from "../../lib/i18n/extras";
import { AppLink } from "../../lib/ui/AppLink";

const icons = { actor: UsersRound, director: Clapperboard, writer: PencilLine };

export const Credits = ({ slug }: { slug: string }) => {
  const t = useExtras();
  const bootstrap = useBootstrap();
  const entries = (bootstrap.enabled ? (bootstrap.reference?.credits as typeof credits | undefined) : credits)?.[slug];
  if (!entries?.length) return null;
  return (
    <section className="surface mock-panel credit-panel">
      <h2>{t.credits}</h2>
      <div className="credit-groups">
        {creditKinds.map((kind) => {
          const group = entries.filter((item) => item.kind === kind);
          if (!group.length) return null;
          const Icon = icons[kind];
          return (
            <div key={kind}>
              <h3>
                <Icon size={17} aria-hidden="true" />
                {t[kind]}
              </h3>
              <ul className="credit-card-list">
                {group.map((item) => (
                  <li key={JSON.stringify([item.id, item.character])}>
                    <AppLink className="credit-card-link" href={`/people/${item.id}`}>
                      <CreditPortrait name={item.name} url={item.profile?.portrait} />
                      <span className="credit-card-name">
                        <strong>{item.name}</strong>
                        {item.character && <small className="muted">{item.character}</small>}
                      </span>
                    </AppLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const CreditPerson = ({ id, name }: { id: string; name: string }) => {
  const t = useExtras();
  const bootstrap = useBootstrap();
  const cast = bootstrap.reference?.credits as typeof credits | undefined;
  const { locale } = useLocale();
  const profile = Object.values(cast ?? {}).flat().find((item) => item.id === id && item.profile)?.profile;
  const filmList = bootstrap.reference?.films as typeof films | undefined;
  const productions = bootstrap.enabled ? Object.entries(cast ?? {}).flatMap(([slug, credits]) => {
    const roles = credits.filter((person) => person.id === id);
    const show = bootstrap.catalog?.find((item) => item.slug === slug);
    const film = filmList?.find((item) => item.slug === slug);
    const production = show ? showFromWire(show) : film;
    return production && roles.length ? [{ slug, title: production.title, year: production.year, poster: show?.poster, film: !!film, roles }] : [];
  }) : filmography(id);
  return (
    <section className="mock-page">
      <header className="surface mock-panel credit-person">
        {profile?.portrait ? (
          <img className="credit-person-photo" src={profile.portrait} alt="" width="96" height="120" />
        ) : (
          <span className="credit-person-photo"><UserRound size={32} aria-hidden="true" /></span>
        )}
        <div>
          <h1>{name}</h1>
          {profile?.birthDate && (
            <p className="muted">
              {t.birthDate}{" · "}
              <time dateTime={profile.birthDate}>
                {new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(profile.birthDate))}
              </time>
            </p>
          )}
          {profile?.bio?.[locale] ? <p>{profile.bio[locale]}</p> : productions.length > 0 && (
            <p>{t.selectedWork}{" · "}{productions.slice(0, 3).map(({ title, roles }) =>
              `${title} (${[...new Set(roles.map(({ kind }) => t[kind]))].join(", ")})`
            ).join(" · ")}</p>
          )}
          {profile?.portraitSourceUrl && profile.portraitCredit && <p className="muted credit-portrait-attribution">
            <a href={profile.portraitSourceUrl}>{profile.portraitCredit}</a>
            {profile.portraitLicenseUrl && <> · <a href={profile.portraitLicenseUrl}>{t.photoLicense}</a></>}
            {" · WebP"}
          </p>}
          {profile?.sourceUrl && profile.sourceLabel && <a href={profile.sourceUrl} className="show-back">{profile.sourceLabel}</a>}
        </div>
      </header>
      <div className="surface mock-panel">
        <h2>{t.filmography}</h2>
        <ul className="mock-rows credit-filmography">
          {productions.map(({ slug, title, year, poster, film, roles }) => (
            <li key={slug}>
              <AppLink
                className="member-link"
                href={`/${film ? "films" : "shows"}/${slug}`}
              >
                {poster ? (
                  <img src={poster} alt="" width="42" height="62" />
                ) : (
                  <span className="diary-icon">
                    <Film size={19} aria-hidden="true" />
                  </span>
                )}
                <span>
                  <strong>{title}</strong>
                  <small>
                    {year} ·{" "}
                    {roles
                      .map((role) => role.character ?? t[role.kind])
                      .join(" · ")}
                  </small>
                </span>
              </AppLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export const FilmDetails = ({
  film,
}: {
  film: { slug: string; title: string; year: number };
}) => {
  const t = useExtras();
  return (
    <section className="mock-page">
      <div className="home-heading">
        <h1>{film.title}</h1>
        <p>
          {film.year} · {t.film}
        </p>
      </div>
      <div className="standard-detail-grid">
        <Credits slug={film.slug} />
        <Discussion target={{ slug: film.slug }} />
      </div>
    </section>
  );
};
