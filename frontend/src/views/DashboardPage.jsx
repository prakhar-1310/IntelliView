"use client";

import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { useActiveSessionCount, useCreateSession, useMyActiveSessions, useMyRecentSessions } from "../hooks/useSessions";

import Navbar from "../components/Navbar";
import WelcomeSection from "../components/WelcomeSection";
import StatsCards from "../components/StatsCard";
import ActiveSessions from "../components/ActiveSessions";
import ActivityCard from "../components/ActivityCard";
import RecentSessions from "../components/RecentSessions";
import CreateSessionModal from "../components/CreateSessionsModal";
import OngoingSession from "../components/OngoingSession";

function DashboardPage() {
  const router = useRouter();
  const { user } = useUser();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomConfig, setRoomConfig] = useState({ problemId: "", problem: "" });

  const createSessionMutation = useCreateSession();

  const { data: activeSessionsData, isLoading: loadingActiveSessions } = useActiveSessionCount();
  const { data: myActiveSessionsData } = useMyActiveSessions();
  const { data: recentSessionsData, isLoading: loadingRecentSessions } = useMyRecentSessions();

  const handleCreateRoom = () => {
    if (!roomConfig.problemId) return;

    createSessionMutation.mutate(
      { problemId: roomConfig.problemId },
      {
        onSuccess: (data) => {
          setShowCreateModal(false);
          router.push(`/session/${data.session._id}`);
        },
      }
    );
  };

  const activeSessionsCount = activeSessionsData?.count || 0;
  const myActiveSessions = myActiveSessionsData?.sessions || [];
  const recentSessions = recentSessionsData?.sessions || [];
  
  // Hosting is limited to one session at a time; taking part in others does not count
  const isHosting = myActiveSessions.some((session) => session.host?.clerkId === user?.id);

  return (
    <>
      <div className="min-h-screen bg-cream">
        <Navbar />
        <WelcomeSection 
          onCreateSession={() => setShowCreateModal(true)} 
          hasActiveSession={isHosting}
        />

        {/* Grid layout */}
        <div className="page-container py-8">
          {myActiveSessions.map((session) => (
            <OngoingSession
              key={session._id}
              session={session}
              isHost={session.host?.clerkId === user?.id}
              onRejoin={() => router.push(`/session/${session._id}`)}
            />
          ))}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <StatsCards
              activeSessionsCount={activeSessionsCount}
              recentSessionsCount={recentSessions.length}
            />
            <ActiveSessions
              count={activeSessionsCount}
              isLoading={loadingActiveSessions}
            />
          </div>

          <ActivityCard />
          <RecentSessions sessions={recentSessions} isLoading={loadingRecentSessions} />
        </div>
      </div>

      <CreateSessionModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        roomConfig={roomConfig}
        setRoomConfig={setRoomConfig}
        onCreateRoom={handleCreateRoom}
        isCreating={createSessionMutation.isPending}
      />
    </>
  );
}

export default DashboardPage;
