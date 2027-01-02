import "./results-screen.css";
import type { ControlPart } from "./controls";
import { medalFor, nextTarget, type Medal, type Progress } from "./progress";
import type { Room } from "./rooms";
import { logLine } from "./sentinel-log";

/** RETRY, NEXT and ROOMS on the results screen. Each one opens a screen the existing actions already know. */
export const resultsPart: ControlPart = (input, { screen, resultsRoom }) => {
  if (screen !== "results" || input.kind !== "button" || resultsRoom === undefined) return null;
  if (input.id === "retry") return { type: "open-room", room: resultsRoom };
  if (input.id === "next") return { type: "open-room", room: resultsRoom + 1 };
  if (input.id === "rooms") return { type: "show-rooms" };
  return null;
};

export interface ResultsText {
  heading: string;
  /** "STACK 290". */
  stack: string;
  /** The medal for the stack just used. */
  medal: Medal;
  /** "BEST 290": the lowest stack, including this one. */
  best: string;
  /** "SILVER 320", "GOLD 220" or GOLD REACHED, from the stack just used. */
  next: string;
  advice: string;
  logHeading: string;
  log: string;
  /** YOU GOT OUT, only after the last room. */
  escape: string | null;
  hasNext: boolean;
}

/** What the results screen shows. `progress` already holds the clear that was just saved. */
export function resultsText(progress: Progress, room: Room, stack: number, roomCount: number): ResultsText {
  const best = progress.best[room.number] ?? stack;
  const last = room.number >= roomCount;
  return {
    heading: "ROOM CLEAR",
    stack: `STACK ${stack}`,
    medal: medalFor(stack, room.gold, room.silver),
    best: `BEST ${Math.min(best, stack)}`,
    next: nextTarget(stack, room.gold, room.silver),
    advice: "LESS STACK IS BETTER",
    logHeading: "SENTINEL LOG",
    log: logLine(room.number),
    escape: last ? "YOU GOT OUT" : null,
    hasNext: !last,
  };
}

export interface ResultsScreen {
  root: HTMLElement;
  /** Fills the screen for a cleared room. */
  show(text: ResultsText): void;
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ""): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

export function createResultsScreen(parent: HTMLElement, onButton: (id: string) => void): ResultsScreen {
  const root = element("main", "screen results-screen");
  const heading = element("h1", "");
  const escape = element("p", "escape");
  const stack = element("p", "stack");
  const medal = element("p", "medal");
  const best = element("p", "best");
  const next = element("p", "next");
  const advice = element("p", "advice");
  const logHeading = element("h2", "log-heading");
  const log = element("p", "log");
  const buttons = element("div", "buttons");
  const button = (id: string, label: string): HTMLButtonElement => {
    const b = element("button", "", label);
    b.type = "button";
    b.addEventListener("click", () => onButton(id));
    buttons.append(b);
    return b;
  };
  button("retry", "RETRY");
  const nextButton = button("next", "NEXT");
  button("rooms", "ROOMS");
  root.append(heading, escape, stack, medal, best, next, advice, logHeading, log, buttons);
  parent.append(root);

  function show(text: ResultsText): void {
    heading.textContent = text.heading;
    escape.textContent = text.escape ?? "";
    escape.hidden = text.escape === null;
    stack.textContent = text.stack;
    medal.className = `medal medal-${text.medal}`;
    medal.textContent = text.medal.toUpperCase();
    best.textContent = text.best;
    next.textContent = text.next;
    advice.textContent = text.advice;
    logHeading.textContent = text.logHeading;
    log.textContent = text.log;
    nextButton.hidden = !text.hasNext;
  }
  return { root, show };
}
