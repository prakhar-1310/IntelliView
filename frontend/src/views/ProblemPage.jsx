"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { PROBLEMS } from "../data/problems";
import Navbar from "../components/Navbar";
import { useQuery } from "@tanstack/react-query";
import { problemApi } from "../api/problems";

import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import ProblemDescription from "../components/ProblemDescription";
import Popover from "../components/Popover";
import Spinner from "../components/Spinner";
import { getMistakesAndCorrectionFromGrok } from "../lib/grok";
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
  const handleDebugCode = async (e) => {
    if (debugPopoverOpen) {
      setDebugPopoverOpen(false);
      return;
    }
    setIsRunning(true);
    setDebugPopoverOpen(true);
    setDebugPopoverContent("Analyzing code...");
    try {
      const result = await getMistakesAndCorrectionFromGrok(code, selectedLanguage);
      setDebugPopoverContent(Array.isArray(result) ? result.join("\n\n") : result);
    } catch (err) {
      setDebugPopoverContent("Failed to get debug analysis.");
    }
    setIsRunning(false);
  };
  const id = decodeURIComponent(useParams().id);
  const router = useRouter();

  const [currentProblem, setCurrentProblem] = useState(null);
  const [allProblems, setAllProblems] = useState([]);
  const [selectedLanguage, setSelectedLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [output, setOutput] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const loadedProblemIdRef = useRef(null);

  // Fetch problems from database
  const { data: dbProblems, isLoading: isLoadingProblems } = useQuery({
    queryKey: ["problems"],
    queryFn: problemApi.getProblems,
  });

  // Combine static and database problems
  useEffect(() => {
    const staticProblems = Object.values(PROBLEMS);
    const dynamicProblems = dbProblems?.problems || [];
    const combined = [...staticProblems, ...dynamicProblems];
    
    // Add sequence number but keep original ID
    const problemsWithSequence = combined.map((problem, index) => ({
      ...problem,
      sequenceNumber: index + 1,
    }));
    
    setAllProblems(problemsWithSequence);
    
    // Find current problem by original ID
    const problem = problemsWithSequence.find(p => p.id === id);
    if (problem) {
      setCurrentProblem(problem);
      // Only when opening a problem: the list refetches in the background, and that
      // must not replace what the user has written
      if (loadedProblemIdRef.current !== id) {
        loadedProblemIdRef.current = id;
        setCode(problem.starterCode?.[selectedLanguage] || "");
        setOutput(null);
      }
    }
  }, [id, selectedLanguage, dbProblems]);

  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
    setCode(currentProblem?.starterCode?.[newLang] || "");
    setOutput(null);
    setIsAccepted(false);
  };

  const handleProblemChange = (newProblemId) => {
    setIsAccepted(false);
    router.push(`/problem/${newProblemId}`);
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.2, y: 0.6 },
    });

    confetti({
      particleCount: 80,
      spread: 250,
      origin: { x: 0.8, y: 0.6 },
    });
  };

  const checkIfTestsPassed = (actualOutput, expectedOutput) => {
    const normalizedActual = normalizeOutput(actualOutput);
    const normalizedExpected = normalizeOutput(expectedOutput);

    return normalizedActual == normalizedExpected;
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput(null);
    setIsAccepted(false);

    const result = await executeCode(selectedLanguage, code);
    setOutput(result);
    setIsRunning(false);

    // check if code executed successfully and matches expected output

    if (result.success) {
      const expectedOutput = currentProblem?.expectedOutput?.[selectedLanguage];
      if (expectedOutput) {
        const testsPassed = checkIfTestsPassed(result.output, expectedOutput);
        
        if (testsPassed) {
          setIsAccepted(true);
          triggerConfetti();
          toast.success("All tests passed! Great job!");
        } else {
          toast.error("Tests failed. Check your output!");
        }
      }
    } else {
      toast.error("Code execution failed!");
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
              {/* Removed upper hint button, only header hint remains */}
              <ProblemDescription
                problem={currentProblem}
                currentProblemId={currentProblem?.id}
                onProblemChange={handleProblemChange}
                allProblems={allProblems}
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
