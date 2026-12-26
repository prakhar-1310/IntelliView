import { useEffect, useRef, useState } from "react";

const TICK_MS = 45;

// each line is a list of [text, colour]
const KEYWORD = "text-secondary";
const PLAIN = "text-white/85";
const CODE = [
  [["def ", KEYWORD], ["two_sum(nums, target):", PLAIN]],
  [["    seen = {}", PLAIN]],
  [["    for ", KEYWORD], ["i, n ", PLAIN], ["in ", KEYWORD], ["enumerate(nums):", PLAIN]],
  [["        if ", KEYWORD], ["target - n ", PLAIN], ["in ", KEYWORD], ["seen:", PLAIN]],
  [["            return ", KEYWORD], ["[seen[target - n], i]", PLAIN]],
  [["        seen[n] = i", PLAIN]],
];
const lineLength = (line) => line.reduce((sum, [text]) => sum + text.length, 0);
const CODE_LENGTH = CODE.reduce((sum, line) => sum + lineLength(line), 0);

// what happens at which tick, once the code is typed
const QUESTION_AT = CODE_LENGTH + 12;
const ANSWER_AT = QUESTION_AT + 34;
const RUN_AT = ANSWER_AT + 34;
const ACCEPTED_AT = RUN_AT + 26;
const RESTART_AT = ACCEPTED_AT + 110;

function CodeLines({ typed }) {
  let left = typed;

  return CODE.map((line, index) => {
    const isCurrentLine = left > 0 && left <= lineLength(line);
    const parts = line.map(([text, colour], part) => {
      const visible = text.slice(0, Math.max(left, 0));
      left -= text.length;
      return (
        <span key={part} className={colour}>
          {visible}
        </span>
      );
    });

    return (
      <div key={index} className="h-[1.6em] whitespace-pre">
        <span className="inline-block w-6 text-white/25">{index + 1}</span>
        {parts}
        {isCurrentLine && <span className="demo-caret inline-block w-[2px] h-[1.1em] align-middle bg-secondary" />}
      </div>
    );
  });
}

function Message({ isVisible, name, children }) {
  return (
    <p className={`transition-all duration-500 motion-reduce:transition-none ${isVisible ? "opacity-100" : "opacity-0 translate-y-2"}`}>
      <span className="font-semibold text-secondary">{name}</span> {children}
    </p>
  );
}

/** A small interview that plays by itself. Decoration only, so screen readers skip it. */
export default function LiveInterviewDemo() {
  const cardRef = useRef(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTick(ACCEPTED_AT); // the finished interview, standing still
      return;
    }

    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      // only plays while someone can see it
      if (entry.isIntersecting) timer = setInterval(() => setTick((now) => (now + 1) % RESTART_AT), TICK_MS);
    });
    observer.observe(cardRef.current);

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      aria-hidden="true"
      className="rounded-lg border border-white/15 bg-[#1d0b0f]/85 backdrop-blur-md text-white shadow-2xl"
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10 text-xs text-white/80">
        <span className="font-mono">two_sum.py</span>
        <span className="flex items-center gap-2">
          <span className="demo-live size-2 rounded-full bg-secondary" />
          Live interview
        </span>
      </div>

      <div className="px-4 py-2 font-mono text-[11px] sm:text-xs leading-[1.6] overflow-hidden">
        <CodeLines typed={tick} />
      </div>

      <div className="px-4 py-2 border-t border-white/10 text-xs leading-5 text-white/75">
        <Message isVisible={tick >= QUESTION_AT} name="Interviewer">
          Why a dictionary?
        </Message>
        <Message isVisible={tick >= ANSWER_AT} name="You">
          Lookups are instant, so one pass is enough.
        </Message>
      </div>

      <div className="flex items-center justify-between px-4 h-9 border-t border-white/10 font-mono text-xs text-white/80">
        <span>{tick >= ACCEPTED_AT ? "Output: [0, 1]" : tick >= RUN_AT ? "Running..." : ""}</span>
        <span
          className={`px-2 py-0.5 rounded bg-success font-sans font-semibold text-white transition-all duration-300 motion-reduce:transition-none ${
            tick >= ACCEPTED_AT ? "opacity-100" : "opacity-0 scale-75"
          }`}
        >
          ✓ Accepted
        </span>
      </div>
    </div>
  );
}
