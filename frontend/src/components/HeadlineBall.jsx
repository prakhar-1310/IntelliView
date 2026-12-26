import { useEffect, useRef } from "react";

// Lengths are in "em", the font size of the headline, so it looks the same on every screen
const RADIUS = 0.1;
const GRAVITY = 13; // em per second²
const HEADLINE_MS = 1400; // the lines rise in first, and can only be measured when they stand still
const REST_SECONDS = 2.5; // before the next ball drops
const FRAMES_PER_SECOND = 60;

// How a letter shakes after a hit: seconds since then, and how far it is from its place (1 = fully pushed down)
const SHAKE = [
  [0, 0],
  [0.05, 1],
  [0.15, -0.6],
  [0.26, 0.35],
  [0.38, -0.18],
  [0.52, 0],
];
const NEIGHBOUR_SHAKE = 0.35; // compared with the letter that is hit

/** The letters of each line, left to right: their element, and where a ball touches them from above. */
function findLetters(title) {
  const { left, top } = title.getBoundingClientRect();
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(title);
  const canvas = document.createElement("canvas").getContext("2d");
  canvas.font = `${fontWeight} ${fontSize} ${fontFamily}`;

  return [...title.querySelectorAll("[data-line]")].map((line) => {
    const letters = [];
    const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const { data } = texts.currentNode;
      for (let i = 0; i < data.length; i++) {
        if (!data[i].trim()) continue;
        const range = document.createRange();
        range.setStart(texts.currentNode, i);
        range.setEnd(texts.currentNode, i + 1);
        const box = range.getBoundingClientRect();
        const { fontBoundingBoxAscent, actualBoundingBoxAscent } = canvas.measureText(data[i]);
        letters.push({
          element: texts.currentNode.parentElement,
          x: box.left + box.width / 2 - left,
          y: box.top + fontBoundingBoxAscent - actualBoundingBoxAscent - top,
        });
      }
    }
    return letters;
  });
}

/** Over the first line, and on each following line over the letters that stick out like a stair. */
function chooseSteps(lines, em) {
  const steps = [];
  for (const letters of lines) {
    const x = steps.at(-1)?.x ?? -Infinity;
    letters.forEach((letter, i) => {
      if (letter.x <= x + em * 0.1) return;
      const neighbours = [letters[i - 1], letters[i + 1]].filter(Boolean).map(({ element }) => element);
      steps.push({ ...letter, y: letter.y - RADIUS * em, neighbours });
    });
  }
  return steps;
}

function createFlight(title, target) {
  const em = parseFloat(getComputedStyle(title).fontSize);
  const gravity = GRAVITY * em;
  const box = title.getBoundingClientRect();
  const goalBox = target.getBoundingClientRect();
  const goal = { x: goalBox.left + goalBox.width / 2 - box.left, y: goalBox.top + goalBox.height / 2 - box.top };
  const steps = chooseSteps(findLetters(title), em);

  const frames = [];
  const hits = [];
  let time = 0;

  // one jump: up to the highest point, then down, as real gravity would do it
  const jump = (from, to, height) => {
    const highest = Math.min(from.y, to.y) - height;
    const rise = Math.sqrt((2 * (from.y - highest)) / gravity);
    const duration = rise + Math.sqrt((2 * (to.y - highest)) / gravity);
    const count = Math.ceil(duration * FRAMES_PER_SECOND);
    for (let i = 0; i < count; i++) {
      const t = (i / count) * duration;
      frames.push({
        time: time + t,
        x: from.x + ((to.x - from.x) * t) / duration,
        y: highest + (gravity * (t - rise) ** 2) / 2,
      });
    }
    time += duration;

    if (to.element) {
      const speed = Math.sqrt(2 * gravity * (to.y - highest)) / em;
      hits.push({ time, element: to.element, neighbours: to.neighbours, strength: Math.min(0.03 * speed, 0.15) });
    }
  };

  const above = title.closest("section").getBoundingClientRect().top - box.top;
  jump({ x: steps[0].x, y: above }, steps[0], 0);
  jump(steps[0], steps[0], em * 0.3);
  steps.slice(1).forEach((to, i) => {
    const from = steps[i];
    jump(from, to, em * 0.06 + (to.x - from.x) * 0.12);
  });
  jump(steps.at(-1), goal, em * 0.35);
  frames.push({ time, ...goal });

  return { frames, hits, arrival: time, total: time + REST_SECONDS, em };
}

