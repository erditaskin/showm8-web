import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AppSelect } from "../../lib/ui/AppSelect";
import { translations, useLocale } from "../../lib/i18n/locale";

const sizes = [10, 25, 50] as const;
export type PageSize = (typeof sizes)[number];
const actions = ["first", "previous", "next", "last"] as const;
type Action = (typeof actions)[number];

export function AppPagination({ label, page, pageSize, total, disabled = false, onPageChange, onPageSizeChange }: {
  label: string; page: number; pageSize: PageSize; total: number; disabled?: boolean;
  onPageChange: (page: number) => void; onPageSizeChange: (size: PageSize) => void;
}) {
  const { locale } = useLocale();
  const t = translations[locale].admin;
  const count = Math.max(1, Math.ceil(total / pageSize));
  const number = new Intl.NumberFormat(locale);
  const nav = useRef<HTMLElement>(null);
  const used = useRef<Action | undefined>(undefined);
  useEffect(() => {
    const action = used.current;
    if (disabled) return;
    used.current = undefined;
    if (!action || document.activeElement !== document.body) return;
    const index = actions.indexOf(action);
    const nearest = [...actions].sort((a, b) => Math.abs(actions.indexOf(a) - index) - Math.abs(actions.indexOf(b) - index));
    const control = nearest.map((name) => nav.current?.querySelector<HTMLButtonElement>(
      `[data-page-action="${name}"]:not(:disabled)`,
    )).find(Boolean);
    (control ?? nav.current)?.focus({ preventScroll: true });
  }, [page, count, pageSize, disabled]);
  const go = (action: Action, target: number) => {
    used.current = action;
    onPageChange(target);
  };
  const start = number.format(total ? (page - 1) * pageSize + 1 : 0);
  const end = number.format(Math.min(page * pageSize, total));
  return <nav ref={nav} tabIndex={-1} className="admin-table-pages" aria-label={`${label} · ${t.pagination}`}>
    <span className="admin-page-range">{start}–{end} / {number.format(total)} {t.records}</span>
    <AppSelect label={t.pageSize} value={String(pageSize)} options={sizes.map((size) => ({ value: String(size), label: String(size) }))}
      onValueChange={(value) => {
        const size = sizes.find((size) => String(size) === value);
        if (size) onPageSizeChange(size);
      }} />
    <div className="admin-page-controls">
      <button type="button" className="app-link app-link--secondary" data-page-action="first" disabled={disabled || page <= 1}
        onClick={() => go("first", 1)}>{t.firstPage}</button>
      <button type="button" className="app-link app-link--secondary" data-page-action="previous" disabled={disabled || page <= 1}
        aria-label={t.previousPage} onClick={() => go("previous", page - 1)}><ArrowLeft size={16} /></button>
      <span aria-live="polite">{t.pageLabel} {number.format(page)} / {number.format(count)}</span>
      <button type="button" className="app-link app-link--secondary" data-page-action="next" disabled={disabled || page >= count}
        aria-label={t.nextPage} onClick={() => go("next", page + 1)}><ArrowRight size={16} /></button>
      <button type="button" className="app-link app-link--secondary" data-page-action="last" disabled={disabled || page >= count}
        onClick={() => go("last", count)}>{t.lastPage}</button>
    </div>
  </nav>;
}
