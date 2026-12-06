import { calendarPreviewDate } from "../../lib/data/calendar-preview";

export const views = ["day", "week", "month"] as const;
export type CalendarView = (typeof views)[number];

const fromKey = (value: string) => new Date(`${value}T00:00:00Z`);
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
export const addDays = (date: Date, count: number) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + count);
  return next;
};
const mondayOffset = (date: Date) => (date.getUTCDay() + 6) % 7;
const shiftMonth = (date: Date, count: number) => {
  const next = new Date(date);
  next.setUTCDate(1);
  next.setUTCMonth(next.getUTCMonth() + count);
  return next;
};

export const resolveDate = (value: string | null, fallback = calendarPreviewDate) => {
  if (value && /^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/u.test(value)) {
    const date = fromKey(value);
    if (!Number.isNaN(date.getTime()) && dateKey(date) === value) return date;
  }
  return fromKey(fallback);
};

export const resolveView = (value: string | null): CalendarView =>
  views.find((view) => view === value) ?? "week";

export const calendarRange = (date: Date, view: CalendarView) => {
  if (view === "month") {
    const start = shiftMonth(date, 0);
    const end = shiftMonth(date, 1);
    const padStart = mondayOffset(start);
    const days = addDays(end, -1).getUTCDate();
    return {
      start,
      end,
      previous: shiftMonth(start, -1),
      next: end,
      grid: Array.from(
        { length: Math.ceil((padStart + days) / 7) * 7 },
        (_, index) =>
          index < padStart || index >= padStart + days
            ? null
            : addDays(start, index - padStart),
      ),
    };
  }

  const length = view === "day" ? 1 : 7;
  const start = view === "day" ? date : addDays(date, -mondayOffset(date));
  return {
    start,
    end: addDays(start, length),
    previous: addDays(date, -length),
    next: addDays(date, length),
  };
};

export const calendarLabels = (locale: "tr" | "en") => {
  const tag = locale === "tr" ? "tr-TR" : "en-GB";
  const dayFormat = new Intl.DateTimeFormat(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  const monthFormat = new Intl.DateTimeFormat(tag, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const rangeFormat = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const weekdayFormat = new Intl.DateTimeFormat(tag, {
    weekday: "short",
    timeZone: "UTC",
  });
  return {
    dayLabel: (date: Date) => dayFormat.format(date),
    weekdayLabels: Array.from({ length: 7 }, (_, index) =>
      weekdayFormat.format(addDays(fromKey("2026-12-07"), index)),
    ),
    rangeLabel: (view: CalendarView, start: Date, end: Date) => {
      if (view === "day") return rangeFormat.format(start);
      if (view === "month") return monthFormat.format(start);
      return rangeFormat
        .formatRange(start, addDays(end, -1))
        .replace(/\s+/gu, " ");
    },
  };
};
