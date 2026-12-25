import { useUser } from "@clerk/clerk-react";
import { SparklesIcon, ZapIcon } from "lucide-react";
import { useNavigate } from "react-router";
import { PageHeader } from "./PageLayout";

function WelcomeSection({ onCreateSession, hasActiveSession }) {
  const { user } = useUser();
  const navigate = useNavigate();

  return (
    <PageHeader
      icon={<img src="/logo.png" alt="" className="size-7 object-contain" />}
      title={`Welcome back, ${user?.firstName || "there"}!`}
      subtitle={
        hasActiveSession
          ? "End your current session to create a new one"
          : "Ready to elevate your technical mastery?"
      }
    >
      <button onClick={() => navigate("/mock-interview")} className="ui-btn ui-btn-gold">
        <SparklesIcon className="size-4" />
        Mock Interview
      </button>
      <button onClick={onCreateSession} disabled={hasActiveSession} className="ui-btn ui-btn-primary">
        <ZapIcon className="size-4" />
        {hasActiveSession ? "Session Active" : "Create Session"}
      </button>
    </PageHeader>
  );
}

export default WelcomeSection;
