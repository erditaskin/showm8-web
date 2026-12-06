import { CreditPortrait } from "../../lib/ui/CreditPortrait";
import { AdminLocation, closeShow, openShow, setParam, updateAdminLocation, useAdminLocation } from "./AdminLocation";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clapperboard, Plus, ShieldCheck } from "lucide-react";
import { AlertDialog, Tabs } from "radix-ui";
import { useBootstrap, type CatalogWire } from "../../lib/api/bootstrap";
import { creditKinds, type credits } from "../../lib/data/credits-preview";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import { AppLink } from "../../lib/ui/AppLink";
import { AdminModeration } from "./AdminModeration";
import { ActionMenu, AppDrawer, AppSidebar, AppForm, AppTable, AppWorkspaceShell, type Column, useAdminCopy as useCopy } from "./AdminWorkspace";
import { MediaUpload } from "./MediaUpload";
type ShowRow = Pick<CatalogWire, "slug" | "title" | "year" | "genre" | "poster">;
type ShowDetail = ShowRow & Pick<CatalogWire, "metadata">;
type Season = { number: number; count: number };
type Episode = { season: number; number: number; title: string };
type CreditRow = { credit: Credit };
type Credit = (typeof credits)[string][number];
const request = async <T,>(path: string, method = "GET", body?: unknown): Promise<T> => {
  const response = await fetch(`/api/v1/${path}`, {
    method,
    ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (response.status === 404 && method === "GET" && path.startsWith("reference/")) return {} as T;
  if (!response.ok) throw new Error(String(response.status));
  return response.status === 204 ? undefined as T : response.json();
};

const slugify = (value: string) => value.toLowerCase().replace(/ı/g, "i").normalize("NFKD")
  .replace(/\p{Mark}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);

const field = (data: FormData, key: string) => String(data.get(key) ?? "");

const NewShowForm = ({ created }: { created: (slug: string) => Promise<void> }) => {
  const t = useCopy();
  const { locale } = useLocale();
  const [name, setName] = useState("");
  const [customSlug, setCustomSlug] = useState<string>();
  return <>
    <AppForm save={async (data) => {
      const response = await fetch("/api/v1/admin/shows", { method: "POST", body: data });
      if (!response.ok) throw new Error(String(response.status));
      const { slug } = await response.json() as { slug: string };
      await created(slug);
    }}>
      <label>{t.title}<input name="title" value={name} onChange={(e) => setName(e.target.value)} maxLength={240} required /></label>
      <label>{t.slug}<input name="slug" value={customSlug ?? slugify(name)} onChange={(e) => setCustomSlug(e.target.value)}
        pattern={"[a-z0-9\\-]+"} maxLength={100} required /></label>
      <div className="admin-fields">
        <label>{t.year}<input name="year" type="number" min={1800} max={2200} required /></label>
        <label>{t.genre}<input name="genre" maxLength={240} required /></label>
      </div>
      <label>{t.originalLanguage}<input name="language" defaultValue={locale} pattern="[a-z]{2}" maxLength={2} required /></label>
      <label>{t.synopsis}<textarea name="synopsis" rows={3} maxLength={5000} /></label>
      <label>{t.synopsisEn}<textarea name="synopsisEn" rows={3} maxLength={5000} /></label>
      <label>{t.poster}<input name="poster" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
      <p className="muted">{t.imageHelp}</p>
    </AppForm>
  </>;
};

const ShowForm = ({ show, refresh }: { show: ShowDetail; refresh: () => Promise<unknown> }) => {
  const t = useCopy();
  return <><AppForm save={async (data) => {
    await request(`admin/shows/${show.slug}`, "PATCH", {
      title: field(data, "title"), genre: field(data, "genre"), year: Number(field(data, "year")),
      synopsis: field(data, "synopsis"), synopsisEn: field(data, "synopsisEn"),
    });
    refresh();
  }}>
    <label>{t.title}<input name="title" defaultValue={show.title} maxLength={240} required /></label>
    <div className="admin-fields">
      <label>{t.year}<input name="year" type="number" min={1800} max={2200} defaultValue={show.year} required /></label>
      <label>{t.genre}<input name="genre" defaultValue={show.genre} maxLength={240} required /></label>
    </div>
    <label>{t.synopsis}<textarea name="synopsis" rows={4} defaultValue={show.metadata.synopsis} /></label>
    <label>{t.synopsisEn}<textarea name="synopsisEn" rows={4} defaultValue={show.metadata.synopsisEn} /></label>
  </AppForm></>;
};

const Add = ({ label, action }: { label: string; action: () => void }) =>
  <button type="button" className="app-link app-link--primary" onClick={action}><Plus size={17} />{label}</button>;

const Episodes = ({ show, enabled }: { show: ShowDetail; enabled: boolean }) => {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: ["admin", "tables"] });
  const t = useCopy();
  const [editing, setEditing] = useState<{ kind: "season" } | { kind: "episode"; value?: Episode } | { kind: "still"; value: Episode }>();
  const location = useAdminLocation();
  const selectedSeason = Number(location.get("episodes.season"));
  const seasonFilter = Number.isInteger(selectedSeason) && selectedSeason > 0 && selectedSeason <= 9999 ? selectedSeason : undefined;
  const setSeasonFilter = (season?: number) => updateAdminLocation((params) => {
    setParam(params, "episodes.season", season ? String(season) : undefined);
    params.delete("episodes.page");
  });
  const close = () => setEditing(undefined);
  const stillPath = editing?.kind === "still"
    ? `admin/shows/${show.slug}/seasons/${editing.value.season}/episodes/${editing.value.number}/still` : "";
  const still = useQuery({
    queryKey: ["admin", "media", stillPath], enabled: !!stillPath,
    queryFn: () => request<{ url: string | null }>(stillPath),
  });
  return <>
    <div className="admin-toolbar">
      <Add label={t.addSeason} action={() => setEditing({ kind: "season" })} />
      <Add label={t.addEpisode} action={() => setEditing({ kind: "episode" })} />
    </div>
    <AppTable<Season> label={t.seasonsLabel} endpoint={`shows/${show.slug}/seasons`} enabled={enabled} id={(row) => String(row.number)} columns={[
      { key: "number", label: t.season, cell: (row) => row.number, sort: true, filter: { type: "number" } },
      { key: "count", label: t.episode, cell: (row) => row.count, sort: true, filter: { type: "number" } },
      { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={`${t.season} ${row.number}`} actions={[
        [t.episodes, () => setSeasonFilter(row.number)],
        [t.addEpisode, () => { setSeasonFilter(row.number); setEditing({ kind: "episode" }); }],
      ]} /> },
    ]} />
    <div className="admin-toolbar">{seasonFilter !== undefined && <button type="button" className="app-link app-link--secondary"
      onClick={() => setSeasonFilter(undefined)}>{t.allSeasons} · {t.season} {seasonFilter} ×</button>}</div>
    <AppTable<Episode> label={t.episodes} endpoint={`shows/${show.slug}/episodes`} enabled={enabled}
      scope={seasonFilter === undefined ? undefined : { season: String(seasonFilter) }}
      id={(row) => `${row.season}:${row.number}`} columns={[
        { key: "season", label: t.season, cell: (row) => row.season, sort: true, filter: { type: "number" } },
        { key: "number", label: t.episode, cell: (row) => row.number, sort: true, filter: { type: "number" } },
        { key: "title", label: t.title, cell: (row) => row.title, sort: true, filter: { type: "text" } },
        { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={row.title} actions={[
          [t.edit, () => setEditing({ kind: "episode", value: row })], [t.still, () => setEditing({ kind: "still", value: row })],
        ]} /> },
      ]} />
    {editing?.kind === "season" && <AppDrawer title={t.addSeason} close={close}>
      <AppForm saved={close} save={async (data) => {
        await request(`admin/shows/${show.slug}/seasons/${field(data, "season")}`, "PUT");
        await refresh();
      }}><label>{t.season}<input name="season" type="number" min={1} max={9999} required /></label></AppForm>
    </AppDrawer>}
    {editing?.kind === "episode" && <AppDrawer title={editing.value ? t.editEpisode : t.addEpisode} close={close}>
      <AppForm saved={close} save={async (data) => {
        await request(`admin/shows/${show.slug}/seasons/${field(data, "season")}/episodes/${field(data, "episode")}`, "PUT", { title: field(data, "title") });
        await refresh();
      }}>
        <label>{t.season}<input name="season" type="number" min={1} max={9999} defaultValue={editing.value?.season ?? seasonFilter ?? 1} readOnly={!!editing.value} required /></label>
        <label>{t.episode}<input name="episode" type="number" min={1} max={9999} defaultValue={editing.value?.number} readOnly={!!editing.value} required /></label>
        <label>{t.title}<input name="title" defaultValue={editing.value?.title} maxLength={240} required /></label>
      </AppForm>
    </AppDrawer>}
    {editing?.kind === "still" && <AppDrawer title={t.still} close={close}>
      <MediaUpload endpoint={`shows/${show.slug}/seasons/${editing.value.season}/episodes/${editing.value.number}/still`}
        label={t.still} url={still.data?.url ?? undefined} refresh={still.refetch} />
    </AppDrawer>}
  </>;
};

