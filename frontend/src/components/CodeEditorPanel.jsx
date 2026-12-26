import Editor from "@monaco-editor/react";
import { Loader2Icon, PlayIcon, BugIcon, InfoIcon } from "lucide-react";
import { LANGUAGES } from "../lib/languages";
import { useState } from "react";

function CodeEditorPanel({
  selectedLanguage,
  code,
  isRunning,
  onLanguageChange,
  onCodeChange,
  onRunCode,
  onDebugCode,
  debugBtnRef,
  readOnly = false,
}) {
  const [showInfo, setShowInfo] = useState(false);

  return (
    <div className="h-full bg-gray-200 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-white border-b border-black/10 relative">
        <div className="flex items-center gap-3">
          <img
            src={LANGUAGES[selectedLanguage].icon}
            alt={LANGUAGES[selectedLanguage].name}
            className="size-6"
          />
          <select className="px-3 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50" value={selectedLanguage} disabled={readOnly} onChange={onLanguageChange}>
            {Object.entries(LANGUAGES).map(([key, lang]) => (
              <option key={key} value={key}>
                {lang.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <button
              onClick={() => setShowInfo(!showInfo)}
              className="p-1 rounded-full text-gray-500 hover:bg-gray-100 transition-colors"
              title="Compiler Info"
            >
              <InfoIcon className="size-4" />
            </button>
            {showInfo && (
              <div className="absolute top-full left-0 mt-2 w-64 p-3 bg-white border border-gray-200 rounded-lg shadow-lg z-10 text-xs text-gray-600">
                Code runs in an online sandbox without internet access (Python 3.14, Java 21, C++20). A run usually takes 1 to 3 seconds and may last up to 10. Avoid putting passwords or private data in it.
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onDebugCode && (
            <button
              ref={debugBtnRef}
              className="px-3 py-1.5 bg-gray-100 border border-gray-300 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isRunning}
              onClick={onDebugCode}
            >
              <BugIcon className="size-4" />
              Debug
            </button>
          )}
          <button className="px-3 py-1.5 bg-primary text-white hover:bg-primary/90 rounded-lg transition-colors text-sm font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed" disabled={isRunning || readOnly} onClick={onRunCode}>
            {isRunning ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <PlayIcon className="size-4" />
                Run Code
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Editor
          height={"100%"}
          language={selectedLanguage}
          value={code}
          onChange={onCodeChange}
          theme="vs-dark"
          options={{
            readOnly,
            fontSize: 16,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            minimap: { enabled: false },
          }}
        />
      </div>
    </div>
  );
}
export default CodeEditorPanel;