/** Pushes a letter down and lets it swing back. `strength` is in em. Several hits on one letter add up. */
function shake(element, time, strength, total) {
  const place = (amount) => `translateY(${amount * strength}em) rotate(${amount * strength * 30}deg)`;
  return element.animate(
    [
      { offset: 0, transform: place(0) },
      ...SHAKE.map(([seconds, amount]) => ({
        offset: (time + seconds) / total,
        transform: place(amount),
        easing: "ease-in-out",
      })),
      { offset: 1, transform: place(0) },
    ],
    { duration: total * 1000, iterations: Infinity, composite: "add" }
  );
}

function play(ball, title, target) {
  const { frames, hits, arrival, total, em } = createFlight(title, target);
  const timing = { duration: total * 1000, iterations: Infinity };
  const place = ({ x, y }, scale = 1) =>
    `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${x / (RADIUS * em)}rad) scale(${scale})`;
  const end = frames.at(-1);

  return [
    ball.animate(
      [
        ...frames.map((frame) => ({ offset: frame.time / total, transform: place(frame), opacity: 1 })),
        { offset: (arrival + 0.15) / total, transform: place(end, 0.4), opacity: 0 },
        { offset: 1, transform: place(end, 0.4), opacity: 0 },
      ],
      timing
    ),
    target.animate(
      [
        { offset: 0, boxShadow: "0 0 0 0 rgba(212, 175, 55, 0)" },
        { offset: arrival / total, boxShadow: "0 0 0 0 rgba(212, 175, 55, 0)" },
        { offset: (arrival + 0.05) / total, boxShadow: "0 0 0 0 rgba(212, 175, 55, 0.8)" },
        { offset: (arrival + 1) / total, boxShadow: "0 0 0 1.5vw rgba(212, 175, 55, 0)" },
        { offset: 1, boxShadow: "0 0 0 1.5vw rgba(212, 175, 55, 0)" },
      ],
      timing
    ),
    ...hits.flatMap(({ time, element, neighbours, strength }) => [
      shake(element, time, strength, total),
      ...neighbours.map((neighbour) => shake(neighbour, time + 0.03, strength * NEIGHBOUR_SHAKE, total)),
    ]),
  ];
}

/** Text whose letters can move one by one. The headline needs an aria-label, or it is read out letter by letter. */
export function Letters({ children }) {
  return [...children].map((letter, i) =>
    letter === " " ? (
      " "
    ) : (
      <span key={i} className="inline-block">
        {letter}
      </span>
    )
  );
}

/**
 * A ball that drops onto the headline, tumbles down its lines and shakes the letters it hits, until it lands in the
 * symbol at the end. Decoration only. Belongs inside the headline: its lines are marked with data-line, its texts
 * are in <Letters>, and the symbol is marked with data-ball-target.
 */
export default function HeadlineBall() {
  const ballRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ball = ballRef.current;
    const title = ball.parentElement;
    let animations = [];
    let timer;

    const stop = () => {
      clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
    };
    // the way over the letters is measured again whenever the size of the headline changes
    const observer = new ResizeObserver(() => {
      stop();
      timer = setTimeout(() => {
        animations = play(ball, title, title.querySelector("[data-ball-target]"));
      }, HEADLINE_MS);
    });
    observer.observe(title);

    return () => {
      observer.disconnect();
      stop();
    };
  }, []);

  return (
    <span
      ref={ballRef}
      aria-hidden="true"
      className="absolute left-0 top-0 z-10 rounded-full bg-secondary opacity-0 pointer-events-none"
      style={{ width: `${RADIUS * 2}em`, height: `${RADIUS * 2}em` }}
    >
      {/* an off-centre spot, so that you can see the ball roll */}
      <span className="absolute left-[18%] top-[18%] size-[32%] rounded-full bg-primary/70" />
    </span>
  );
}
