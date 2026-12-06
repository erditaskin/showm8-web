import { guardAdminExit, setParam, updateAdminLocation, useAdminLocation } from "./AdminLocation";
import { AppPagination, type PageSize } from "./AppPagination";
import { AppColumnFilter, readColumnFilters, type FilterConfig } from "./AdminTableFilters";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronDown, ChevronsUpDown, EllipsisVertical, Funnel, Menu, Minus, PanelLeftClose, X } from "lucide-react";
import { AlertDialog, Checkbox, Dialog, DropdownMenu } from "radix-ui";
import { Brand } from "../../lib/layout/Brand";
import { UserMenu } from "../../lib/layout/UserMenu";
import { ThemeControl } from "../../lib/theme/ThemeControl";
import { AppLink } from "../../lib/ui/AppLink";
import { translations, useLocale } from "../../lib/i18n/locale";

export const useAdminCopy = () => translations[useLocale().locale].admin;
type FormState = { dirty: boolean; busy: boolean };
export const DrawerFormContext = createContext<((id: string, state?: FormState) => void) | undefined>(undefined);
const DrawerClose = createContext<(() => void) | undefined>(undefined);

export function AppDrawer({ title, close, children, fullscreen = false, side = "right", centered = false }: {
  title: string; close: () => void; children: ReactNode; fullscreen?: boolean; side?: "left" | "right"; centered?: boolean;
}) {
  const t = useAdminCopy();
  const [forms, setForms] = useState<Record<string, FormState>>({});
  const register = useCallback((id: string, state?: FormState) => {
    setForms((current) => {
      const next = { ...current };
      if (state) next[id] = state;
      else delete next[id];
      return next;
    });
  }, []);
  const form = {
    dirty: Object.values(forms).some(({ dirty }) => dirty),
    busy: Object.values(forms).some(({ busy }) => busy),
  };
  const [confirm, setConfirm] = useState(false);
  const historyExit = useRef<(() => void) | undefined>(undefined);
  useEffect(() => {
    if (!form.dirty && !form.busy) return;
    return guardAdminExit((proceed) => {
      if (form.busy) return;
      historyExit.current = proceed;
      setConfirm(true);
    });
  }, [form.dirty, form.busy]);
  const returnFocus = useRef<HTMLElement | null>(null);
  const requestClose = () => {
    if (form.busy) return;
    if (form.dirty) { historyExit.current = undefined; setConfirm(true); }
    else close();
  };
  useEffect(() => {
    if (!form.dirty && !form.busy) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [form.dirty, form.busy]);
  return <Dialog.Root open onOpenChange={(open) => { if (!open) requestClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="admin-overlay" />
      <Dialog.Content className="admin-drawer" data-fullscreen={fullscreen} data-side={side} data-centered={centered} aria-describedby={undefined}
        onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
        onCloseAutoFocus={(event) => { if (returnFocus.current?.isConnected) { event.preventDefault(); returnFocus.current.focus(); } }}
        onEscapeKeyDown={(event) => { if (form.busy || confirm) event.preventDefault(); }}
        onPointerDownOutside={(event) => { if (form.busy || confirm) event.preventDefault(); }}>
        <header><Dialog.Title>{title}</Dialog.Title><button type="button" aria-label={t.close} disabled={form.busy} onClick={requestClose}><X size={20} /></button></header>
        <DrawerClose.Provider value={requestClose}>
          <DrawerFormContext.Provider value={register}>
            <div className="admin-drawer-body">{children}</div>
          </DrawerFormContext.Provider>
        </DrawerClose.Provider>
        <AlertDialog.Root open={confirm} onOpenChange={(open) => { if (!open) historyExit.current = undefined; setConfirm(open); }}>
          <AlertDialog.Portal>
            <AlertDialog.Overlay className="admin-overlay admin-confirm-overlay" />
            <AlertDialog.Content className="admin-confirm">
              <AlertDialog.Title>{t.discardTitle}</AlertDialog.Title>
              <AlertDialog.Description>{t.discardBody}</AlertDialog.Description>
              <div className="admin-save">
                <AlertDialog.Cancel className="app-link app-link--secondary">{t.keepEditing}</AlertDialog.Cancel>
                <AlertDialog.Action className="app-link app-link--primary" onClick={() => { const proceed = historyExit.current; if (proceed) proceed(); else close(); }}>{t.discard}</AlertDialog.Action>
              </div>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

export function useOverlayForm(dirty: boolean, busy: boolean) {
  const register = useContext(DrawerFormContext);
  const id = useId();
  useEffect(() => register?.(id, { dirty, busy }), [register, id, dirty, busy]);
  useEffect(() => () => register?.(id), [register, id]);
}

const snapshot = (form: HTMLFormElement) => JSON.stringify(Array.from(new FormData(form), ([key, value]) =>
  [key, typeof value === "string" ? value : [value.name, value.size, value.type, value.lastModified]]));

export function AppForm({ save, children, saved }: {
  save: (data: FormData) => Promise<unknown>; children: ReactNode; saved?: () => void;
}) {
  const t = useAdminCopy();
  const cancel = useContext(DrawerClose);
  const form = useRef<HTMLFormElement>(null);
  const initial = useRef("");
  const [dirty, setDirty] = useState(false);
  const mutation = useMutation({ mutationFn: save, onSuccess: () => { if (form.current) initial.current = snapshot(form.current); setDirty(false); saved?.(); } });
  useEffect(() => { if (form.current) initial.current = snapshot(form.current); }, []);
  useOverlayForm(dirty, mutation.isPending);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mutation.isPending) mutation.mutate(new FormData(event.currentTarget));
  };
  return <form ref={form} className="admin-form admin-app-form" onSubmit={submit} aria-busy={mutation.isPending}
    onChange={(event) => setDirty(snapshot(event.currentTarget) !== initial.current)}>
    <fieldset disabled={mutation.isPending}>{children}</fieldset>
    {mutation.isSuccess && !dirty && <p role="status">{t.saved}</p>}
    {mutation.isError && <p role="alert">{mutation.error.message === "409" ? t.slugTaken : t.failed}</p>}
    <footer className="admin-save">
      <button type="button" className="app-link app-link--secondary" disabled={mutation.isPending} onClick={cancel}>{t.cancelEdit}</button>
      <button className="app-link app-link--primary" type="submit" disabled={!dirty || mutation.isPending}>{t.save}</button>
    </footer>
  </form>;
}

const SelectionBox = ({ label, checked, disabled, change }: {
  label: string; checked: boolean | "indeterminate"; disabled: boolean; change: (checked: boolean) => void;
}) => <Checkbox.Root className="admin-select-row" aria-label={label} checked={checked} disabled={disabled}
  onCheckedChange={(next) => change(next === true)}>
  <Checkbox.Indicator>{checked === "indeterminate" ? <Minus size={14} /> : <Check size={14} />}</Checkbox.Indicator>
</Checkbox.Root>;

export type Column<T> = { key: string; label: string; cell: (item: T) => ReactNode; sort?: boolean; filter?: FilterConfig };
export function AppTable<T>({ label, columns, endpoint, id, scope, enabled = true }: {
  label: string; columns: Column<T>[]; endpoint: string; id: (item: T) => string; scope?: { search?: string; season?: string }; enabled?: boolean;
}) {
  const { locale } = useLocale();
  const t = useAdminCopy();
  const location = useAdminLocation();
  const table = endpoint.split("/").at(-1)!;
  const paramKey = (field: string) => `${table}.${field}`;
  const requestedPage = Number(location.get(paramKey("page")) ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 1_000_000 ? requestedPage : 1;
  const size = Number(location.get(paramKey("size")));
  const pageSize: PageSize = size === 10 || size === 50 ? size : 25;
  const sort = location.get(paramKey("sort"));
  const sorting = columns.some((column) => column.key === sort && column.sort)
    ? { key: sort!, desc: location.get(paramKey("direction")) === "desc" } : undefined;
  const configs = new Map(columns.flatMap(({ key, filter }) => filter ? [[key, filter] as const] : []));
  const filters = readColumnFilters(location.get(paramKey("filters")), configs);
  const change = (update: (params: URLSearchParams) => void) => updateAdminLocation((params) => {
    params.delete(paramKey("page"));
    update(params);
  });
  const setFilters = (next: typeof filters) => change((params) =>
    setParam(params, paramKey("filters"), next.length ? JSON.stringify(next) : undefined));
  const [filtering, setFiltering] = useState<string>();
  const activeColumn = columns.find(({ key }) => key === filtering);
  const activeConfig = activeColumn?.filter;
  const params = new URLSearchParams({
    page: String(page), size: String(pageSize), locale, filters: JSON.stringify(filters),
    ...(sorting && { sort: sorting.key, direction: sorting.desc ? "desc" : "asc" }),
    ...(scope?.search && { search: scope.search }),
    ...(scope?.season && { season: scope.season }),
  });
  const query = useQuery({
    queryKey: ["admin", "tables", endpoint, params.toString()],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/v1/admin/${endpoint}?${params}`, { signal });
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<{ items: T[]; total: number; page: number }>;
    },
  });
  const items = query.data?.items ?? [];
  const client = useQueryClient();
  const selectionKey = JSON.stringify([endpoint, scope, filters, locale]);
  const [selection, setSelection] = useState({ key: selectionKey, ids: new Set<string>() });
  const [confirmation, setConfirmation] = useState<string[]>();
  if (selection.key !== selectionKey) {
    setSelection({ key: selectionKey, ids: new Set() });
    if (confirmation) setConfirmation(undefined);
  }
  const selected = selection.key === selectionKey ? selection.ids : new Set<string>();
  const visible = items.map(id);
  const visibleSelected = visible.filter((key) => selected.has(key)).length;
  const blocked = query.isFetching || query.isError;
  const action = endpoint === "moderation/members" ? t.bulkCloseMembers
    : endpoint.endsWith("/people") ? t.bulkUnlinkPeople : t.bulkDelete;
  const mutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await fetch(`/api/v1/admin/${endpoint}/bulk`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }),
      });
      if (!response.ok) throw new Error(String(response.status));
    },
    onSuccess: async () => {
      setSelection({ key: selectionKey, ids: new Set() });
      setConfirmation(undefined);
      await client.invalidateQueries({ queryKey: ["admin", "tables"] });
    },
  });
  const toggle = (keys: string[], checked: boolean) => {
    const next = new Set(selected);
    for (const key of keys) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    if (next.size <= 300) setSelection({ key: selectionKey, ids: next });
  };
  const busy = blocked || mutation.isPending;
  const allSelected = visible.length > 0 && visibleSelected === visible.length;
  const selectedCount = new Intl.NumberFormat(locale).format(selected.size);
  const removeFilter = (fieldName: string) => setFilters(filters.filter(({ field }) => field !== fieldName));
  return <>
    {!!filters.length && <div className="admin-filter-list" aria-label={t.activeFilters}>
      {filters.map((filter) => {
        const column = columns.find(({ key }) => key === filter.field);
        return <span key={filter.field} className="admin-filter-chip">
          <button type="button" onClick={() => setFiltering(filter.field)}>
            {column?.label} · {t[filter.operator]} {column?.filter?.options?.find(({ value }) => value === filter.value)?.label ?? filter.value}{filter.to && ` – ${filter.to}`}
          </button>
          <button type="button" aria-label={`${t.removeFilter} · ${column?.label}`} onClick={() => removeFilter(filter.field)}><X size={15} /></button>
        </span>;
      })}
    </div>}
    {!!selected.size && <div className="admin-bulk-bar">
      <span role="status">{t.selectedRows.replace("{count}", selectedCount)}</span>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="app-link app-link--secondary" disabled={busy}>
          {t.bulkActions}<ChevronDown size={16} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={4} className="surface user-menu admin-row-menu">
            <DropdownMenu.Item onSelect={() => { mutation.reset(); setConfirmation([...selected]); }}>{action}</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => setSelection({ key: selectionKey, ids: new Set() })}>{t.clearSelection}</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>}
    <div className="admin-table-scroll"><table className="admin-table" aria-busy={query.isFetching}>
    <caption>{label}</caption>
    <thead><tr><th scope="col" className="admin-selection-cell">
      <SelectionBox label={t.selectPage} disabled={busy || !visible.length ||
        (!allSelected && selected.size + visible.length - visibleSelected > 300)}
        checked={allSelected || (visibleSelected > 0 ? "indeterminate" : false)}
        change={(checked) => toggle(visible, checked)} />
    </th>{columns.map(({ key, label, sort, filter }) => <th key={key} scope="col"
      aria-sort={sorting?.key === key ? sorting.desc ? "descending" : "ascending" : undefined}>
      <div className="admin-column-heading">{sort ? <button type="button" onClick={() => change((params) => {
        params.set(paramKey("sort"), key);
        setParam(params, paramKey("direction"), sorting?.key === key && !sorting.desc ? "desc" : undefined);
      })}>
        {label}<ChevronsUpDown size={14} aria-hidden="true" />
      </button> : label}
      {filter && <button type="button" className="admin-column-filter" aria-label={`${t.filter} · ${label}`}
        aria-pressed={filters.some(({ field }) => field === key)} onClick={() => setFiltering(key)}><Funnel size={14} /></button>}
      </div>
    </th>)}</tr></thead>
    <tbody>{items.map((item, index) => <tr key={id(item)} data-selected={selected.has(id(item))}>
      <td className="admin-selection-cell"><SelectionBox label={`${t.selectRow} ${index + 1}`} checked={selected.has(id(item))}
        disabled={busy || (!selected.has(id(item)) && selected.size >= 300)}
        change={(checked) => toggle([id(item)], checked)} /></td>{columns.map(({ key, cell }) => <td key={key}>{cell(item)}</td>)}</tr>)}
      {(!items.length || query.isError) && <tr><td colSpan={columns.length + 1}>
        {query.isError ? <button type="button" onClick={() => void query.refetch()}>{t.failed}</button>
          : query.isPending ? <progress /> : t.emptyTable}
      </td></tr>}</tbody>
  </table></div>
    <AppPagination label={label} page={query.data?.page ?? 1} pageSize={pageSize} total={query.data?.total ?? 0} disabled={query.isFetching}
      onPageChange={(page) => updateAdminLocation((params) => setParam(params, paramKey("page"), page > 1 ? String(page) : undefined))}
      onPageSizeChange={(size) => change((params) => setParam(params, paramKey("size"), size !== 25 ? String(size) : undefined))} />
    <AlertDialog.Root open={!!confirmation} onOpenChange={(open) => {
      if (!open && !mutation.isPending) setConfirmation(undefined);
    }}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="admin-overlay admin-confirm-overlay" />
        <AlertDialog.Content className="admin-confirm" onEscapeKeyDown={(event) => {
          if (mutation.isPending) event.preventDefault();
        }}>
          <AlertDialog.Title>{action}</AlertDialog.Title>
          <AlertDialog.Description>{(endpoint === "moderation/members" ? t.bulkCloseConfirm
            : endpoint.endsWith("/people") ? t.bulkUnlinkConfirm
              : endpoint === "shows" || endpoint.endsWith("/seasons") ? t.bulkCascadeConfirm : t.bulkDeleteConfirm)
              .replace("{count}", new Intl.NumberFormat(locale).format(confirmation?.length ?? 0))}</AlertDialog.Description>
          {mutation.isError && <p role="alert">{mutation.error.message === "409" ? t.bulkConflict : t.failed}</p>}
          <div className="admin-save">
            <AlertDialog.Cancel className="app-link app-link--secondary" disabled={mutation.isPending}>{t.cancelEdit}</AlertDialog.Cancel>
            <button type="button" className="app-link app-link--primary" disabled={mutation.isPending}
              onClick={() => { if (confirmation) mutation.mutate(confirmation); }}>{action}</button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
    {activeColumn && activeConfig && <AppDrawer key={activeColumn.key} centered title={`${t.filter} · ${activeColumn.label}`} close={() => setFiltering(undefined)}>
      <AppColumnFilter field={activeColumn.key} label={activeColumn.label} type={activeConfig.type}
        initial={filters.find(({ field }) => field === activeColumn.key)}
        options={activeConfig.options ?? []}
        apply={(filter) => {
          setFilters([...filters.filter(({ field }) => field !== filter.field), filter]);
          setFiltering(undefined);
        }} close={() => setFiltering(undefined)} />
    </AppDrawer>}
  </>;
}

export function AppWorkspaceShell({ menu, children, authorized }: {
  menu?: (close: () => void) => ReactNode; children: ReactNode; authorized: boolean;
}) {
  const t = useAdminCopy();
  const [pinned, setPinned] = useState(true);
  const [mobile, setMobile] = useState(false);
  useEffect(() => { setPinned(localStorage.getItem("showm8-admin-sidebar") !== "collapsed"); }, []);
  const toggle = () => {
    setPinned(!pinned);
    localStorage.setItem("showm8-admin-sidebar", pinned ? "collapsed" : "expanded");
  };
  return <div className="admin-workspace" data-pinned={pinned}>
    <header className="admin-workspace-header">
      {menu && <>
        <button className="admin-mobile-nav" type="button" aria-label={t.menu} onClick={() => setMobile(true)}><Menu size={20} /></button>
        <button className="admin-desktop-nav" type="button" aria-label={t.menu} aria-expanded={pinned} onClick={toggle}><PanelLeftClose size={20} /></button>
      </>}
      <Brand /><span className="admin-workspace-name">{t.admin}</span>
      <div className="admin-workspace-actions"><ThemeControl />{authorized && <UserMenu />}</div>
    </header>
    <div className="admin-workspace-grid">
      {menu && <aside className="admin-workspace-sidebar" hidden={!pinned}>
        {menu(() => {})}
        <AppLink href="/"><ArrowLeft size={16} />{t.backToSite}</AppLink>
      </aside>}
      <main className="admin-workspace-content">{children}</main>
    </div>
    <footer className="admin-workspace-footer">
      <span>Showm8 · {t.admin}</span><AppLink href="/">{t.backToSite}</AppLink>
    </footer>
    {mobile && menu && <AppDrawer side="left" title={t.menu} close={() => setMobile(false)}>{menu(() => setMobile(false))}</AppDrawer>}
  </div>;
}

export const ActionMenu = ({ label, actions }: { label: string; actions: [string, () => void][] }) => {
  const t = useAdminCopy();
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger className="admin-row-trigger" aria-label={`${label} · ${t.actions}`}><EllipsisVertical size={18} /></DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content align="end" sideOffset={5} className="surface user-menu admin-row-menu">
        {actions.map(([name, action]) => <DropdownMenu.Item key={name} onSelect={action}>{name}</DropdownMenu.Item>)}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>;
};



export function AppSidebar({ groups, active, select }: {
  groups: { id: string; label: string; icon: ReactNode; items: { id: string; label: string }[] }[];
  active: string; select: (id: string) => void;
}) {
  const t = useAdminCopy();
  const prefix = useId();
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  return <nav className="admin-workspace-nav" aria-label={t.admin}>
    {groups.map((group) => {
      const containsActive = group.items.some(({ id }) => id === active);
      const open = opened[group.id] ?? containsActive;
      return <div className="admin-nav-group" key={group.id}>
        <button type="button" aria-expanded={open} aria-controls={`${prefix}-${group.id}`}
          onClick={() => setOpened((previous) => ({ ...previous, [group.id]: !open }))}>
          {group.icon}{group.label}<ChevronDown className="admin-nav-chevron" size={16} />
        </button>
        <ul id={`${prefix}-${group.id}`} hidden={!open}>
          {group.items.map((item) => <li key={item.id}>
            <button type="button" aria-current={active === item.id ? "page" : undefined}
              onClick={() => select(item.id)}>{item.label}</button>
          </li>)}
        </ul>
      </div>;
    })}
  </nav>;
}
