"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useEndSession, useInviteToSession, useJoinSession, useSessionById, useLeaveSession } from "../hooks/useSessions";
import { executeCode } from "../lib/executor";
import Navbar from "../components/Navbar";
import PageLayout from "../components/PageLayout";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { getDifficultyBadgeClass, normalizeOutput } from "../lib/utils";
import { createCodeReceiver, createCodeSender, readCodeHistory, sendOutput } from "../lib/codeSync";
import { sessionApi } from "../api/sessions";
import { Loader2Icon, LogOutIcon, PhoneOffIcon, ShareIcon, CheckIcon, MailIcon } from "lucide-react";
import toast from "react-hot-toast";
import CodeEditorPanel from "../components/CodeEditorPanel";
import InviteModal from "../components/InviteModal";
import OutputPanel from "../components/OutputPanel";
import { useProblems } from "../hooks/useProblems";

import { useIsCompact } from "../hooks/useIsCompact";
import useStreamClient from "../hooks/useStreamClient";
import { StreamCall, StreamVideo } from "@stream-io/video-react-sdk";
import VideoCallUI from "../components/VideoCallUI";

function SessionPage() {
  const router = useRouter();
  const id = decodeURIComponent(useParams().id);
  const { user } = useUser();
  const isCompact = useIsCompact();
  const searchParams = useSearchParams();
  const [joinError, setJoinError] = useState("");
  const [isObserver, setIsObserver] = useState(false);
  const joinRequestedRef = useRef(false); // one join/observe request per visit
  const hasCodeRef = useRef(false); // true once the editor holds starter or synced code
  const draftsRef = useRef({}); // code per language, so switching language loses nothing
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const { data: sessionData, isLoading: loadingSession, error: sessionError, refetch } = useSessionById(id);

  const joinSessionMutation = useJoinSession();
  const endSessionMutation = useEndSession();
  const leaveSessionMutation = useLeaveSession();
  const inviteMutation = useInviteToSession();

  const session = sessionData?.session;

  // Sessions created before problems were linked by ID only have the title to go by
  const { problems } = useProblems({ enabled: Boolean(session) && !session.problemId });
  const problemData = session?.problemId || problems.find((p) => p.title === session?.problem);

  const isHost = session?.host?.clerkId === user?.id;
  const isParticipant = session?.participant?.clerkId === user?.id;

  // The backend refuses this for anyone who is not an admin
  const wantsToObserve = searchParams.get("observe") === "1" && !isHost && !isParticipant;

  const role = isHost ? "host" : isParticipant ? "participant" : isObserver ? "observer" : null;

  const { call, channel, chatClient, isInitializingCall, streamClient } = useStreamClient({
    callId: session?.callId,
    status: session?.status,
    role,
  });

  // Until the shared code has loaded, typing would overwrite the other person's work
  const isReadOnly = role === null || role === "observer" || isInitializingCall;

  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [code, setCode] = useState("");

  const userName = user?.firstName || "User";

  const shareCode = useMemo(
    () => (channel ? createCodeSender(channel, userName) : null),
    [channel, userName]
  );

  // Sync code changes via Stream chat
  const syncCodeChange = async (newCode, language) => {
    if (!shareCode) return;

    try {
      await shareCode({ code: newCode, language });
    } catch (error) {
      console.error("Failed to sync code:", error);
      // one toast at a time, however many keystrokes fail
      toast.error("Your latest code was not shared. Check your connection.", { id: "code-sync" });
    }
  };

  // Catch up with the code written before this user connected
  useEffect(() => {
    if (!channel) return;

    const { drafts, language } = readCodeHistory(channel.state.messages);
    if (!language) return;

    hasCodeRef.current = true;
    draftsRef.current = { ...draftsRef.current, ...drafts };
    setCode(drafts[language]);
    setSelectedLanguage(language);
  }, [channel]);

  // Listen for code changes from other users
  useEffect(() => {
    if (!channel || !user?.id) return;
    const receiveCode = createCodeReceiver();

    const handleNewMessage = ({ message }) => {
      if (message.user.id === user.id) return;

      const change = receiveCode(message);
      if (change) {
        // Clear timeout to prevent sync conflicts
        clearTimeout(window.codeChangeTimeout);
        hasCodeRef.current = true;
        draftsRef.current[change.language] = change.code;
        setCode(change.code);
        setSelectedLanguage(change.language);
      } else if (message.sync_type === "output_change" && message.output_result) {
        try {
          setOutput(JSON.parse(message.output_result));
          setIsAccepted(Boolean(message.accepted_status));
        } catch (error) {
          console.error("Failed to parse output:", error);
        }
      }
    };

    channel.on("message.new", handleNewMessage);
    return () => {
      channel.off("message.new", handleNewMessage);
    };
  }, [channel, user?.id]);

  // auto-join session if user is not already a participant and not the host
  useEffect(() => {
    if (!session || !user || loadingSession) return;
    if (isHost || isParticipant || session.status !== "active") return;
    // also stays set after leaving, so a late refetch cannot join the user again
    if (joinRequestedRef.current) return;
    joinRequestedRef.current = true;

    const onError = (error) =>
      setJoinError(error.response?.data?.message || "Failed to join session");

    if (wantsToObserve) {
      sessionApi.observeSession(id).then(() => setIsObserver(true)).catch(onError);
    } else {
      joinSessionMutation.mutateAsync(id).then(() => refetch(), onError);
    }

    // joinSessionMutation and refetch are left out: they change on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, user, loadingSession, isHost, isParticipant, wantsToObserve, id]);

  // redirect the "participant" when session ends
  useEffect(() => {
    if (!session || loadingSession) return;

    if (session.status === "completed") router.push("/dashboard");
  }, [session, loadingSession, router]);

  // show starter code once; problem list refetches must not replace the code being written
  useEffect(() => {
    if (hasCodeRef.current || !problemData?.starterCode?.[selectedLanguage]) return;
    hasCodeRef.current = true;
    setCode(problemData.starterCode[selectedLanguage]);
  }, [problemData, selectedLanguage]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    clearTimeout(window.codeChangeTimeout); // drop a pending sync of the old language
    hasCodeRef.current = true;
    setSelectedLanguage(newLang);
    // continue the draft in that language, or begin with the starter code
    draftsRef.current[selectedLanguage] = code;
    const newCode = draftsRef.current[newLang] ?? problemData?.starterCode?.[newLang] ?? "";
    setCode(newCode);
    setOutput(null);
    // Sync language change
    syncCodeChange(newCode, newLang);
  };

  const handleCodeChange = (value) => {
    // the editor also reports changes it was given (synced code); only send on real typing
    if (isReadOnly || (value || '') === code) return;
    hasCodeRef.current = true;
    setCode(value || '');
    // Sync code change with debouncing
    clearTimeout(window.codeChangeTimeout);
    window.codeChangeTimeout = setTimeout(() => {
      syncCodeChange(value || '', selectedLanguage);
    }, 500);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);
    setIsAccepted(false);

    const result = await executeCode(selectedLanguage, code);
    setOutput(result);
    
    // Check if output matches expected output
    const expectedOutput = problemData?.expectedOutput?.[selectedLanguage];
    const accepted =
      result.success &&
      Boolean(expectedOutput) &&
      normalizeOutput(result.output) === normalizeOutput(expectedOutput);
    setIsAccepted(accepted);
    
    setIsRunning(false);
    
    // Sync output and acceptance status to other users
    syncOutput(result, accepted);
  };

  // Sync output results
  const syncOutput = async (outputResult, accepted) => {
    if (!channel) return;

    try {
      await sendOutput(channel, { output: outputResult, accepted, userName });
    } catch (error) {
      console.error("Failed to sync output:", error);
    }
  };

  const handleEndSession = () => {
    if (confirm("Are you sure you want to end this session? All participants will be notified.")) {
      // this will navigate the HOST to dashboard
      endSessionMutation.mutate(id, { onSuccess: () => router.push("/dashboard") });
    }
  };

  const handleLeaveSession = () => {
    if (confirm("Are you sure you want to leave this session?")) {
      joinRequestedRef.current = true; // do not auto-join again while leaving
      leaveSessionMutation.mutate(id, { onSuccess: () => router.push("/dashboard") });
    }
  };

  const handleInvite = (email) =>
    inviteMutation.mutate({ id, email }, { onSuccess: () => setIsInviteOpen(false) });

  const handleCopySessionCode = () => {
    if (session?.sessionCode) {
      navigator.clipboard.writeText(session.sessionCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  if (sessionError && !session) {
    const isMissing = sessionError.response?.status === 404;
    return (
      <PageLayout>
        <div className="ui-card max-w-lg mx-auto mt-12 p-10 text-center">
          <h1 className="text-2xl font-light text-primary mb-3">
            {isMissing ? "Session not found" : "Could not open the session"}
          </h1>
          <p className="text-black/60 font-light mb-8">
            {isMissing
              ? "The link may be wrong. Ask the host for the 8-character session code."
              : "Please check your connection and try again."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {!isMissing && (
              <button onClick={() => refetch()} className="ui-btn ui-btn-gold">
                Try again
              </button>
            )}
            <button onClick={() => router.push("/dashboard")} className="ui-btn ui-btn-primary">
              Back to dashboard
            </button>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <div className="h-screen bg-cream flex flex-col">
      <Navbar />
      {isInviteOpen && (
        <InviteModal
          onClose={() => setIsInviteOpen(false)}
          onInvite={handleInvite}
          isSending={inviteMutation.isPending}
        />
      )}

      {/* on small screens the panels stack and the page scrolls */}
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="h-[200vh] lg:h-full">
        <PanelGroup direction={isCompact ? "vertical" : "horizontal"}>
          {/* LEFT PANEL - CODE EDITOR & PROBLEM DETAILS */}
          <Panel defaultSize={isCompact ? 65 : 50} minSize={30}>
            <PanelGroup direction="vertical">
              {/* PROBLEM DSC PANEL */}
              <Panel defaultSize={50} minSize={20}>
                <div className="h-full overflow-y-auto bg-cream">
                  {/* HEADER SECTION */}
                  <div className="p-6 bg-white border-b border-black/10">
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                      <div>
                        <h1 className="text-2xl font-light text-primary">
                          {session?.problem || "Loading..."}
                        </h1>
                        {problemData?.category && (
                          <span className="ui-tag mt-2">{problemData.category}</span>
                        )}
                        <p className="text-gray-900/60 mt-2">
                          Host: {session?.host?.name || "Loading..."} •{" "}
                          {session?.participant ? 2 : 1}/2 participants
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {isAccepted && (
                          <span className="px-3 py-1.5 bg-green-500 text-white rounded-full font-semibold text-sm gap-2">
                            ✓ Accepted
                          </span>
                        )}
                        <span
                          className={`px-3 py-1.5 rounded-full font-semibold text-sm ${getDifficultyBadgeClass(
                            session?.difficulty
                          )}`}
                        >
                          {session?.difficulty.slice(0, 1).toUpperCase() +
                            session?.difficulty.slice(1) || "Easy"}
                        </span>
                        {isHost && session?.status === "active" && (
                          <button
                            onClick={handleCopySessionCode}
                            title="Copy session code to share"
                            className="ui-btn ui-btn-gold px-3 py-2"
                          >
                            {copiedCode ? (
                              <>
                                <CheckIcon className="w-4 h-4" />
                                Copied
                              </>
                            ) : (
                              <>
                                <ShareIcon className="w-4 h-4" />
                                {session?.sessionCode}
                              </>
                            )}
                          </button>
                        )}
                        {isHost && session?.status === "active" && !session.participant && (
                          <button
                            onClick={() => setIsInviteOpen(true)}
                            title="Send the join link by email"
                            className="ui-btn ui-btn-outline px-3 py-2"
                          >
                            <MailIcon className="w-4 h-4" />
                            Invite
                          </button>
                        )}
                        {isHost && session?.status === "active" && (
                          <button
                            onClick={handleEndSession}
                            disabled={endSessionMutation.isPending}
                            className="ui-btn bg-error hover:bg-error/85 text-white px-3 py-2"
                          >
                            {endSessionMutation.isPending ? (
                              <Loader2Icon className="w-4 h-4 animate-spin" />
                            ) : (
                              <LogOutIcon className="w-4 h-4" />
                            )}
                            End Session
                          </button>
                        )}
                        {isParticipant && session?.status === "active" && (
                          <button
                            onClick={handleLeaveSession}
                            disabled={leaveSessionMutation.isPending}
                            className="ui-btn bg-error hover:bg-error/85 text-white px-3 py-2"
                          >
                            {leaveSessionMutation.isPending ? (
                              <Loader2Icon className="w-4 h-4 animate-spin" />
                            ) : (
                              <LogOutIcon className="w-4 h-4" />
                            )}
                            Leave Session
                          </button>
                        )}
                        {session?.status === "completed" && (
                          <span className="px-3 py-1.5 bg-gray-200 text-gray-900 rounded-full font-semibold text-sm">Completed</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* problem desc */}
                    {problemData?.description && (
                      <div className="ui-card p-5">
                        <h2 className="ui-card-title mb-4">Description</h2>
                        <div className="space-y-3 text-base leading-relaxed">
                          <p className="text-gray-900/90">{problemData.description.text}</p>
                          {problemData.description.notes?.map((note, idx) => (
                            <p key={idx} className="text-gray-900/90">
                              {note}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* examples section */}
                    {problemData?.examples && problemData.examples.length > 0 && (
                      <div className="ui-card p-5">
                        <h2 className="ui-card-title mb-4">Examples</h2>

                        <div className="space-y-4">
                          {problemData.examples.map((example, idx) => (
                            <div key={idx}>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="px-2 py-1 text-xs bg-gray-200 text-gray-900 rounded">{idx + 1}</span>
                                <p className="font-semibold text-gray-900">Example {idx + 1}</p>
                              </div>
                              <div className="bg-cream border border-black/5 rounded-lg p-4 font-mono overflow-x-auto text-sm space-y-1.5">
                                <div className="flex gap-2">
                                  <span className="text-primary font-bold min-w-[70px]">
                                    Input:
                                  </span>
                                  <span className="whitespace-pre-wrap">{example.input}</span>
                                </div>
                                <div className="flex gap-2">
                                  <span className="text-secondary font-bold min-w-[70px]">
                                    Output:
                                  </span>
                                  <span className="whitespace-pre-wrap">{example.output}</span>
                                </div>
                                {example.explanation && (
                                  <div className="pt-2 border-t border-gray-300 mt-2">
                                    <span className="text-gray-900/60 font-sans text-xs">
                                      <span className="font-semibold">Explanation:</span>{" "}
                                      {example.explanation}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Constraints */}
                    {problemData?.constraints && problemData.constraints.length > 0 && (
                      <div className="ui-card p-5">
                        <h2 className="ui-card-title mb-4">Constraints</h2>
                        <ul className="space-y-2 text-gray-900/90">
                          {problemData.constraints.map((constraint, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="text-primary">•</span>
                              <code className="text-sm">{constraint}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </Panel>

              <PanelResizeHandle className="h-2 bg-gray-200 hover:bg-primary transition-colors cursor-row-resize" />

              <Panel defaultSize={50} minSize={20}>
                <PanelGroup direction="vertical">
                  <Panel defaultSize={70} minSize={30}>
                    <CodeEditorPanel
                      selectedLanguage={selectedLanguage}
                      code={code}
                      isRunning={isRunning}
                      onLanguageChange={handleLanguageChange}
                      onCodeChange={handleCodeChange}
                      onRunCode={handleRunCode}
                      readOnly={isReadOnly}
                    />
                  </Panel>

                  <PanelResizeHandle className="h-2 bg-gray-200 hover:bg-primary transition-colors cursor-row-resize" />

                  <Panel defaultSize={30} minSize={15}>
                    <OutputPanel output={output} />
                  </Panel>
                </PanelGroup>
              </Panel>
            </PanelGroup>
          </Panel>

          <PanelResizeHandle className={`bg-gray-200 hover:bg-primary transition-colors ${isCompact ? "h-2" : "w-2"}`} />

          {/* RIGHT PANEL - VIDEO CALLS & CHAT */}
          <Panel defaultSize={isCompact ? 35 : 50} minSize={30}>
            <div className="h-full bg-cream p-4 overflow-auto">
              {joinError ? (
                <div className="h-full flex items-center justify-center">
                  <div className="border border-gray-200 rounded-lg bg-white shadow-xl max-w-md p-6 text-center">
                    <h2 className="text-2xl font-bold">Unable to join</h2>
                    <p className="text-gray-900/70 mt-2">{joinError}</p>
                    <button
                      onClick={() => router.push("/dashboard")}
                      className="mt-4 px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-lg transition-colors font-medium"
                    >
                      Back to dashboard
                    </button>
                  </div>
                </div>
              ) : isInitializingCall ? (
                <div className="h-full flex items-center justify-center">
                  <div className="text-center">
                    <Loader2Icon className="w-12 h-12 mx-auto animate-spin text-primary mb-4" />
                    <p className="text-lg">Connecting to video call...</p>
                  </div>
                </div>
              ) : !streamClient || !call ? (
                <div className="h-full flex items-center justify-center">
                  <div className="border border-gray-200 rounded-lg bg-white shadow-xl max-w-md">
                    <div className="p-6 flex flex-col items-center text-center">
                      <div className="w-24 h-24 bg-error/10 rounded-full flex items-center justify-center mb-4">
                        <PhoneOffIcon className="w-12 h-12 text-error" />
                      </div>
                      <h2 className="text-lg font-bold text-2xl">Connection Failed</h2>
                      <p className="text-gray-900/70">Unable to connect to the video call</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full">
                  <StreamVideo client={streamClient}>
                    <StreamCall call={call}>
                      <VideoCallUI chatClient={chatClient} channel={channel} isObserver={isObserver} />
                    </StreamCall>
                  </StreamVideo>
                </div>
              )}
            </div>
          </Panel>
        </PanelGroup>
        </div>
      </div>
    </div>
  );
}

export default SessionPage;
