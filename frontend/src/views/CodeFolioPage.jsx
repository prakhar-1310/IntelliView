"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Settings, TrendingUp } from "lucide-react";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import CodeFolioCard from "../components/CodeFolio/CodeFolioCard";
import CodeFolioContests from "../components/CodeFolio/CodeFolioContests";
import CodeFolioProblems from "../components/CodeFolio/CodeFolioProblems";
import CodeFolioProfile from "../components/CodeFolio/CodeFolioProfile";
import CodeFolioStats from "../components/CodeFolio/CodeFolioStats";
import CompetitiveProgramming from "../components/CodeFolio/CompetitiveProgramming";
import ContestRankings from "../components/CodeFolio/ContestRankings";
import UsernameSetupModal from "../components/CodeFolio/UsernameSetupModal";
import { useCodeFolio } from "../hooks/useCodeFolio";

/** Adds up the platforms. A day spent on both is still one active day. */
function getTotals({ leetcode, codeforces }) {
  const leetcodeDates = new Set(leetcode?.activeDates);
  const sharedDays = codeforces?.activeDates.filter((date) => leetcodeDates.has(date)).length || 0;

  return {
    questions: (leetcode?.problemsSolved || 0) + (codeforces?.problemsSolved || 0),
    activeDays: (leetcode?.activeDays || 0) + (codeforces?.activeDays || 0) - sharedDays,
    contests: (leetcode?.contests || 0) + (codeforces?.contests || 0),
  };
}

function CodeFolioPage() {
  const { user } = useUser();
  const { usernames, stats, isLoading, saveUsernames } = useCodeFolio();
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showCard, setShowCard] = useState(false);

  const { leetcode, codeforces } = stats ?? {};
  const hasStats = Boolean(leetcode || codeforces);
  const hasUsernames = Boolean(usernames?.leetcode || usernames?.codeforces);

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-96">
          <Spinner label="Fetching your coding statistics..." />
        </div>
      );
    }

    if (!hasStats) {
      return (
        <div className="ui-card max-w-2xl mx-auto p-10 text-center">
          <h2 className="text-2xl font-light text-primary mb-3">
            {hasUsernames ? "Unable to Load Data" : "Welcome to CodeFolio"}
          </h2>
          <p className="text-black/60 font-light mb-8">
            {hasUsernames
              ? "We couldn't fetch your data from the coding platforms. Please check your usernames or try again later."
              : "Set up your coding platform usernames to start tracking your progress across LeetCode and Codeforces."}
          </p>
          <button onClick={() => setShowSetupModal(true)} className="ui-btn ui-btn-primary">
            <Settings className="size-4" />
            {hasUsernames ? "Update Settings" : "Setup Usernames"}
          </button>
        </div>
      );
    }

    const totals = getTotals(stats);
    return (
      <>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <CodeFolioProfile user={user} usernames={usernames} onOpenCard={() => setShowCard(true)} />

          <div className="lg:col-span-3 grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="space-y-6">
              {leetcode && <CodeFolioStats totals={totals} />}
              {leetcode && <CodeFolioProblems leetcode={leetcode} />}
              {codeforces && <CompetitiveProgramming problemsSolved={codeforces.problemsSolved} />}
            </div>
            <div className="space-y-6">
              <CodeFolioContests total={totals.contests} leetcode={leetcode} codeforces={codeforces} />
              <ContestRankings leetcode={leetcode} codeforces={codeforces} />
            </div>
          </div>
        </div>

        {showCard && (
          <CodeFolioCard
            onClose={() => setShowCard(false)}
            user={user}
            usernames={usernames}
            totals={totals}
            leetcode={leetcode}
            codeforces={codeforces}
          />
        )}
      </>
    );
  };

  return (
    <PageLayout
      icon={<TrendingUp className="size-6" />}
      title="CodeFolio"
      subtitle="Your unified coding progress dashboard"
      actions={
        hasStats && (
          <button onClick={() => setShowSetupModal(true)} className="ui-btn ui-btn-outline">
            <Settings className="size-4" />
            Settings
          </button>
        )
      }
    >
      {renderContent()}

      {showSetupModal && (
        <UsernameSetupModal
          onClose={() => setShowSetupModal(false)}
          onSave={saveUsernames}
          existingUsernames={usernames}
        />
      )}
    </PageLayout>
  );
}

export default CodeFolioPage;
