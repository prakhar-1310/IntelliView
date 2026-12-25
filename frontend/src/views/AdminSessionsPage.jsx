"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { isAdmin } from "../lib/admin";
import PageLayout from "../components/PageLayout";
import Spinner from "../components/Spinner";
import { getDifficultyBadgeClass } from "../lib/utils";
import { useAdminActiveSessions, useAdminCancelSession } from "../hooks/useSessions";
import {
  ShieldAlertIcon,
  RadioIcon,
  UsersIcon,
  SearchIcon,
  XCircleIcon,
  ExternalLinkIcon,
  CopyIcon,
  CheckIcon,
  RefreshCwIcon,
  ClockIcon,
  LayersIcon,
  FlameIcon,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function Avatar({ user }) {
  if (user?.profileImage) {
    return <img src={user.profileImage} alt="" className="size-9 rounded-full border border-black/10 object-cover" />;
  }
  return (
    <div className="size-9 rounded-full bg-primary/10 text-primary font-serif flex items-center justify-center">
      {user?.name?.trim()[0]?.toUpperCase() || "?"}
    </div>
  );
}

function AdminSessionsPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [selectedSessionToCancel, setSelectedSessionToCancel] = useState(null);
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const { data, isLoading, isRefetching, refetch } = useAdminActiveSessions();
  const cancelSessionMutation = useAdminCancelSession();

  // Protect admin route on client side
  useEffect(() => {
    if (isLoaded && user && !isAdmin(user)) {
      router.push("/dashboard");
    }
  }, [isLoaded, user, router]);

  if (!isLoaded || (user && !isAdmin(user))) {
    return null;
  }

  const sessions = data?.sessions || [];
  const activeCount = data?.count || 0;

  // Calculate statistics
  const totalParticipants = sessions.reduce((acc, sess) => {
    let count = 1; // Host
    if (sess.participant) count += 1;
    return acc + count;
  }, 0);

  const easyCount = sessions.filter((s) => s.difficulty?.toLowerCase() === "easy").length;
  const mediumCount = sessions.filter((s) => s.difficulty?.toLowerCase() === "medium").length;
  const hardCount = sessions.filter((s) => s.difficulty?.toLowerCase() === "hard").length;

  // Filter sessions
  const filteredSessions = sessions.filter((sess) => {
    const matchesSearch =
      sess.sessionCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sess.problem?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sess.host?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sess.host?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sess.participant?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sess.participant?.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDifficulty =
      difficultyFilter === "all" || sess.difficulty?.toLowerCase() === difficultyFilter.toLowerCase();

    return matchesSearch && matchesDifficulty;
  });

  const handleCopyCode = (code, id) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleConfirmCancel = () => {
    if (!selectedSessionToCancel) return;

    cancelSessionMutation.mutate(selectedSessionToCancel._id, {
      onSuccess: () => {
        setSelectedSessionToCancel(null);
      },
    });
  };

  return (
    <PageLayout
      icon={<ShieldAlertIcon className="size-6" />}
      title="Running Sessions"
      subtitle="Monitor and manage all live interview rooms"
      actions={
        <button onClick={() => refetch()} disabled={isRefetching} className="ui-btn ui-btn-outline">
          <RefreshCwIcon className={`size-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      }
    >
        {/* STATS CARDS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {/* Active Sessions */}
          <div className="ui-card p-5 flex items-center justify-between">
            <div>
              <p className="ui-label">Active Rooms</p>
              <h3 className="ui-stat mt-1">{activeCount}</h3>
              <p className="text-xs text-success font-medium mt-1 flex items-center gap-1">
                <RadioIcon className="size-3 animate-pulse" /> Live Now
              </p>
            </div>
            <div className="size-12 rounded-full bg-primary/5 flex items-center justify-center text-primary">
              <FlameIcon className="size-6" />
            </div>
          </div>

          {/* Active Users */}
          <div className="ui-card p-5 flex items-center justify-between">
            <div>
              <p className="ui-label">Connected Users</p>
              <h3 className="ui-stat mt-1">{totalParticipants}</h3>
              <p className="text-xs text-black/40 font-medium mt-1">Hosts & Participants</p>
            </div>
            <div className="size-12 rounded-full bg-primary/5 flex items-center justify-center text-primary">
              <UsersIcon className="size-6" />
            </div>
          </div>

          {/* Easy / Medium */}
          <div className="ui-card p-5 flex items-center justify-between">
            <div>
              <p className="ui-label">Difficulty Breakdown</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="ui-tag">
                  Easy: {easyCount}
                </span>
                <span className="ui-tag">
                  Med: {mediumCount}
                </span>
                <span className="ui-tag">Hard: {hardCount}</span>
              </div>
            </div>
            <div className="size-12 rounded-full bg-primary/5 flex items-center justify-center text-primary">
              <LayersIcon className="size-6" />
            </div>
          </div>

          {/* Status */}
          <div className="ui-card p-5 flex items-center justify-between">
            <div>
              <p className="ui-label">Auto Refresh</p>
              <h3 className="ui-stat mt-1">5s</h3>
              <p className="text-xs text-black/40 mt-0.5">This list updates itself</p>
            </div>
            <div className="size-12 rounded-full bg-primary/5 flex items-center justify-center text-primary">
              <RadioIcon className="size-6" />
            </div>
          </div>
        </div>

        {/* CONTROLS BAR: SEARCH & DIFFICULTY FILTER */}
        <div className="ui-card p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* SEARCH INPUT */}
          <div className="relative w-full md:w-96">
            <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-black/40" />
            <input
              type="text"
              placeholder="Search code, problem, host or participant..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="ui-input pl-10"
            />
          </div>

          {/* DIFFICULTY FILTER TABS */}
          <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto">
            {["all", "easy", "medium", "hard"].map((diff) => (
              <button
                key={diff}
                onClick={() => setDifficultyFilter(diff)}
                className={`ui-btn px-4 py-2 ${
                  difficultyFilter === diff
                    ? "ui-btn-primary"
                    : "ui-btn-outline"
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        {/* SESSIONS LIST / GRID */}
        {isLoading ? (
          <div className="ui-card p-12 text-center">
            <Spinner label="Loading running sessions..." />
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="ui-card p-12 text-center">
            <div className="size-16 bg-primary/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <RadioIcon className="size-8 text-black/30" />
            </div>
            <h3 className="ui-card-title">No Running Sessions Found</h3>
            <p className="text-xs text-black/50 max-w-sm mx-auto mt-1">
              {searchQuery || difficultyFilter !== "all"
                ? "No sessions match your search filters."
                : "There are currently no active interview sessions running on the platform."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSessions.map((sess) => (
              <div
                key={sess._id}
                className="ui-card overflow-hidden flex flex-col justify-between"
              >
                {/* CARD HEADER */}
                <div className="p-5 border-b border-gray-100">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${getDifficultyBadgeClass(sess.difficulty)}`}
                      >
                        {sess.difficulty}
                      </span>

                      <button
                        onClick={() => handleCopyCode(sess.sessionCode, sess._id)}
                        className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-mono font-bold rounded flex items-center gap-1 transition-colors"
                        title="Click to copy room code"
                      >
                        {sess.sessionCode}
                        {copiedCodeId === sess._id ? (
                          <CheckIcon className="size-3 text-emerald-600" />
                        ) : (
                          <CopyIcon className="size-3 text-gray-400" />
                        )}
                      </button>
                    </div>

                    <span className="text-[10px] text-gray-400 flex items-center gap-1 font-medium">
                      <ClockIcon className="size-3" />
                      {formatDistanceToNow(new Date(sess.createdAt), { addSuffix: true })}
                    </span>
                  </div>

                  <h3 className="text-lg font-normal text-primary line-clamp-1">{sess.problem}</h3>
                </div>

                {/* HOST & PARTICIPANT SECTION */}
                <div className="p-5 bg-cream space-y-3">
                  {/* Host */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar user={sess.host} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-gray-900">{sess.host?.name || "Unknown Host"}</span>
                          <span className="px-1.5 py-0.2 bg-[#451a21] text-white text-[8px] font-bold uppercase rounded">
                            Host
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-500 font-mono">{sess.host?.email}</p>
                      </div>
                    </div>
                  </div>

                  {/* Participant */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-200/60">
                    {sess.participant ? (
                      <div className="flex items-center gap-3">
                        <Avatar user={sess.participant} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-gray-900">{sess.participant?.name}</span>
                            <span className="px-1.5 py-0.2 bg-secondary text-primary text-[8px] font-bold uppercase rounded">
                              Candidate
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-500 font-mono">{sess.participant?.email}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 py-1 text-gray-400 text-xs">
                        <div className="size-8 rounded-full border border-dashed border-gray-300 flex items-center justify-center text-gray-300">
                          <UsersIcon className="size-4" />
                        </div>
                        <span className="italic text-[11px]">Waiting for candidate to join...</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* CARD ACTIONS */}
                <div className="p-4 bg-white border-t border-gray-100 flex items-center gap-2">
                  <button
                    onClick={() => router.push(`/session/${sess._id}?observe=1`)}
                    className="ui-btn ui-btn-outline flex-1 px-3 py-2.5"
                  >
                    <ExternalLinkIcon className="size-3.5" />
                    Observe
                  </button>

                  <button
                    onClick={() => setSelectedSessionToCancel(sess)}
                    className="ui-btn bg-error hover:bg-error/85 text-white px-3 py-2.5"
                  >
                    <XCircleIcon className="size-3.5" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      {/* CONFIRM CANCELLATION MODAL */}
      {selectedSessionToCancel && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-gray-200 animate-in fade-in zoom-in duration-200">
            <div className="size-12 rounded-full bg-error/10 text-error flex items-center justify-center mb-4 mx-auto">
              <ShieldAlertIcon className="size-6" />
            </div>

            <h3 className="ui-card-title text-center">Cancel Live Session?</h3>
            <p className="text-xs text-gray-500 text-center mt-1">
              Are you sure you want to terminate this live running session? All connected participants will be disconnected immediately.
            </p>

            {/* SESSION SUMMARY BOX */}
            <div className="my-5 p-4 bg-cream rounded-lg border border-gray-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500">Problem:</span>
                <span className="font-bold text-gray-900">{selectedSessionToCancel.problem}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Room Code:</span>
                <span className="font-mono font-bold text-[#451a21]">{selectedSessionToCancel.sessionCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Host:</span>
                <span className="font-medium text-gray-900">{selectedSessionToCancel.host?.name} ({selectedSessionToCancel.host?.email})</span>
              </div>
              {selectedSessionToCancel.participant && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Candidate:</span>
                  <span className="font-medium text-gray-900">{selectedSessionToCancel.participant?.name}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedSessionToCancel(null)}
                disabled={cancelSessionMutation.isPending}
                className="ui-btn ui-btn-outline flex-1 px-3"
              >
                Keep Active
              </button>

              <button
                onClick={handleConfirmCancel}
                disabled={cancelSessionMutation.isPending}
                className="ui-btn bg-error hover:bg-error/85 text-white flex-1 px-3"
              >
                {cancelSessionMutation.isPending ? (
                  <>
                    <RefreshCwIcon className="size-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircleIcon className="size-4" />
                    Confirm Cancel
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
}

export default AdminSessionsPage;
