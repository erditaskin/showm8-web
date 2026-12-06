import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs } from "radix-ui";
import { requestApi } from "../../lib/api/request";
import { useLocale } from "../../lib/i18n/locale";
import { correctionStates, moderationMemberStates } from "../../lib/data/social-preview";

import { ActionMenu, AppDrawer, AppForm, AppTable, useAdminCopy } from "./AdminWorkspace";

type Correction = { id: string; title: string; status: (typeof correctionStates)[number];
  description: string; current: string; proposed: string; evidence: string };
type Report = { id: string; subject: string; reason: string; resolved: boolean };
type Member = { id: string; username: string; state: (typeof moderationMemberStates)[number] };

export const AdminModeration = ({ section, onSectionChange }: { section: string; onSectionChange: (value: string) => void }) => {
  const t = useAdminCopy();
  const { socialTr: copy } = useLocale();
  const [editing, setEditing] = useState<{ title: string; path: string; name: string; controls: ReactNode }>();
  const client = useQueryClient();
  const close = () => setEditing(undefined);
  const radios = <Value extends string>(name: string, values: readonly Value[], current: Value, labels: Record<Value, string>) =>
    <div className="admin-radio-list">{values.map((value) =>
      <label key={value}><input type="radio" name={name} value={value} defaultChecked={value === current} />{labels[value]}</label>)}</div>;
  return <>
    <h1>{copy.moderation}</h1>
    <Tabs.Root value={section} onValueChange={onSectionChange}>
      <Tabs.List className="admin-tabs" aria-label={copy.moderation}>
        <Tabs.Trigger value="corrections">{copy.catalogQueue}</Tabs.Trigger>
        <Tabs.Trigger value="reports">{copy.contentQueue}</Tabs.Trigger>
        <Tabs.Trigger value="members">{copy.memberModeration}</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="corrections" forceMount><AppTable<Correction> label={copy.catalogQueue} endpoint="moderation/corrections" enabled={section === "corrections"} id={(row) => row.id} columns={[
        { key: "title", label: t.title, cell: (row) => row.title, sort: true, filter: { type: "text" } },
        { key: "status", label: copy.memberState, cell: (row) => copy.correctionStatus[row.status],
          sort: true, filter: { type: "select", options: correctionStates.map((value) => ({ value, label: copy.correctionStatus[value] })) } },
        { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={row.title} actions={[[t.edit, () => setEditing({
          title: row.title, path: `corrections/${row.id}`, name: "status",
          controls: <><p>{row.description}</p><p>{copy.currentValue} · {row.current || "—"}</p>
            <p>{copy.proposedValue} · {row.proposed}</p>{row.evidence && <p>{row.evidence}</p>}
            {radios("status", correctionStates, row.status, copy.correctionStatus)}</>,
        })]]} /> },
      ]} /></Tabs.Content>
      <Tabs.Content value="reports" forceMount><AppTable<Report> label={copy.contentQueue} endpoint="moderation/reports" enabled={section === "reports"} id={(row) => row.id} columns={[
        { key: "title", label: t.title, cell: (row) => row.subject, sort: true, filter: { type: "text" } },
        { key: "status", label: copy.memberState, cell: (row) => row.resolved ? copy.closed : copy.pending,
          sort: true, filter: { type: "select", options: [{ value: "true", label: copy.closed }, { value: "false", label: copy.pending }] } },
        { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={row.subject} actions={[[t.edit, () => setEditing({
          title: row.subject, path: `reports/${row.id}`, name: "resolved", controls: <><p>{row.reason}</p>
            <label className="admin-radio-list"><input type="checkbox" name="resolved" defaultChecked={row.resolved} />{copy.closed}</label></>,
        })]]} /> },
      ]} /></Tabs.Content>
      <Tabs.Content value="members" forceMount><AppTable<Member> label={copy.memberModeration} endpoint="moderation/members" enabled={section === "members"} id={(row) => row.id} columns={[
        { key: "name", label: t.name, cell: (row) => row.username, sort: true, filter: { type: "text" } },
        { key: "state", label: copy.memberState, cell: (row) => copy.memberStates[row.state],
          sort: true, filter: { type: "select", options: moderationMemberStates.map((value) => ({ value, label: copy.memberStates[value] })) } },
        { key: "actions", label: t.actions, cell: (row) => <ActionMenu label={row.username} actions={[[t.edit, () => setEditing({
          title: row.username, path: `members/${row.id}`, name: "state", controls: radios("state", moderationMemberStates, row.state, copy.memberStates),
        })]]} /> },
      ]} /></Tabs.Content>
    </Tabs.Root>
    {editing && <AppDrawer title={editing.title} close={close}>
      <AppForm saved={close} save={async (data) => {
        await requestApi(`/moderation/${editing.path}`, "PATCH", {
          [editing.name]: editing.name === "resolved" ? data.has("resolved") : data.get(editing.name),
        });
        await client.invalidateQueries({ queryKey: ["admin", "tables", `moderation/${section}`] });
      }}>{editing.controls}</AppForm>
    </AppDrawer>}
  </>;
};
