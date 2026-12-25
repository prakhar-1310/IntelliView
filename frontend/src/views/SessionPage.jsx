"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useEndSession, useJoinSession, useSessionById, useLeaveSession } from "../hooks/useSessions";
import { PROBLEMS } from "../data/problems";
import { executeCode } from "../lib/executor";
import Navbar from "../components/Navbar";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { getDifficultyBadgeClass, normalizeOutput } from "../lib/utils";
import { isAdmin } from "../lib/admin";
import { sessionApi } from "../api/sessions";
import { Loader2Icon, LogOutIcon, PhoneOffIcon, ShareIcon, CheckIcon } from "lucide-react";
import CodeEditorPanel from "../components/CodeEditorPanel";
import OutputPanel from "../components/OutputPanel";
import { useQuery } from "@tanstack/react-query";
import { problemApi } from "../api/problems";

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
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [allProblems, setAllProblems] = useState([]);
  const [problemData, setProblemData] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const { data: sessionData, isLoading: loadingSession, refetch } = useSessionById(id);

  // Fetch problems from database
  const { data: dbProblems } = useQuery({
    queryKey: ["problems"],
    queryFn: problemApi.getProblems,
  });

  const joinSessionMutation = useJoinSession();
  const endSessionMutation = useEndSession();
  const leaveSessionMutation = useLeaveSession();

  const session = sessionData?.session;
  const isHost = session?.host?.clerkId === user?.id;
  const isParticipant = session?.participant?.clerkId === user?.id;

  const wantsToObserve =
    searchParams.get("observe") === "1" && isAdmin(user) && !isHost && !isParticipant;

  const role = isHost ? "host" : isParticipant ? "participant" : isObserver ? "observer" : null;

  const { call, channel, chatClient, isInitializingCall, streamClient } = useStreamClient({
    callId: session?.callId,
    status: session?.status,
    role,
  });

  // Until the shared code has loaded, typing would overwrite the other person's work
  const isReadOnly = role === null || role === "observer" || isInitializingCall;

  // Combine static and database problems and find current problem
  useEffect(() => {
    const staticProblems = Object.values(PROBLEMS);
    const dynamicProblems = dbProblems?.problems || [];
    const combined = [...staticProblems, ...dynamicProblems];
    setAllProblems(combined);
    
    // Find problem data based on session problem title
    if (session?.problem) {
      const foundProblem = combined.find((p) => p.title === session.problem);
      setProblemData(foundProblem || null);
    }
  }, [dbProblems, session?.problem]);

  // find the problem data based on session problem title
  // const problemData = session?.problem
  //   ? Object.values(PROBLEMS).find((p) => p.title === session.problem)
  //   : null;

  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [code, setCode] = useState("");

  // Sync code changes via Stream chat
  const syncCodeChange = async (newCode, language) => {
    if (!channel || !user?.id) return;
    
    try {
      await channel.sendMessage({
        text: `Code updated by ${user.firstName || 'User'}`,
        code_content: newCode,
        code_language: language,
        sync_type: 'code_change'
      });
    } catch (error) {
      console.error('Failed to sync code:', error);
    }
  };

  // Catch up with the code written before this user connected
  useEffect(() => {
    if (!channel) return;

    const latest = channel.state.messages.findLast((m) => m.sync_type === "code_change");
    if (latest?.code_content === undefined) return;

    hasCodeRef.current = true;
    setCode(latest.code_content);
    if (latest.code_language) setSelectedLanguage(latest.code_language);
  }, [channel]);

  // Listen for code changes from other users
  useEffect(() => {
    if (!channel || !user?.id) return;

    const handleNewMessage = (event) => {
      const message = event.message;
      if (message.user.id !== user.id) {
        if (message.sync_type === 'code_change') {
          // Clear timeout to prevent sync conflicts
          clearTimeout(window.codeChangeTimeout);
          
          if (message.code_content !== undefined) {
            hasCodeRef.current = true;
            setCode(message.code_content);
          }
          if (message.code_language) {
            setSelectedLanguage(message.code_language);
          }
        } else if (message.sync_type === 'output_change') {
          if (message.output_result) {
            try {
              const outputData = JSON.parse(message.output_result);
              setOutput(outputData);
              setIsAccepted(Boolean(message.accepted_status));
            } catch (error) {
              console.error('Failed to parse output:', error);
            }
          }
        }
      }
    };

    channel.on('message.new', handleNewMessage);
    return () => {
      channel.off('message.new', handleNewMessage);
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

    // remove the joinSessionMutation, refetch from dependencies to avoid infinite loop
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
    // use problem-specific starter code
    const starterCode = problemData?.starterCode?.[newLang] || "";
    setCode(starterCode);
    setOutput(null);
    // Sync language change
    syncCodeChange(starterCode, newLang);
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
    if (!channel || !user?.id) return;
    
    try {
      await channel.sendMessage({
        text: `Code executed by ${user.firstName || 'User'}`,
        output_result: JSON.stringify(outputResult),
        accepted_status: accepted,
        sync_type: 'output_change'
      });
    } catch (error) {
      console.error('Failed to sync output:', error);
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

  const handleCopySessionCode = () => {
    if (session?.sessionCode) {
      navigator.clipboard.writeText(session.sessionCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div className="h-screen bg-cream flex flex-col">
      <Navbar />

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
                                  <span>{example.input}</span>
                                </div>
                                <div className="flex gap-2">
                                  <span className="text-secondary font-bold min-w-[70px]">
                                    Output:
                                  </span>
                                  <span>{example.output}</span>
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
