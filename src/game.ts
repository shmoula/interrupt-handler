import { decide, type Action, type ControlPart, type RawInput } from "./controls";
import { computeLayout, type Layout } from "./layout";
import { drawMap } from "./map";
import { applyLayout, createPage, readBottomInset, showRoom } from "./page";
import { roomFromSearch, type Room } from "./rooms";
import { screenToShow } from "./screen";
import { createWalkButton, updateWalkButton, walkPart, WALK_BUTTON_ID } from "./walk-button";
import { NO_INPUT, advance, createWorld, type StepInput, type World } from "./world";

/** What the game needs from outside, so a demo page can pass another room and no saving. */
export interface GameOptions {
  rooms: readonly Room[];
  /** Saved progress. Nothing uses it until the progress ticket; null when saving is blocked. */
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  /** The page's query string, such as "?room=3". */
  search: string;
}

/** Each control adds its part here. */
const PARTS: readonly ControlPart[] = [walkPart];

/** A long pause, such as a hidden tab, must not make the game race to catch up. */
const MAX_FRAME_MS = 250;

function toStepInput(action: Action | null): StepInput {
  return action?.type === "walk" ? { walk: true } : NO_INPUT;
}

export function startGame({ rooms, search }: GameOptions): void {
  const chosen = rooms[roomFromSearch(search, rooms.length) ?? 0];
  if (!chosen) throw new Error("There are no rooms");
  const room: Room = chosen;

  const page = createPage();
  let world: World = createWorld(room);
  let pending: StepInput = NO_INPUT;
  let layout: Layout;
  const touch = window.matchMedia("(pointer: coarse)").matches;

  const walkButton = createWalkButton(page.parts.walk, () => handle({ kind: "button", id: WALK_BUTTON_ID }));

  function handle(input: RawInput): boolean {
    const screen = screenToShow({ current: "room" });
    const decision = decide(input, { screen, layout, world }, PARTS);
    if (decision.action) pending = toStepInput(decision.action);
    return decision.preventDefault;
  }

  function relayout(): void {
    layout = computeLayout(
      { width: window.innerWidth, height: window.innerHeight },
      { touch, bottomInset: readBottomInset(), lineCount: room.lines.length },
    );
    showRoom(page, world.room);
    applyLayout(page, layout);
  }

  window.addEventListener("resize", relayout);
  window.addEventListener("keydown", (event) => {
    if (handle({ kind: "key", key: event.key, repeat: event.repeat })) event.preventDefault();
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof HTMLButtonElement) return;
    handle({ kind: "tap", x: event.clientX, y: event.clientY });
  });
  // Nothing pinches, long-presses or opens a menu.
  document.addEventListener("contextmenu", (event) => event.preventDefault());
  document.addEventListener("gesturestart", (event) => event.preventDefault());
  document.addEventListener("selectstart", (event) => event.preventDefault());

  let last: number | null = null;
  function frame(now: number): void {
    const elapsed = last === null ? 0 : Math.min(now - last, MAX_FRAME_MS);
    last = now;
    const result = advance(world, elapsed, pending);
    if (result.steps > 0) pending = NO_INPUT;
    world = result.world;
    updateWalkButton(walkButton, world);
    drawMap(page.context, world, layout.tile, layout.font.body, now);
    requestAnimationFrame(frame);
  }

  relayout();
  // Draw again once the font is there. Until then the browser's own font stands in.
  void document.fonts.load("20px VT323");
  requestAnimationFrame(frame);
}
