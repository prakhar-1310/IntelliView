"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Navbar from "../components/Navbar";
import { useProblems } from "../hooks/useProblems";

import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import ProblemDescription from "../components/ProblemDescription";
import Popover from "../components/Popover";
import Spinner from "../components/Spinner";
import { getCodeReview } from "../lib/grok";
import OutputPanel from "../components/OutputPanel";
import CodeEditorPanel from "../components/CodeEditorPanel";
import { useIsCompact } from "../hooks/useIsCompact";
import { executeCode } from "../lib/executor";
import { normalizeOutput } from "../lib/utils";

import toast from "react-hot-toast";
import confetti from "canvas-confetti";

function ProblemPage() {
  const isCompact = useIsCompact();
  // Debug popover state
  const [debugPopoverOpen, setDebugPopoverOpen] = useState(false);
  const [debugPopoverContent, setDebugPopoverContent] = useState("");
  const debugBtnRef = useRef();

  // Debug handler
  const handleDebugCode = async () => {
    if (debugPopoverOpen) {
      setDebugPopoverOpen(false);
      return;
    }
    setIsRunning(true);
    setDebugPopoverOpen(true);
    setDebugPopoverContent("Analyzing code...");
    setDebugPopoverContent(
      await getCodeReview({
        code,
        language: selectedLanguage,
        description: currentProblem?.description?.text,
      })
    );
    setIsRunning(false);
  };
  const id = decodeURIComponent(useParams().id);
  const router = useRouter();

  const { problems, isLoading: isLoadingProblems } = useProblems();
  const currentProblem = problems.find((p) => p.id === id);
  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const loadedProblemIdRef = useRef(null);
  const draftsRef = useRef({}); // code per language, so switching language loses nothing

  // Only when opening a problem: the list refetches in the background, and that must not
  // replace what the user has written
  useEffect(() => {
    if (!currentProblem || loadedProblemIdRef.current === id) return;
    loadedProblemIdRef.current = id;
    draftsRef.current = {};
    setCode(currentProblem.starterCode?.[selectedLanguage] || "");
    setOutput(null);
  }, [id, currentProblem, selectedLanguage]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    draftsRef.current[selectedLanguage] = code;
    setSelectedLanguage(newLang);
    setCode(draftsRef.current[newLang] ?? currentProblem?.starterCode?.[newLang] ?? "");
    setOutput(null);
    setIsAccepted(false);
  };

  const handleProblemChange = (newProblemId) => {
    setIsAccepted(false);
    router.push(`/problem/${newProblemId}`);
  };

  const triggerConfetti = () => {
    for (const x of [0.2, 0.8]) {
      confetti({ particleCount: 80, spread: 250, origin: { x, y: 0.6 } });
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);
    setIsAccepted(false);

    const result = await executeCode(selectedLanguage, code);
    setOutput(result);
    setIsRunning(false);

    if (!result.success) return toast.error("Code execution failed!");

    const expectedOutput = currentProblem.expectedOutput?.[selectedLanguage];
    if (!expectedOutput) return;

    if (normalizeOutput(result.output) === normalizeOutput(expectedOutput)) {
      setIsAccepted(true);
      triggerConfetti();
      toast.success("All tests passed! Great job!");
    } else {
      toast.error("Tests failed. Check your output!");
    }
  };

  return (
    <div className="h-screen bg-cream flex flex-col">
      <Navbar />

      {!currentProblem ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            {isLoadingProblems ? (
              <Spinner label="Loading problem..." />
            ) : (
              <>
                <h2 className="text-2xl font-light text-primary mb-2">Problem not found</h2>
                <p className="text-black/60">The problem you're looking for doesn't exist.</p>
              </>
            )}
          </div>
        </div>
      ) : (
        /* on small screens the panels stack and the page scrolls */
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        <div className="h-[150vh] lg:h-full">
        <PanelGroup direction={isCompact ? "vertical" : "horizontal"}>
          {/* left panel- problem desc */}
          <Panel defaultSize={40} minSize={30}>
            <div className="relative h-full">
              <ProblemDescription
                problem={currentProblem}
                onProblemChange={handleProblemChange}
                allProblems={problems}
                isAccepted={isAccepted}
              />
            </div>
          </Panel>

          <PanelResizeHandle className={`bg-gray-200 hover:bg-primary transition-colors ${isCompact ? "h-2" : "w-2"}`} />

          {/* right panel- code editor & output */}
          <Panel defaultSize={60} minSize={30}>
            <PanelGroup direction="vertical">
              {/* Top panel - Code editor */}
              <Panel defaultSize={70} minSize={30}>
                <CodeEditorPanel
                  selectedLanguage={selectedLanguage}
                  code={code}
                  isRunning={isRunning}
                  onLanguageChange={handleLanguageChange}
                  onCodeChange={setCode}
                  onRunCode={handleRunCode}
                  onDebugCode={handleDebugCode}
                  debugBtnRef={debugBtnRef}
                />
                <Popover
                  open={debugPopoverOpen}
                  anchorRef={debugBtnRef}
                  onClose={() => setDebugPopoverOpen(false)}
                >
                  <pre className="whitespace-pre-wrap text-xs">{debugPopoverContent}</pre>
                </Popover>
              </Panel>

              <PanelResizeHandle className="h-2 bg-gray-200 hover:bg-primary transition-colors cursor-row-resize" />

              {/* Bottom panel - Output Panel*/}

              <Panel defaultSize={30} minSize={30}>
                <OutputPanel output={output} />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
        </div>
        </div>
      )}
    </div>
  );
}

export default ProblemPage;
