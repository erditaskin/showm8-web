import { useQuery } from "@tanstack/react-query";
import { showFromWire, useBootstrap } from "../../lib/api/bootstrap";
import { requestApi } from "../../lib/api/request";
import { useState } from "react";
import { z } from "zod";
import { useLocale } from "../../lib/i18n/locale";
import { useExtras } from "../../lib/i18n/extras";
import { discoverAdditions, shows } from "../../lib/data/catalog";
import {
  correctionKinds,
  correctionsPreview,
  correctionsSchema,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { AppLink } from "../../lib/ui/AppLink";
import { AppSelect } from "../../lib/ui/AppSelect";
import { PreviewHeading } from "../../lib/ui/PreviewHeading";

export const correctionCatalog = [...shows, ...discoverAdditions];
export const correctionTitle = (id: string) =>
  correctionCatalog.find((item) => item.slug === id)?.title ?? id;
const schema = z.object({
  show: z.string(),
  kind: z.enum(correctionKinds),
  current: z.string(),
  proposed: z.string(),
  description: z.string(),
  evidence: z.string(),
});
type Draft = z.infer<typeof schema>;
const initial: Draft = {
  show: "none",
  kind: "show",
  current: "",
  proposed: "",
  description: "",
  evidence: "",
};

export const Corrections = ({ show }: { show: string | null }) => {
  const { socialTr: t } = useLocale();
  const copy = useExtras();
  const [preview, update] = usePreviewState(
    "corrections",
    correctionsSchema,
    correctionsPreview,
  );
  const [savedDraft, saveDraft] = usePreviewState(
    "correction-draft",
    schema,
    initial,
  );
  const [edits, setEdits] = useState<Partial<Draft>>({});
  const [message, setMessage] = useState("");
  const { enabled, viewer, catalog } = useBootstrap();
  const source = enabled ? (catalog ?? []).map((show) => showFromWire(show)) : correctionCatalog;
  const remote = useQuery({
    queryKey: ["corrections", viewer?.id],
    queryFn: async () => correctionsSchema.parse(await requestApi("/me/corrections")),
    enabled: enabled && !!viewer,
  });
  const entries = enabled ? remote.data ?? [] : preview;
  const initialShow = source.find(
    (item) => item.slug === show,
  )?.slug;
  const draft = {
    ...(initialShow && initialShow !== savedDraft.show
      ? { ...initial, show: initialShow }
      : savedDraft),
    ...edits,
  };
  const change = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setEdits((current) => ({ ...current, [key]: value }));
    setMessage("");
  };
  return (
    <section className="mock-page">
      <PreviewHeading title={t.corrections} />
      <div className="standard-detail-grid">
        <form
          method="post"
          className="surface mock-panel mock-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const trigger =
              event.nativeEvent instanceof SubmitEvent
                ? event.nativeEvent.submitter
                : null;
            if (trigger?.getAttribute("value") === "draft") {
              if (await saveDraft(() => draft) !== false) setMessage(copy.draftSaved);
              return;
            }
            if (
              draft.show === "none" ||
              !draft.proposed.trim() ||
              !draft.description.trim()
            )
              return;
            if (enabled) {
              try {
                await requestApi("/me/corrections", "POST", draft);
                await remote.refetch();
              } catch {
                setMessage(copy.requestFailed);
                return;
              }
            } else {
              const id = crypto.randomUUID();
              update((previous) => [{ ...draft, id, status: "pending" }, ...previous]);
            }
            saveDraft(() => initial);
            setEdits({ ...initial, show: initialShow ?? "none" });
            setMessage(enabled ? copy.correctionSaved : t.requestSaved);
          }}
        >
          <h2>{t.newCorrection}</h2>
          <AppSelect
            label={t.selectShow}
            value={draft.show}
            options={[
              { value: "none", label: t.pickShow },
              ...source.map((item) => ({
                value: item.slug,
                label: item.title,
              })),
            ]}
            onValueChange={(value) => change("show", value)}
          />
          <AppSelect
            label={t.correctionType}
            value={draft.kind}
            options={correctionKinds.map((value) => ({
              value,
              label: t.correctionTypes[value],
            }))}
            onValueChange={(value) => {
              const kind = correctionKinds.find((entry) => entry === value);
              if (kind) change("kind", kind);
            }}
          />
          <label>
            {t.currentValue}
            <input
              value={draft.current}
              onChange={(event) => change("current", event.target.value)}
              maxLength={160}
            />
          </label>
          <label>
            {t.proposedValue}
            <input
              value={draft.proposed}
              onChange={(event) => change("proposed", event.target.value)}
              required
              maxLength={160}
            />
          </label>
          <label>
            {t.description}
            <textarea
              value={draft.description}
              onChange={(event) => change("description", event.target.value)}
              rows={3}
              maxLength={500}
              required
            />
          </label>
          <label>
            {t.evidence}
            <input
              value={draft.evidence}
              onChange={(event) => change("evidence", event.target.value)}
              type="url"
              maxLength={300}
            />
          </label>
          <section className="correction-diff" aria-label={copy.changes}>
            <h3>{copy.changes}</h3>
            <del>{draft.current || "—"}</del>
            <ins>{draft.proposed || "—"}</ins>
          </section>
          <div className="mock-actions">
            <button
              type="submit"
              className="app-link app-link--primary"
              disabled={draft.show === "none"}
            >
              {t.send}
            </button>
            <button
              type="submit"
              value="draft"
              formNoValidate
              className="app-link app-link--secondary"
            >
              {copy.draft}
            </button>
          </div>
          {message && <p role="status">{message}</p>}
        </form>
        <section className="surface mock-panel">
          <h2>{t.catalogQueue}</h2>
          <ul className="mock-rows">
            {entries.map((item) => (
              <li key={item.id}>
                <strong>
                  {correctionTitle(item.show)} · {t.correctionTypes[item.kind]}
                </strong>
                <p>{item.proposed}</p>
                <small className="muted">
                  {t.correctionStatus[item.status]}
                </small>
              </li>
            ))}
          </ul>
          <AppLink href="/moderation" className="show-back">
            {t.moderation}
          </AppLink>
        </section>
      </div>
    </section>
  );
};
