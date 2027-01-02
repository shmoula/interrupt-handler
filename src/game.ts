import { decide, gameTakesKey, toStepInput, type ControlPart, type RawInput } from "./controls";
import { createDialButton, dialPart, DIAL_BUTTON_ID, updateDialButton } from "./dial-button";
import { waitAfterFailure } from "./failure";
import { computeLayout, type Layout } from "./layout";
import { createLineList, layoutLineList, updateLineList } from "./line-list";
import { drawMap } from "./map";
import { modemPart } from "./modem";
import { applyLayout, createPage, readBottomInset, showRoom } from "./page";
import { roomFromSearch, type Room } from "./rooms";
import { screenToShow } from "./screen";
import { createStackBar, sizeStackBar, updateStackBar } from "./stack-bar";
import { updateStatusLine } from "./status-line";
import { createWalkButton, updateWalkButton, walkPart, WALK_BUTTON_ID } from "./walk-button";
import { NO_INPUT, advance, createWorld, mergeInput, type StepInput, type World } from "./world";

/** What the game needs from outside, so a demo page can pass another room and no saving. */
export interface GameOptions {
  rooms: readonly Room[];
  /** Saved progress. Nothing uses it until the progress ticket; null when saving is blocked. */
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  /** The page's query string, such as "?room=3". */
  search: string;
}

/** Each control adds its part here. */
const PARTS: readonly ControlPart[] = [walkPart, dialPart, modemPart];

/** A long pause, such as a hidden tab, must not make the game race to catch up. */
const MAX_FRAME_MS = 250;

export function startGame({ rooms, search }: GameOptions): void {
  const chosen = rooms[roomFromSearch(search, rooms.length) ?? 0];
  if (!chosen) throw new Error("There are no rooms");
  const room: Room = chosen;

  const page = createPage();
  let world: World = createWorld(room);
  let pending: StepInput = NO_INPUT;
  let waitedMs = 0;
  let layout: Layout;
  const touch = window.matchMedia("(pointer: coarse)").matches;

  const press = (id: string) => handle({ kind: "button", id });
  const walkButton = createWalkButton(page.parts.walk, () => press(WALK_BUTTON_ID));
  const dialButton = createDialButton(page.parts.dial, () => press(DIAL_BUTTON_ID));
  const lineList = createLineList(page.parts.list, room, press);
  const stackBar = createStackBar(page.parts.bar);

  function handle(input: RawInput): boolean {
    const screen = screenToShow({ current: "room" });
    const decision = decide(input, { screen, layout, world }, PARTS);
    if (decision.action) pending = mergeInput(pending, toStepInput(decision.action));
    return decision.preventDefault;
  }

  function relayout(): void {
    layout = computeLayout(
      { width: window.innerWidth, height: window.innerHeight },
      { touch, bottomInset: readBottomInset(), lineCount: room.lines.length },
    );
    showRoom(page, world.room);
    applyLayout(page, layout);
    layoutLineList(lineList, layout);
    sizeStackBar(stackBar, layout.bar.width - 4, layout.font.body);
  }

  window.addEventListener("resize", relayout);
  window.addEventListener("keydown", (event) => {
    if (handle({ kind: "key", key: event.key, repeat: event.repeat })) event.preventDefault();
  });
  // Space presses a focused button when it comes up, so that is stopped too.
  window.addEventListener("keyup", (event) => {
    if (gameTakesKey(screenToShow({ current: "room" }), event.key)) event.preventDefault();
  });
  document.addEventListener("pointerdown", (event) => {
    handle({ kind: "tap", x: event.clientX, y: event.clientY, onButton: event.target instanceof HTMLButtonElement });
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
    world = result.world;
    let restarted = false;
    if (world.failure) {
      // Until the crash screen lands, the room stands still and then starts again, exactly the same.
      const wait = waitAfterFailure(waitedMs, elapsed);
      waitedMs = wait.waitedMs;
      restarted = wait.restart;
      if (restarted) world = createWorld(room);
    }
    // An input waits for a step to use it, but never past the end of the try.
    if (result.steps > 0 || restarted || world.cleared || world.failure) pending = NO_INPUT;
    updateWalkButton(walkButton, world);
    updateDialButton(dialButton, world);
    updateLineList(lineList, world);
    updateStackBar(stackBar, world);
    updateStatusLine(page.parts.status, world);
    drawMap(page.context, world, layout.tile, layout.font.body, now);
    requestAnimationFrame(frame);
  }

  relayout();
  // Draw again once the font is there. Until then the browser's own font stands in.
  void document.fonts.load("20px VT323");
  requestAnimationFrame(frame);
}
