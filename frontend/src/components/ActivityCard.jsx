import { useQuery } from "@tanstack/react-query";
import { FlameIcon } from "lucide-react";
import { activityApi } from "../api/activity";
import Spinner from "./Spinner";

const WEEKS = 26;
const DAY_MS = 24 * 60 * 60 * 1000;

// from quiet to busy: the least activities a day needs for each colour
const LEVELS = [
  { from: 6, className: "bg-primary" },
  { from: 3, className: "bg-secondary" },
  { from: 1, className: "bg-secondary/45" },
  { from: 0, className: "bg-black/6" },
];
const getColour = (count) => LEVELS.find(({ from }) => count >= from).className;

const formatDay = (date) =>
  new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** The days of the last half year, starting on a Monday. Each is { date, count }. */
function getCalendar(days, today) {
  const counts = new Map(days.map(({ date, count }) => [date, count]));
  const end = Date.parse(today);
  const weekday = (new Date(end).getUTCDay() + 6) % 7; // Monday is 0
  const length = (WEEKS - 1) * 7 + weekday + 1;

  return Array.from({ length }, (_, i) => {
    const date = new Date(end - (length - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
}

function Counter({ value, label }) {
  return (
    <div>
      <div className="ui-stat">{value}</div>
      <div className="text-sm text-black/75">{label}</div>
    </div>
  );
}

export default function ActivityCard() {
  const { data, isPending, isError } = useQuery({ queryKey: ["activity"], queryFn: activityApi.getStats });

  if (isError) return null; // the rest of the dashboard does not need it

  const calendar = data ? getCalendar(data.days, data.today) : [];
  const activeDays = calendar.filter(({ count }) => count > 0).length;

  return (
    <section className="ui-card p-6 mt-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="size-10 bg-primary rounded-full flex items-center justify-center">
          <FlameIcon className="size-5 text-white" />
        </div>
        <h2 className="ui-card-title">Your Activity</h2>
      </div>

      {isPending ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="grid grid-cols-2 gap-x-10 gap-y-6">
            <Counter value={data.currentStreak} label="Day streak" />
            <Counter value={data.bestStreak} label="Best streak" />
            <Counter value={data.problemsSolved} label="Problems solved" />
            <Counter value={data.liveInterviews + data.mockInterviews} label="Interviews" />
          </div>

          <div className="min-w-0 lg:max-w-2xl lg:w-full lg:justify-self-end">
            <div
              role="img"
              aria-label={`Active on ${plural(activeDays, "day")} in the last ${WEEKS} weeks`}
              className="grid grid-flow-col grid-rows-7 gap-[3px] sm:gap-1"
              style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
            >
              {calendar.map(({ date, count }) => (
                <span
                  key={date}
                  title={`${formatDay(date)}: ${count === 0 ? "nothing yet" : count === 1 ? "1 activity" : `${count} activities`}`}
                  className={`aspect-square rounded-[2px] ${getColour(count)}`}
                />
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-2 mt-3 text-xs text-black/75">
              <span>
                {activeDays === 0
                  ? "Run some code or do a mock interview to start your streak."
                  : `${plural(activeDays, "active day")} in the last 6 months`}
              </span>
              <span className="flex items-center gap-1" aria-hidden="true">
                Less
                {LEVELS.toReversed().map(({ className }) => (
                  <span key={className} className={`size-2.5 rounded-[2px] ${className}`} />
                ))}
                More
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
