"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarIcon, ExternalLinkIcon, TrophyIcon } from "lucide-react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

async function fetchUpcomingContests() {
  const response = await fetch("https://codeforces.com/api/contest.list");
  const data = await response.json();
  if (data.status !== "OK") throw new Error(data.comment);
  return data.result.filter((contest) => contest.phase === "BEFORE").slice(0, 15);
}

function ContestCard({ contest }) {
  return (
    <div className="ui-card p-6 flex flex-col hover:border-primary/30 hover:shadow-md transition-all">
      <h2 className="text-lg font-normal text-primary mb-4">{contest.name}</h2>
      <div className="space-y-2 text-sm text-black/60">
        <div className="flex items-center gap-2">
          <CalendarIcon className="size-4 text-secondary" />
          <span>{dateFormat.format(new Date(contest.startTimeSeconds * 1000))}</span>
        </div>
        <div className="flex items-center gap-2">
          <TrophyIcon className="size-4 text-secondary" />
          <span>Duration: {Math.round(contest.durationSeconds / 60)} minutes</span>
        </div>
      </div>
      <div className="mt-auto pt-6 flex justify-end">
        <a
          href={`https://codeforces.com/contests/${contest.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="ui-btn ui-btn-primary"
        >
          View Contest
          <ExternalLinkIcon className="size-4" />
        </a>
      </div>
    </div>
  );
}

function ContestsPage() {
  const { data: contests, isPending } = useQuery({
    queryKey: ["contests"],
    queryFn: fetchUpcomingContests,
  });

  return (
    <PageLayout
      icon={<TrophyIcon className="size-6" />}
      title="Upcoming Contests"
      subtitle="Discover and participate in coding contests from top platforms"
    >
      {isPending ? (
        <div className="flex items-center justify-center min-h-96">
          <Spinner label="Fetching upcoming contests..." />
        </div>
      ) : contests?.length > 0 ? (
        <>
          <h2 className="text-2xl font-light text-primary mb-6 flex items-center gap-4">
            <div className="h-[2px] w-12 bg-secondary" />
            Upcoming Codeforces Contests
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contests.map((contest) => (
              <ContestCard key={contest.id} contest={contest} />
            ))}
          </div>
        </>
      ) : (
        <p className="ui-card p-8 text-black/50 text-center font-light">
          {contests
            ? "There are no upcoming contests right now."
            : "Unable to fetch contests at this moment. Please try again later."}
        </p>
      )}
    </PageLayout>
  );
}

export default ContestsPage;
