"use client";

import { useState, useEffect } from "react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import { ExternalLinkIcon, CalendarIcon, TrophyIcon } from "lucide-react";

function ContestsPage() {
  const [codeforceContests, setCodeforceContests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch Codeforces contests
  const fetchCodeforcesContests = async () => {
    try {
      const response = await fetch("https://codeforces.com/api/contest.list");
      const data = await response.json();
      if (data.status === "OK") {
        // Filter upcoming contests
        const upcoming = data.result
          .filter((contest) => contest.phase === "BEFORE")
          .slice(0, 15)
          .map((contest) => ({
            id: contest.id,
            name: contest.name,
            startTime: new Date(contest.startTimeSeconds * 1000),
            durationMinutes: contest.durationSeconds / 60,
            link: `https://codeforces.com/contests/${contest.id}`,
            platform: "Codeforces",
          }));
        return upcoming;
      }
    } catch (error) {
      console.error("Codeforces API error:", error);
    }
    return [];
  };

  // Load all contests on mount
  useEffect(() => {
    const loadContests = async () => {
      setLoading(true);
      const codeforces = await fetchCodeforcesContests();
      setCodeforceContests(codeforces);
      setLoading(false);
    };
    loadContests();
  }, []);

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const ContestCard = ({ contest }) => (
    <div className="ui-card p-6 flex flex-col hover:border-primary/30 hover:shadow-md transition-all">
      <h2 className="text-lg font-normal text-primary mb-4">{contest.name}</h2>
      <div className="space-y-2 text-sm text-black/60">
        <div className="flex items-center gap-2">
          <CalendarIcon className="size-4 text-[#d4af37]" />
          <span>{formatDate(contest.startTime)}</span>
        </div>
        <div className="flex items-center gap-2">
          <TrophyIcon className="size-4 text-[#d4af37]" />
          <span>Duration: {Math.round(contest.durationMinutes)} minutes</span>
        </div>
      </div>
      <div className="mt-auto pt-6 flex justify-end">
        <a
          href={contest.link}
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

  const ContestSection = ({ title, contests }) => (
    <div className="mb-8">
      <h2 className="text-2xl font-light text-primary mb-6 flex items-center gap-4">
        <div className="h-[2px] w-12 bg-[#d4af37]"></div>
        {title}
      </h2>
      {contests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {contests.map((contest) => (
            <ContestCard key={contest.id} contest={contest} />
          ))}
        </div>
      ) : (
        <div className="ui-card p-8">
          <p className="text-black/50 text-center font-light">No upcoming contests available</p>
        </div>
      )}
    </div>
  );

  return (
    <PageLayout
      icon={<TrophyIcon className="size-6" />}
      title="Upcoming Contests"
      subtitle="Discover and participate in coding contests from top platforms"
    >
        {loading ? (
          <div className="flex items-center justify-center min-h-96">
            <Spinner label="Fetching upcoming contests..." />
          </div>
        ) : codeforceContests.length > 0 ? (
          <ContestSection
            title="Upcoming Codeforces Contests"
            contests={codeforceContests}
          />
        ) : (
          <div className="ui-card p-8">
            <p className="text-black/50 text-center font-light">
              Unable to fetch contests at this moment. Please try again later.
            </p>
          </div>
        )}
    </PageLayout>
  );
}

export default ContestsPage;
