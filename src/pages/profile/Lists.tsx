import { localizedHref } from "../../lib/i18n/paths";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { useLocale } from "../../lib/i18n/locale";
import { useState } from "react";
import { discoverAdditions, shows } from "../../lib/data/catalog";
import {
  listsPreview,
  listsSchema,
  profilePreview,
  profileSchema,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppLink } from "../../lib/ui/AppLink";
import { AppSelect } from "../../lib/ui/AppSelect";
import { PreviewHeading } from "../../lib/ui/PreviewHeading";
import { showPath } from "../../lib/router/routes";

const previewCatalog = [...shows, ...discoverAdditions];


export const Lists = ({
  id,
  creating,
}: {
  id: string | null;
  creating: boolean;
}) => {
  const { enabled, catalog: records, viewer } = useBootstrap();
  const catalog = enabled ? (records ?? []).map((record) => showFromWire(record)) : previewCatalog;
  const showBySlug = (slug: string) => catalog.find((show) => show.slug === slug);
  const { socialTr: t, tr, locale } = useLocale();
  const visibilityOptions = [
    { value: "public", label: t.public },
    { value: "private", label: t.private },
  ];
  const [lists, update] = usePreviewState("lists", listsSchema, listsPreview);
  const [profile] = usePreviewState("profile", profileSchema, profilePreview, { ...profilePreview, name: viewer?.username ?? "", username: viewer?.username ?? "", bio: "" });
  const [visibility, setVisibility] = useState<"public" | "private">();
  const [pick, setPick] = useState("none");
  const selected = lists.find((list) => list.id === id);
  const updateShows = (change: (entries: string[]) => string[]) =>
    update((previous) =>
      previous.map((list) =>
        list.id === id ? { ...list, shows: change(list.shows) } : list,
      ),
    );
  const move = (index: number, offset: number) =>
    updateShows((entries) => {
      const next = [...entries];
      const target = index + offset;
      if (target >= 0 && target < next.length)
        [next[index], next[target]] = [next[target], next[index]];
      return next;
    });

  return (
    <section className="mock-page">
      <PreviewHeading
        title={selected?.name ?? (creating ? t.newList : t.lists)}
      />
      {(id || creating) && (
        <AppLink className="show-back" href="/lists">
          {t.backToLists}
        </AppLink>
      )}
      {creating ? (
        <form
          method="post"
          className="surface mock-panel mock-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const name = String(form.get("name") ?? "").trim();
            if (!name) return;
            const id = crypto.randomUUID();
            const saved = await update((previous) => [
              ...previous,
              {
                id,
                name,
                description: String(form.get("description") ?? "").trim(),
                visibility: visibility ?? profile.lists,
                shows: [],
              },
            ]);
            if (saved !== false) window.location.assign(localizedHref(`/lists?id=${id}`, locale));
          }}
        >
          <label>
            {t.listName}
            <input name="name" required maxLength={80} />
          </label>
          <label>
            {t.description}
            <textarea name="description" maxLength={300} rows={3} />
          </label>
          <AppSelect
            label={t.visibility}
            value={visibility ?? profile.lists}
            options={visibilityOptions}
            onValueChange={(value) =>
              setVisibility(value === "public" ? "public" : "private")
            }
          />
          <button className="app-link app-link--primary" type="submit">
            {t.save}
          </button>
        </form>
      ) : selected ? (
        <div className="surface mock-panel mock-stack">
          <p>{selected.description}</p>
          <AppSelect
            label={t.visibility}
            options={visibilityOptions}
            value={selected.visibility}
            onValueChange={(value) =>
              update((previous) =>
                previous.map((list) =>
                  list.id === selected.id
                    ? {
                        ...list,
                        visibility: value === "public" ? "public" : "private",
                      }
                    : list,
                ),
              )
            }
          />
          <div className="mock-form">
            <AppSelect
              label={t.pickShow}
              value={pick}
              options={[
                { value: "none", label: t.pickShow },
                ...catalog
                  .filter((entry) => !selected.shows.includes(entry.slug))
                  .map((entry) => ({ value: entry.slug, label: entry.title })),
              ]}
              onValueChange={setPick}
            />
            <button
              className="app-link app-link--primary"
              type="button"
              disabled={pick === "none"}
              onClick={() => {
                if (!showBySlug(pick)) return;
                updateShows((entries) =>
                  entries.includes(pick) ? entries : [...entries, pick],
                );
                setPick("none");
              }}
            >
              {t.addShow}
            </button>
          </div>
          <h2>{t.inList}</h2>
          {selected.shows.length ? (
            <ol className="mock-rows">
              {selected.shows.map((slug, index) => {
                const show = showBySlug(slug);
                return (
                  show && (
                    <li key={slug}>
                      <AppLink className="member-link" href={showPath(slug)}>
                        <img
                          className="friend-poster"
                          width="41"
                          height="59"
                          src={show.poster}
                          alt=""
                        />
                        <strong>{show.title}</strong>
                      </AppLink>
                      <div className="mock-actions">
                        <button
                          className="app-link app-link--secondary"
                          type="button"
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                        >
                          {t.moveUp}
                        </button>
                        <button
                          className="app-link app-link--secondary"
                          type="button"
                          disabled={index === selected.shows.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          {t.moveDown}
                        </button>
                        <button
                          className="mock-text-button"
                          type="button"
                          onClick={() =>
                            updateShows((entries) =>
                              entries.filter((entry) => entry !== slug),
                            )
                          }
                        >
                          {t.remove}
                        </button>
                      </div>
                    </li>
                  )
                );
              })}
            </ol>
          ) : (
            <p className="muted">{t.listEmpty}</p>
          )}
        </div>
      ) : id ? (
        <p className="surface muted">{t.listMissing}</p>
      ) : (
        <>
          <AppLink href="/lists?new=1" variant="primary">
            {t.newList}
          </AppLink>
          <div className="mock-columns list-gallery">
            {lists.map((list) => (
              <AppLink
                className="surface mock-panel list-preview"
                key={list.id}
                href={`/lists?id=${list.id}`}
              >
                <div className="list-poster-strip">
                  {list.shows.slice(0, 3).map((slug) => {
                    const show = showBySlug(slug);
                    return (
                      show && (
                        <img
                          key={slug}
                          src={show.poster}
                          alt=""
                          width="56"
                          height="82"
                        />
                      )
                    );
                  })}
                </div>
                <h2>{list.name}</h2>
                <p>{list.description}</p>
                <small>
                  {list.shows.length} {tr.discoverShowCount} ·{" "}
                  {t[list.visibility]}
                </small>
              </AppLink>
            ))}
          </div>
        </>
      )}
    </section>
  );
};
