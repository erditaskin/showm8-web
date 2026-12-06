import { localizedHref } from "../../../lib/i18n/paths";
import { useQuery } from "@tanstack/react-query";
import { requestApi } from "../../../lib/api/request";
import { z } from "zod";
import { apiStill, useBootstrap } from "../../../lib/api/bootstrap";
import { usePreviewState } from "../../../lib/data/usePreviewState";
import { useProfileActivity } from "../../../lib/data/useProfileActivity";
import { activityKey } from "../../../lib/data/profile-activity";
import { useLocale } from "../../../lib/i18n/locale";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, Circle, Star } from "lucide-react";
import type { Show } from "../../../lib/data/catalog";
import {
  episodeRatings,
  episodeReactions,
  episodeStill,
  type EpisodeRating,
  type EpisodeReaction,
} from "../../../lib/data/episode-preview";
import { seasonPath } from "../../../lib/router/routes";
import { AppLink } from "../../../lib/ui/AppLink";
import { Discussion } from "./Discussion";

type Feedback = { rating?: EpisodeRating; reaction?: EpisodeReaction };
type EpisodeDetailProps = {
  show: Show;
  season: number;
  episode: number;
  title: string;
  watched: boolean;
  onToggleWatched: () => void;
  watchedDate: string;
  maxWatchedDate: () => string;
  onChangeWatchedDate: (value: string) => void;
};

const formatPercent = (share: number) => `%${share}`;

const feedbackSchema: z.ZodType<Feedback> = z.object({
  rating: z.custom<Feedback["rating"]>((value) => episodeRatings.some((item) => item.score === value)).optional(),
  reaction: z.custom<Feedback["reaction"]>((value) => episodeReactions.some((item) => item.key === value)).optional(),
});

export const EpisodeDetail = ({
  show,
  season,
  episode,
  title,
  watched,
  onToggleWatched,
  watchedDate,
  maxWatchedDate,
  onChangeWatchedDate,
}: EpisodeDetailProps) => {
  const { tr, locale } = useLocale();
  const activity = useProfileActivity();
  const target = { slug: show.slug, season, episode };
  const bootstrap = useBootstrap();
  const { enabled, viewer } = bootstrap;
  const distribution = useQuery({
    queryKey: ["feedback-distribution", show.slug, season, episode],
    queryFn: () => requestApi<{ ratings: typeof episodeRatings; reactions: typeof episodeReactions }>(`/catalog/${show.slug}/episodes/${season}/${episode}/feedback`),
    enabled,
  });
  const ratings = enabled ? distribution.data?.ratings ?? episodeRatings.map((item) => ({ ...item, share: 0 })) : episodeRatings;
  const reactions = enabled ? distribution.data?.reactions ?? episodeReactions.map((item) => ({ ...item, share: 0 })) : episodeReactions;
  const [dateLimit, setDateLimit] = useState<string>();
  useEffect(() => {
    setDateLimit(maxWatchedDate());
  }, []);
  const [feedback, setFeedback] = usePreviewState(`feedback:${show.slug}:${season}:${episode}`, feedbackSchema, {});

  const updateFeedback = async (next: Feedback) => {
    if (enabled && !viewer) { window.location.assign(localizedHref("/login", locale)); return; }
    const date = new Date().toISOString();
    if (next.rating !== feedback.rating) {
      const id = activityKey("rating", target);
      if (next.rating)
        activity.record({
          kind: "rating",
          id,
          target,
          date,
          score: next.rating,
        });
      else activity.remove(id);
    }
    if (next.reaction !== feedback.reaction) {
      const id = activityKey("reaction", target);
      if (next.reaction)
        activity.record({
          kind: "reaction",
          id,
          target,
          date,
          reaction: next.reaction,
        });
      else activity.remove(id);
    }
    if (await setFeedback(() => next) !== false && enabled) await distribution.refetch();
  };

  const still = enabled ? apiStill(bootstrap, show.slug, season, episode) : episodeStill(show.slug, season, episode);
  const episodeCode = `S${String(season).padStart(2, "0")} | E${String(episode).padStart(2, "0")}`;

  return (
    <article className="episode-detail">
      <header
        className="episode-cover"
        style={{
          backgroundImage: `linear-gradient(0deg,#101517 0%,#10151766 58%,#10151755),url("${still ?? show.poster}")`,
        }}
      >
        <AppLink href={seasonPath(show.slug, season)} className="episode-back">
          <ChevronLeft size={17} aria-hidden="true" />
          {show.title}
        </AppLink>
        <div className="episode-cover-body">
          <div>
            <p>{episodeCode}</p>
            <h1>{title}</h1>
          </div>
          <button
            type="button"
            className="episode-watched"
            aria-pressed={watched}
            onClick={onToggleWatched}
          >
            {watched ? (
              <Check size={21} aria-hidden="true" />
            ) : (
              <Circle size={21} aria-hidden="true" />
            )}
            <span>{watched ? tr.watchedEpisode : tr.markWatched}</span>
          </button>
        </div>
      </header>
      <div className="episode-detail-grid">
        <div className="episode-feedback">
          {watched && (
            <label className="surface episode-watch-date">
              {tr.watchedDate}
              <input
                type="date"
                max={dateLimit}
                value={watchedDate}
                onChange={(event) =>
                  onChangeWatchedDate(event.currentTarget.value)
                }
              />
            </label>
          )}
          <section
            className="surface episode-feedback-card"
            aria-labelledby="episode-rating-heading"
          >
            <h2 id="episode-rating-heading">{tr.rateEpisode}</h2>
            <p className="muted episode-demo-label">{tr.exampleVotes}</p>
            <div
              className="episode-rating-options"
              role="group"
              aria-labelledby="episode-rating-heading"
            >
              {ratings?.map(({ score, key, share }) => (
                <button
                  key={key}
                  type="button"
                  className="episode-rating-option"
                  aria-label={`${tr.episodeRatings[key]} · ${score}/10`}
                  aria-pressed={feedback.rating === score}
                  onClick={() =>
                    updateFeedback({
                      ...feedback,
                      rating: feedback.rating === score ? undefined : score,
                    })
                  }
                >
                  <span
                    className="episode-rating-star"
                    data-filled={Boolean(
                      feedback.rating && score <= feedback.rating,
                    )}
                  >
                    <Star size={25} aria-hidden="true" />
                  </span>
                  <span>{tr.episodeRatings[key]}</span>
                  <small>{formatPercent(share)}</small>
                </button>
              ))}
            </div>
          </section>
          <section
            className="surface episode-feedback-card"
            aria-labelledby="episode-reaction-heading"
          >
            <h2 id="episode-reaction-heading">{tr.episodeReactionsTitle}</h2>
            <div
              className="episode-reaction-options"
              role="group"
              aria-labelledby="episode-reaction-heading"
            >
              {reactions?.map(({ emoji, key, share }) => (
                <button
                  key={key}
                  type="button"
                  className="episode-reaction-option"
                  aria-label={tr.episodeReactions[key]}
                  aria-pressed={feedback.reaction === key}
                  onClick={() =>
                    updateFeedback({
                      ...feedback,
                      reaction: feedback.reaction === key ? undefined : key,
                    })
                  }
                >
                  <span className="episode-reaction-emoji" aria-hidden="true">
                    {emoji}
                  </span>
                  <span>{tr.episodeReactions[key]}</span>
                  <small>{formatPercent(share)}</small>
                </button>
              ))}
            </div>
          </section>
        </div>
        <Discussion target={target} episode />
      </div>
    </article>
  );
};
