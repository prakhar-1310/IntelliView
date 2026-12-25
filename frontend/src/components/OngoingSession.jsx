import { ArrowRightIcon, Code2Icon, UsersIcon, ClockIcon } from "lucide-react";
import { getDifficultyBadgeClass } from "../lib/utils";

function OngoingSession({ session, isHost, onRejoin }) {
  if (!session) return null;

  const participantCount = session.participant ? 2 : 1;
  const isSessionFull = !!session.participant;

  return (
    <div className="ui-card mb-6 border-secondary p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="size-10 bg-primary rounded-full flex items-center justify-center">
          <ClockIcon className="size-5 text-white" />
        </div>
        <h2 className="ui-card-title">
          {isHost ? "Ongoing Session" : `Ongoing Session with ${session.host?.name || "the host"}`}
        </h2>
      </div>

      <div className="bg-cream border border-black/5 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Problem Info */}
          <div>
            <p className="text-xs text-gray-600 font-medium mb-2">Problem</p>
            <div className="flex items-center gap-2">
              <Code2Icon className="size-4 text-primary" />
              <span className="font-semibold text-gray-800">{session.problem}</span>
              <span className={`px-2 py-1 text-xs rounded-full font-medium ${getDifficultyBadgeClass(session.difficulty)}`}>
                {session.difficulty}
              </span>
            </div>
          </div>

          {/* Participants Info */}
          <div>
            <p className="text-xs text-gray-600 font-medium mb-2">Participants</p>
            <div className="flex items-center gap-2">
              <UsersIcon className="size-4 text-primary" />
              <span className="font-semibold text-gray-800">
                {participantCount}/2
              </span>
              {isSessionFull && (
                <span className="text-xs bg-success/15 text-success px-2 py-1 rounded-full font-medium">
                  Session Full
                </span>
              )}
              {!isSessionFull && (
                <span className="text-xs bg-secondary/20 text-primary px-2 py-1 rounded-full font-medium">
                  Waiting for Participant
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Session Code Info */}
        {isHost && (
        <div className="bg-white border border-black/5 rounded-lg p-3 mb-4">
          <p className="text-xs text-gray-600 font-medium mb-2">Session Code (Share with others)</p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <code className="flex-1 bg-secondary/10 border border-secondary/40 px-3 py-2 rounded font-mono font-bold text-primary tracking-widest">
              {session.sessionCode}
            </code>
            <span className="text-xs text-gray-500">Share this code with your session partner</span>
          </div>
        </div>
        )}

        {/* Action Button */}
        <button
          onClick={onRejoin}
          className="ui-btn ui-btn-primary w-full"
        >
          <ArrowRightIcon className="size-5" />
          Rejoin Session
        </button>
      </div>
    </div>
  );
}

export default OngoingSession;
