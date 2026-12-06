import { localizedHref } from "../../lib/i18n/paths";
import { useExtras } from "../../lib/i18n/extras";
import { requestApi } from "../../lib/api/request";
import { submitCredentials, useBootstrap } from "../../lib/api/bootstrap";
import { LanguageControl } from "../../lib/layout/LanguageControl";
import { useLocale } from "../../lib/i18n/locale";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { setPreviewSession } from "../../lib/bootstrap/useSession";
import {
  profilePreview,
  profileSchema,
  usernameSchema,
} from "../../lib/data/social-preview";
import { usePreviewState } from "../../lib/data/usePreviewState";
import { shows } from "../../lib/data/catalog";
import { AppLink } from "../../lib/ui/AppLink";

export type AccountMode =
  "signIn" | "register" | "forgotPassword" | "resetPassword";

const artwork = [shows[1], shows[0], shows[3]];

const PasswordField = ({
  label,
  name,
  autoComplete,
}: {
  label: string;
  name: string;
  autoComplete: string;
}) => {
  const { socialTr: t, locale } = useLocale();
  const [visible, setVisible] = useState(false);
  return (
    <div className="account-field">
      <label htmlFor={`account-${name}`}>{label}</label>
      <div className="account-input">
        <LockKeyhole size={17} aria-hidden="true" />
        <input
          id={`account-${name}`}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          minLength={8}
        />
        <button
          type="button"
          aria-label={visible ? t.hidePassword : t.showPassword}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? (
            <EyeOff size={19} aria-hidden="true" />
          ) : (
            <Eye size={19} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
};

export const Account = ({ mode }: { mode: AccountMode }) => {
  const copy = useExtras();
  const { socialTr: t, locale } = useLocale();
  const { enabled } = useBootstrap();
  const [pending, setPending] = useState(false);
  const [, updateProfile] = usePreviewState(
    "profile",
    profileSchema,
    profilePreview,
  );
  const [feedback, setFeedback] = useState<{
    message: string;
    error?: boolean;
  }>();
  const needsEmail = mode !== "resetPassword";
  const needsPassword = mode !== "forgotPassword";
  const needsConfirmation = mode === "register" || mode === "resetPassword";
  const continuePreview = () => {
    setPreviewSession(true);
    window.location.assign(localizedHref("/profile", locale));
  };

  return (
    <div className="account-page">
      <section className="account-art">
        <div className="account-art-posters" aria-hidden="true">
          {artwork.map((show) => (
            <img
              key={show.slug}
              src={show.poster}
              alt=""
              width="200"
              height="300"
            />
          ))}
        </div>
        <div className="account-art-copy">
          <p>{t.accountArtworkTitle}</p>
          <span>{t.accountArtworkBody}</span>
        </div>
      </section>
      <section className="account-panel" aria-labelledby="account-heading">
        <div className="account-panel-inner">
          <header className="account-intro">
            <h1 id="account-heading">{t[mode]}</h1>
            <p>{t.accountIntro[mode]}</p>
          </header>
          <form
            method="post"
            className="account-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              if (
                needsConfirmation &&
                form.get("password") !== form.get("confirmation")
              ) {
                setFeedback({ message: t.passwordMismatch, error: true });
                return;
              }
              if (enabled && (mode === "register" || mode === "signIn")) {
                if (pending) return;
                setPending(true);
                setFeedback(undefined);
                void (async () => {
                  try {
                    const result = await submitCredentials(mode, form);
                    if (result === "ok") {
                      const next = new URLSearchParams(window.location.search).get("next");
                      const destination = new URL(next?.startsWith("/") ? next : "/profile", window.location.origin);
                      window.location.assign(localizedHref(destination.origin === window.location.origin ? destination.pathname + destination.search + destination.hash : "/profile", locale));
                    }
                    else setFeedback({ message: t.apiAccountFeedback[result], error: true });
                  } catch {
                    setFeedback({ message: t.apiAccountFeedback.unavailable, error: true });
                  } finally {
                    setPending(false);
                  }
                })();
                return;
              }
              if (enabled && (mode === "forgotPassword" || mode === "resetPassword")) {
                if (pending) return;
                const resetForm = event.currentTarget;
                setPending(true);
                setFeedback(undefined);
                const request = mode === "forgotPassword"
                  ? requestApi("/password-resets", "POST", { email: String(form.get("email") ?? "").trim() })
                  : requestApi("/password-resets/confirm", "POST", {
                      token: new URLSearchParams(window.location.search).get("token") ?? "",
                      password: String(form.get("password") ?? ""),
                    });
                void request.then(() => {
                  if (mode === "resetPassword") resetForm.reset();
                  setFeedback({ message: mode === "forgotPassword" ? copy.resetEmailQueued : copy.resetComplete });
                }).catch(() => setFeedback({
                  message: mode === "resetPassword" ? t.invalidReset : t.apiAccountFeedback.unavailable, error: true,
                })).finally(() => setPending(false));
                return;
              }
              if (mode === "forgotPassword")
                setFeedback({ message: t.resetRequested });
              else if (mode === "resetPassword") {
                event.currentTarget.reset();
                setFeedback({ message: t.passwordUpdated });
              } else {
                if (mode === "register") {
                  const username = usernameSchema.safeParse(
                    form.get("username"),
                  );
                  if (!username.success) return;
                  updateProfile((previous) => ({
                    ...previous,
                    username: username.data,
                  }));
                }
                continuePreview();
              }
            }}
          >
            {mode === "register" && (
              <div className="account-field">
                <label htmlFor="account-username">{t.username}</label>
                <div className="account-input">
                  <UserRound size={17} aria-hidden="true" />
                  <input
                    id="account-username"
                    name="username"
                    autoComplete="username"
                    pattern="[A-Za-z0-9_.]{3,32}"
                    required
                    minLength={3}
                    maxLength={32}
                  />
                </div>
              </div>
            )}
            {needsEmail && (
              <div className="account-field">
                <label htmlFor="account-email">{t.email}</label>
                <div className="account-input">
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="account-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
            )}
            {needsPassword && (
              <PasswordField
                label={t.password}
                name="password"
                autoComplete={
                  needsConfirmation ? "new-password" : "current-password"
                }
              />
            )}
            {mode === "signIn" && (
              <AppLink
                href="/forgot-password"
                className="account-inline-link account-forgot"
              >
                {t.forgotPassword}
              </AppLink>
            )}
            {needsConfirmation && (
              <PasswordField
                label={t.confirmPassword}
                name="confirmation"
                autoComplete="new-password"
              />
            )}
            {mode === "register" && (
              <label className="account-check">
                <input name="acceptTerms" type="checkbox" required />
                {t.acceptTerms}
              </label>
            )}
            {feedback && (
              <p
                className="account-feedback"
                data-error={feedback.error || undefined}
                role="status"
              >
                {feedback.message}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="app-link app-link--primary account-submit"
            >
              {mode === "forgotPassword"
                ? t.sendReset
                : mode === "resetPassword"
                  ? t.save
                  : t[mode]}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
          <div className="account-links">
            {mode === "register" && <span>{t.existingAccount}</span>}
            {mode === "signIn" ? (
              <>
                <span>{t.newAccount}</span>
                <AppLink href="/register" className="account-inline-link">
                  {t.register}
                </AppLink>
              </>
            ) : (
              <AppLink href="/login" className="account-inline-link">
                {t.signIn}
              </AppLink>
            )}
          </div>
          {!enabled && mode === "forgotPassword" && feedback && (
            <AppLink href="/reset-password" variant="secondary">
              {t.previewReset}
            </AppLink>
          )}
          {mode === "signIn" && !enabled && import.meta.env.DEV && (
            <button className="mock-text-button" type="button" onClick={continuePreview}>
              {t.useSample}
            </button>
          )}
          <LanguageControl />
        </div>
      </section>
    </div>
  );
};
