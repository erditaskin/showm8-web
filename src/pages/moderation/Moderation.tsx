import { useQuery } from "@tanstack/react-query";
import { useBootstrap } from "../../lib/api/bootstrap";
import { requestApi } from "../../lib/api/request";
import { useExtras } from "../../lib/i18n/extras";
import { useLocale } from "../../lib/i18n/locale";
import {
  correctionStates,
  correctionsPreview,
  correctionsSchema,
  reportsPreview,
  reportsSchema,
  people,
  moderationMemberStates,
  moderatedMembersSchema,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppSelect } from "../../lib/ui/AppSelect";
import { AppLink } from "../../lib/ui/AppLink";
import { PreviewHeading } from "../../lib/ui/PreviewHeading";
import { correctionTitle } from "./Corrections";

export const Moderation = ({ queue }: { queue: string | null }) => {
  const { socialTr: t } = useLocale();
  const [previewCorrections, updateCorrections] = usePreviewState(
    "corrections",
    correctionsSchema,
    correctionsPreview,
  );
  const [previewReports, updateReports] = usePreviewState(
    "reports",
    reportsSchema,
    reportsPreview,
  );
  const [previewMembers, updateMembers] = usePreviewState(
    "moderated-members",
    moderatedMembersSchema,
    {},
  );
  const { enabled, viewer } = useBootstrap();
  const copy = useExtras();
  const remote = useQuery({
    queryKey: ["moderation", viewer?.id],
    queryFn: async () => {
      const data = await requestApi<{ corrections: unknown; reports: unknown; members: { id: string; username: string; state: (typeof moderationMemberStates)[number] }[] }>("/moderation");
      return { corrections: correctionsSchema.parse(data.corrections), reports: reportsSchema.parse(data.reports), members: data.members };
    },
    enabled: enabled && !!viewer?.moderator,
  });
  const corrections = enabled ? remote.data?.corrections ?? [] : previewCorrections;
  const reports = enabled ? remote.data?.reports ?? [] : previewReports;
  const save = async (path: string, body: unknown) => {
    try {
      await requestApi(`/moderation/${path}`, "PATCH", body);
      await remote.refetch();
    } catch {
      window.dispatchEvent(new Event("showm8-save-failed"));
    }
  };
  if (enabled && !viewer?.moderator) return <section className="surface mock-panel"><h1>{t.moderation}</h1><p>{copy.accessRestricted}</p></section>;
  const members = enabled ? remote.data?.members ?? [] : people.map((person) => ({ id: person.id, username: person.name, state: previewMembers[person.id] ?? "active" }));
  const tabs = [
    { id: "catalog", title: t.catalogQueue, count: corrections.length },
    {
      id: "reports",
      title: t.contentQueue,
      count: reports.filter((item) => !item.resolved).length,
    },
    { id: "members", title: t.memberModeration, count: members.length },
  ];
  const active = tabs.find((tab) => tab.id === queue)?.id ?? "catalog";
  return (
    <section className="mock-page">
      <PreviewHeading title={t.moderation} />
      <section className="surface people-panel">
        <nav className="people-tabs compact-tabs" aria-label={t.moderation}>
          {tabs.map((tab) => (
            <AppLink
              key={tab.id}
              href={
                tab.id === "catalog"
                  ? "/moderation"
                  : `/moderation?queue=${tab.id}`
              }
              aria-current={active === tab.id ? "page" : undefined}
            >
              {tab.title}
              <small>{tab.count}</small>
            </AppLink>
          ))}
        </nav>
        {active === "catalog" && (
          <section className="mock-panel">
            <h2>{t.catalogQueue}</h2>
            <ul className="mock-rows">
              {corrections.map((item) => (
                <li key={item.id}>
                  <strong>
                    {correctionTitle(item.show)} ·{" "}
                    {t.correctionTypes[item.kind]}
                  </strong>
                  <dl className="mock-review">
                    <dt>{t.currentValue}</dt>
                    <dd>{item.current || "—"}</dd>
                    <dt>{t.proposedValue}</dt>
                    <dd>{item.proposed}</dd>
                  </dl>
                  <p>{item.description}</p>
                  {item.evidence && <p className="muted">{item.evidence}</p>}
                  <AppSelect
                    label={t.catalogQueue}
                    value={item.status}
                    options={correctionStates.map((value) => ({
                      value,
                      label: t.correctionStatus[value],
                    }))}
                    onValueChange={(value) => {
                      const status = correctionStates.find(
                        (entry) => entry === value,
                      );
                      if (status && enabled) void save(`corrections/${item.id}`, { status });
                      else if (status)
                        updateCorrections((previous) =>
                          previous.map((entry) =>
                            entry.id === item.id ? { ...entry, status } : entry,
                          ),
                        );
                    }}
                  />
                </li>
              ))}
            </ul>
            <AppLink href="/catalog-corrections" className="show-back">
              {t.corrections}
            </AppLink>
          </section>
        )}
        {active === "reports" && (
          <section className="mock-panel">
            <h2>{t.contentQueue}</h2>
            <ul className="mock-rows">
              {reports.map((item) => (
                <li key={item.id}>
                  <strong>{item.subject}</strong>
                  <p>{item.reason}</p>
                  <small className="muted">
                    {item.resolved ? t.closed : t.pending}
                  </small>
                  <button
                    type="button"
                    className="app-link app-link--secondary"
                    onClick={() =>
                      enabled ? void save(`reports/${item.id}`, { resolved: !item.resolved }) : updateReports((previous) =>
                        previous.map((entry) =>
                          entry.id === item.id
                            ? { ...entry, resolved: !entry.resolved }
                            : entry,
                        ),
                      )
                    }
                  >
                    {item.resolved ? t.reopenReport : t.closeReport}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {active === "members" && (
          <section className="mock-panel">
            <h2>{t.memberModeration}</h2>
            <ul className="mock-columns mock-rows moderation-members">
              {members.map((member) => (
                <li key={member.id}>
                  <AppLink href={`/members/${enabled ? member.username : member.id}`} className="show-back">
                    {member.username}
                  </AppLink>
                  <AppSelect
                    label={`${t.memberState} · ${member.username}`}
                    value={member.state}
                    options={moderationMemberStates.map((value) => ({
                      value,
                      label: t.memberStates[value],
                    }))}
                    onValueChange={(value) => {
                      const next = moderationMemberStates.find(
                        (state) => state === value,
                      );
                      if (next && enabled) void save(`members/${member.id}`, { state: next });
                      else if (next)
                        updateMembers((previous) => ({
                          ...previous,
                          [member.id]: next,
                        }));
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </section>
  );
};