const Credits = ({ slug, enabled, peopleOnly = false }: { slug: string; enabled: boolean; peopleOnly?: boolean }) => {
  const t = useCopy();
  const roleLabels = useExtras();
  const client = useQueryClient();
  const [editing, setEditing] = useState<Credit | "new">();
  const [removing, setRemoving] = useState<Credit>();
  const [error, setError] = useState(false);
  const close = () => setEditing(undefined);
  const refresh = () => client.invalidateQueries({ queryKey: ["admin", "tables"] });
  const creditColumns: Column<CreditRow>[] = peopleOnly ? [] : [
    { key: "role", label: t.role, cell: ({ credit }) => roleLabels[credit.kind], sort: true,
      filter: { type: "select", options: creditKinds.map((value) => ({ value, label: roleLabels[value] })) } },
    { key: "character", label: t.character, cell: ({ credit }) => credit.character || "—", sort: true, filter: { type: "text" } },
  ];
  const person = editing === "new" ? undefined : editing;
  const creditsPath = `admin/shows/${slug}/credits`;
  return <>
    {!peopleOnly && <div className="admin-toolbar"><Add label={t.addCredit} action={() => setEditing("new")} /></div>}
    {error && <p role="alert">{t.failed}</p>}
    <AppTable<CreditRow> label={peopleOnly ? t.people : t.credits} enabled={enabled}
      endpoint={`shows/${slug}/${peopleOnly ? "people" : "credits"}`}
      id={({ credit }) => peopleOnly ? credit.id : JSON.stringify([credit.id, credit.kind, credit.character ?? ""])} columns={[
      { key: "name", label: t.name, sort: true, cell: ({ credit }) => <span className="admin-credit-name"><CreditPortrait name={credit.name} url={credit.profile?.portrait} />{credit.name}</span>, filter: { type: "text" } },
      ...creditColumns,
      { key: "actions", label: t.actions, cell: ({ credit }) => <ActionMenu label={credit.name}
        actions={peopleOnly ? [[t.edit, () => setEditing(credit)]] : [[t.edit, () => setEditing(credit)], [t.remove, () => setRemoving(credit)]]} /> },
    ]} />
    {editing !== undefined && !peopleOnly && <AppDrawer title={person ? t.edit : t.addCredit} close={close}>
      <AppForm saved={close} save={async (data) => {
        const name = field(data, "name");
        const credit: Credit = {
          ...person, id: field(data, "id") || `person-${slugify(name).slice(0, 60)}-${crypto.randomUUID().slice(0, 8)}`,
          name, kind: field(data, "kind") as Credit["kind"], character: field(data, "character") || undefined,
        };
        if (person) await request(creditsPath, "PATCH", { previous: person, credit });
        else await request(creditsPath, "POST", credit);
        await refresh();
      }}>
        <label>{t.name}<input name="name" defaultValue={person?.name} required /></label>
        <label>{t.personId}<input name="id" defaultValue={person?.id} pattern={"[a-z0-9\\-]+"} /></label>
        <fieldset><legend>{t.role}</legend><div className="admin-radio-list">
          {creditKinds.map((role) => <label key={role}><input type="radio" name="kind" value={role} defaultChecked={role === (person?.kind ?? "actor")} />{roleLabels[role]}</label>)}
        </div></fieldset>
        <label>{t.character}<input name="character" defaultValue={person?.character} /></label>
      </AppForm>
    </AppDrawer>}
    {person && peopleOnly && <AppDrawer title={person.name} close={close}>
      <PersonForm person={person} refresh={refresh} />
    </AppDrawer>}
    <AlertDialog.Root open={removing !== undefined} onOpenChange={(open) => { if (!open) setRemoving(undefined); }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="admin-overlay admin-confirm-overlay" />
        <AlertDialog.Content className="admin-confirm">
          <AlertDialog.Title>{t.remove}</AlertDialog.Title>
          <AlertDialog.Description>{removing?.name}</AlertDialog.Description>
          <div className="admin-save">
            <AlertDialog.Cancel className="app-link app-link--secondary">{t.cancelEdit}</AlertDialog.Cancel>
            <AlertDialog.Action className="app-link app-link--primary" onClick={() => {
              setError(false);
              void request(creditsPath, "DELETE", removing).then(refresh).catch(() => setError(true));
            }}>{t.remove}</AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  </>;
};

const PersonForm = ({ person, refresh }: { person: Credit; refresh: () => Promise<unknown> }) => {
  const t = useCopy();
  const profile = person.profile;
  return <Tabs.Root defaultValue="profile">
    <Tabs.List className="admin-tabs" aria-label={person.name}><Tabs.Trigger value="profile">{t.people}</Tabs.Trigger>
      <Tabs.Trigger value="media">{t.portrait}</Tabs.Trigger></Tabs.List>
    <Tabs.Content value="profile" forceMount><AppForm save={async (data) => {
      const tr = field(data, "bioTr"), en = field(data, "bioEn");
      await request(`admin/people/${person.id}`, "PATCH", {
        name: field(data, "name"), profile: { birthDate: field(data, "birthDate") || undefined,
          bio: tr || en ? { tr, en } : undefined,
          sourceUrl: field(data, "sourceUrl") || undefined, sourceLabel: field(data, "sourceLabel") || undefined },
      });
      await refresh();
    }}>
      <label>{t.name}<input name="name" defaultValue={person.name} required /></label>
      <label>{t.birthDate}<input name="birthDate" type="date" defaultValue={profile?.birthDate} /></label>
      <label>{t.bioTr}<textarea name="bioTr" rows={3} defaultValue={profile?.bio?.tr} /></label>
      <label>{t.bioEn}<textarea name="bioEn" rows={3} defaultValue={profile?.bio?.en} /></label>
      <label>{t.sourceLabel}<input name="sourceLabel" defaultValue={profile?.sourceLabel} /></label>
      <label>{t.sourceUrl}<input name="sourceUrl" type="url" defaultValue={profile?.sourceUrl} /></label>
    </AppForm></Tabs.Content>
    <Tabs.Content value="media" forceMount><MediaUpload endpoint={`people/${person.id}/portrait`}
      label={t.portrait} url={profile?.portrait} refresh={refresh} /></Tabs.Content>
  </Tabs.Root>;
};

const ShowEditor = ({ slug }: { slug: string }) => {
  const t = useCopy();
  const client = useQueryClient();
  const requested = useAdminLocation().get("tab");
  const tab = requested && ["details", "poster", "episodes", "credits", "people"].includes(requested) ? requested : "details";
  const setTab = (next: string) => updateAdminLocation((params) => setParam(params, "tab", next === "details" ? undefined : next));

  const query = useQuery({ queryKey: ["admin", "show", slug], queryFn: () => request<ShowDetail>(`admin/shows/${slug}`) });
  if (query.isPending) return <progress />;
  if (query.isError) return <p role="alert">{t.failed}</p>;
  const show = query.data;
  const refresh = () => Promise.all([query.refetch(), client.invalidateQueries({ queryKey: ["admin", "tables", "shows"] })]);
  return <Tabs.Root value={tab} onValueChange={setTab}>
    <Tabs.List className="admin-tabs" aria-label={show.title}>
      <Tabs.Trigger value="details">{t.showData}</Tabs.Trigger>
      <Tabs.Trigger value="poster">{t.poster}</Tabs.Trigger>
      <Tabs.Trigger value="episodes">{t.episodes}</Tabs.Trigger>
      <Tabs.Trigger value="credits">{t.credits}</Tabs.Trigger>
      <Tabs.Trigger value="people">{t.people}</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="details" forceMount><ShowForm show={show} refresh={refresh} /></Tabs.Content>
    <Tabs.Content value="poster" forceMount><MediaUpload endpoint={`shows/${slug}/poster`} label={t.poster} url={show.poster} refresh={refresh} /></Tabs.Content>
    <Tabs.Content value="episodes" forceMount><Episodes show={show} enabled={tab === "episodes"} /></Tabs.Content>
    <Tabs.Content value="credits" forceMount><Credits slug={slug} enabled={tab === "credits"} /></Tabs.Content>
    <Tabs.Content value="people" forceMount><Credits slug={slug} enabled={tab === "people"} peopleOnly /></Tabs.Content>
  </Tabs.Root>;
};

const Catalog = () => {
  const t = useCopy();
  const client = useQueryClient();
  const location = useAdminLocation();
  const filter = location.get("shows.search")?.slice(0, 200) ?? "";
  const lastSearch = useRef(0);
  const setFilter = (value: string) => {
    const now = Date.now();
    updateAdminLocation((params) => {
      setParam(params, "shows.search", value);
      params.delete("shows.page");
    }, now - lastSearch.current < 700);
    lastSearch.current = now;
  };
  const [creating, setCreating] = useState(false);
  const requestedShow = location.get("show");
  const selected = requestedShow && /^[a-z0-9-]{1,100}$/u.test(requestedShow) ? requestedShow : undefined;
  const detail = useQuery({ queryKey: ["admin", "show", selected], enabled: !!selected,
    queryFn: () => request<ShowDetail>(`admin/shows/${selected}`) });

  const genres = useQuery({ queryKey: ["admin", "genres"], queryFn: () => request<{ value: string }[]>("admin/catalog/options/genres") });
  return <>
    <h1>{t.catalog}</h1>
    <div className="admin-toolbar">
      <input type="search" aria-label={t.searchRecords} placeholder={t.searchRecords} maxLength={200} value={filter} onChange={(event) => setFilter(event.target.value)} />
      <Add label={t.addShow} action={() => setCreating(true)} />
    </div>
    <AppTable<ShowRow> label={t.catalog} endpoint="shows" scope={{ search: filter.trim() }} id={(row) => row.slug} columns={[
        { key: "title", label: t.title, sort: true, filter: { type: "text" }, cell: (row) => <span className="admin-table-title">
          <img src={row.poster} alt="" width={28} height={40} loading="lazy" />{row.title}</span> },
        { key: "year", label: t.year, cell: (row) => row.year, sort: true, filter: { type: "number" } },
        { key: "genre", label: t.genre, cell: (row) => row.genre, sort: true, filter: { type: "select", options: genres.data?.map(({ value }) => ({ value, label: value })) } },
        { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={row.title} actions={[[t.edit, () => openShow(row.slug)]]} /> },
      ]} />
    {creating && <AppDrawer title={t.addShow} close={() => setCreating(false)}>
      <NewShowForm created={async (slug) => {
        setCreating(false);
        openShow(slug);
        void client.invalidateQueries({ queryKey: ["admin", "tables", "shows"] });
        void genres.refetch();
      }} />
    </AppDrawer>}
    {selected && <AppDrawer key={selected} fullscreen title={detail.data?.title ?? selected} close={closeShow}>
      <ShowEditor slug={selected} />
    </AppDrawer>}
  </>;
};

const AdminContent = () => {
  const { viewer } = useBootstrap();
  const { socialTr, tr } = useLocale();
  const t = useCopy();
  const authorized = viewer?.admin === true && viewer.state === "active";
  const location = useAdminLocation();
  const requested = location.get("section");
  const section = requested && ["corrections", "reports", "members"].includes(requested) ? requested : "catalog";
  const setSection = (next: string) => updateAdminLocation((params) => setParam(params, "section", next === "catalog" ? undefined : next));
  const groups = [
    { id: "library", label: t.libraryNav, icon: <Clapperboard size={18} />, items: [{ id: "catalog", label: t.catalog }] },
    { id: "moderation", label: socialTr.moderation, icon: <ShieldCheck size={18} />, items: [
      { id: "corrections", label: socialTr.catalogQueue },
      { id: "reports", label: socialTr.contentQueue },
      { id: "members", label: socialTr.memberModeration },
    ] },
  ];
  return <AppWorkspaceShell authorized={authorized} menu={authorized ? (close) => <AppSidebar groups={groups}
    active={section} select={(id) => { setSection(id); close(); }} /> : undefined}>
    {authorized ? section === "catalog" ? <Catalog /> : <AdminModeration section={section} onSectionChange={setSection} /> : <section className="surface gate">
      <h1>{t.admin}</h1><p>{viewer ? t.denied : tr.signInRequired}</p>
      {!viewer && <AppLink href={`/login?next=${encodeURIComponent(`/admin${location.size ? `?${location}` : ""}`)}`} variant="primary">{tr.signIn}</AppLink>}
    </section>}
  </AppWorkspaceShell>;
};


export const Admin = () => {
  const { href } = useLocale();
  return <AdminLocation href={href}><AdminContent /></AdminLocation>;
};
