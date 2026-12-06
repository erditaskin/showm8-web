import { useState } from "react";
import { AppSelect } from "../../lib/ui/AppSelect";
import { translations, useLocale } from "../../lib/i18n/locale";

export type Operator = "contains" | "eq" | "gte" | "lte" | "between";
export type ColumnFilter = { field: string; operator: Operator; value: string; to?: string };
export type FilterOption = { value: string; label: string };
export type FilterConfig = { type: "text" | "number" | "select"; options?: readonly FilterOption[] };

export function AppColumnFilter({ field, label, type, initial, options, apply, close }: {
  field: string; label: string; type: FilterConfig["type"]; initial?: ColumnFilter;
  options: readonly FilterOption[]; apply: (filter: ColumnFilter) => void; close: () => void;
}) {
  const { locale } = useLocale();
  const t = translations[locale].admin;
  const operators: Operator[] = type === "select" ? ["eq"] : type === "number" ? ["eq", "gte", "lte", "between"] : ["contains", "eq"];
  const [operator, setOperator] = useState(initial?.operator ?? operators[0]);
  const [value, setValue] = useState(initial?.value ?? "");
  const [end, setEnd] = useState(initial?.to ?? "");
  const [invalid, setInvalid] = useState(false);
  return <form className="admin-form" onSubmit={(event) => {
    event.preventDefault();
    const from = value.trim(), to = end.trim();
    if (!from || (type === "number" && !Number.isSafeInteger(Number(from))) ||
        (operator === "between" && (!to || !Number.isSafeInteger(Number(to)) || Number(from) > Number(to)))) {
      setInvalid(true);
      return;
    }
    apply({ field, operator, value: from, ...(operator === "between" && { to }) });
  }}>
    {operators.length > 1 && <AppSelect label={t.operator} value={operator} options={operators.map((value) => ({ value, label: t[value] }))}
      onValueChange={(value) => { setOperator(value as Operator); setInvalid(false); }} />}
    {type === "select" ? <AppSelect label={label} value={value}
      options={options} onValueChange={(value) => { setValue(value); setInvalid(false); }} /> :
      <label>{t.filterValue}<input type={type} value={value} step={type === "number" ? 1 : undefined} required
        onChange={(event) => { setValue(event.target.value); setInvalid(false); }} /></label>}
    {operator === "between" && <label>{t.filterEnd}<input type="number" step={1} value={end} required
      onChange={(event) => { setEnd(event.target.value); setInvalid(false); }} /></label>}
    {invalid && <p role="alert">{t.invalidFilter}</p>}
    <div className="admin-save">
      <button type="button" className="app-link app-link--secondary" onClick={close}>{t.cancelEdit}</button>
      <button className="app-link app-link--primary" type="submit">{t.applyFilter}</button>
    </div>
  </form>;
}

export function readColumnFilters(raw: string | null, configs: Map<string, FilterConfig>) {
  if (!raw || raw.length > 3500) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(parsed)) return [];
  const filters: ColumnFilter[] = [];
  for (const row of parsed.slice(0, 8)) {
    if (!row || typeof row.field !== "string" || typeof row.value !== "string" ||
        !row.value.trim() || row.value.length > 120 || filters.some(({ field }) => field === row.field)) continue;
    const config = configs.get(row.field);
    if (!config) continue;
    const allowed = config.type === "number" ? ["eq", "gte", "lte", "between"] : config.type === "select" ? ["eq"] : ["eq", "contains"];
    if (!allowed.includes(row.operator)) continue;
    if (config.type === "number" && !Number.isSafeInteger(Number(row.value))) continue;
    if (row.operator === "between" && (typeof row.to !== "string" || !row.to.trim() ||
        row.to.length > 120 || !Number.isSafeInteger(Number(row.to)) || Number(row.to) < Number(row.value))) continue;
    filters.push({ field: row.field, operator: row.operator, value: row.value, ...(row.operator === "between" && { to: row.to }) });
  }
  return filters;
}
