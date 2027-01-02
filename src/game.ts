import { decide, gameTakesKey, toStepInput, type Action, type RawInput } from "./controls";
import { createDialButton, DIAL_BUTTON_ID, updateDialButton } from "./dial-button";
import { waitAfterFailure } from "./failure";
import { computeLayout, type Layout } from "./layout";
import { createLineList, layoutLineList, updateLineList, type LineList } from "./line-list";
import { drawMap } from "./map";
import { applyLayout, createPage, readBottomInset, showRoom } from "./page";
import { PARTS } from "./parts";
import { roomFromSearch } from "./rooms";
import { createResultsScreen, resultsText } from "./results-screen";
import { createRoomsScreen } from "./rooms-screen";
import { clearedDestination, destinationFor, screenToShow, type Destination, type Screen } from "./screen";
import { clearRoom } from "./session";
import { loadSave, updateSave, type SaveData } from "./save";
import { toggleSound } from "./sound-button";
import { createStackBar, sizeStackBar, updateStackBar } from "./stack-bar";
import { stackKb } from "./stack";
import { updateStatusLine } from "./status-line";
import { createTitleScreen } from "./title-screen";
import { createWalkButton, updateWalkButton, WALK_BUTTON_ID } from "./walk-button";
import { NO_INPUT, advance, createWorld, mergeInput, type StepInput, type World } from "./world";
import type { Room } from "./rooms";

/** What the game needs from outside, so a demo page can pass another room and no saving. */
export interface GameOptions {
  rooms: readonly Room[];
  /** Saved progress; null when saving is blocked. */
  storage: Pick<Storage, "getItem" | "setItem"> | null;
  /** The page's query string, such as "?room=3". */
  search: string;
}

/** A long pause, such as a hidden tab, must not make the game race to catch up. */
const MAX_FRAME_MS = 250;

export function startGame({ rooms, storage, search }: GameOptions): void {
  const direct = roomFromSearch(search, rooms.length);
  if (rooms.length === 0) throw new Error("There are no rooms");

  const page = createPage();
  let save: SaveData = loadSave(storage);
  let current: Screen = direct === null ? "title" : "room";
  let world: World | null = null;
  let pending: StepInput = NO_INPUT;
  let waitedMs = 0;
  let resultsRoom: number | undefined;
  let layout: Layout | null = null;
  let lineList: LineList | null = null;
  const touch = window.matchMedia("(pointer: coarse)").matches;

  const press = (id: string): void => void handle({ kind: "button", id });
  const title = createTitleScreen(document.body, press, () => press("sound"));
  const roomsScreen = createRoomsScreen(document.body, rooms, press, () => press("sound"));
  const resultsScreen = createResultsScreen(document.body, press);
  const walkButton = createWalkButton(page.parts.walk, () => press(WALK_BUTTON_ID));
  const dialButton = createDialButton(page.parts.dial, () => press(DIAL_BUTTON_ID));
  const stackBar = createStackBar(page.parts.bar);

  function relayout(): void {
    layout = computeLayout(
      { width: window.innerWidth, height: window.innerHeight },
      { touch, bottomInset: readBottomInset(), lineCount: world?.room.lines.length ?? 1 },
    );
    if (!world || !lineList) return;
    showRoom(page, world.room);
    applyLayout(page, layout);
    layoutLineList(lineList, layout);
    sizeStackBar(stackBar, layout.bar.width - 4, layout.font.body);
  }

  function show(destination: Destination): void {
    current = destination.screen;
    world = null;
    resultsRoom = undefined;
    const cleared = destination.screen === "results" ? rooms[destination.room - 1] : undefined;
    if (destination.screen === "results" && cleared) {
      resultsScreen.show(resultsText(save, cleared, destination.stack, rooms.length));
      resultsRoom = destination.room;
    }
    const room = destination.screen === "room" ? rooms[destination.room - 1] : undefined;
    if (room) {
      world = createWorld(room);
      lineList = createLineList(page.parts.list, room, press);
      pending = NO_INPUT;
      waitedMs = 0;
      relayout();
    }
    title.root.hidden = current !== "title";
    roomsScreen.root.hidden = current !== "rooms";
    resultsScreen.root.hidden = current !== "results";
    page.root.hidden = current !== "room";
    roomsScreen.update(save);
  }

  function refreshSaved(): void {
    title.sound.update(save.sound);
    roomsScreen.sound.update(save.sound);
    roomsScreen.update(save);
  }

  function act(action: Action): void {
    if (action.type === "toggle-sound") {
      save = updateSave(storage, save, toggleSound);
      refreshSaved();
      return;
    }
    const destination = destinationFor(action, save, rooms.length);
    if (destination) show(destination);
    else pending = mergeInput(pending, toStepInput(action));
  }

  function handle(input: RawInput): boolean {
    if (!layout) return false;
    const context = { screen: screenToShow({ current }), layout, world, resultsRoom };
    const decision = decide(input, context, PARTS);
    if (decision.action) act(decision.action);
    return decision.preventDefault;
  }

  window.addEventListener("resize", relayout);
  window.addEventListener("keydown", (event) => {
    if (handle({ kind: "key", key: event.key, repeat: event.repeat })) event.preventDefault();
  });
  // Space presses a focused button when it comes up, so that is stopped too.
  window.addEventListener("keyup", (event) => {
    if (gameTakesKey(screenToShow({ current }), event.key)) event.preventDefault();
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
    const playing = current === "room" && world !== null;
    const elapsed = last === null || !playing ? 0 : Math.min(now - last, MAX_FRAME_MS);
    last = now;
    if (world && layout && lineList && playing) {
      const result = advance(world, elapsed, pending);
      world = result.world;
      let restarted = false;
      if (world.failure) {
        // Until the crash screen lands, the room stands still and then starts again, exactly the same.
        const wait = waitAfterFailure(waitedMs, elapsed);
        waitedMs = wait.waitedMs;
        restarted = wait.restart;
        if (restarted) world = createWorld(world.room);
      }
      // An input waits for a step to use it, but never past the end of the try.
      if (result.steps > 0 || restarted || world.cleared || world.failure) pending = NO_INPUT;
      updateWalkButton(walkButton, world);
      updateDialButton(dialButton, world);
      updateLineList(lineList, world);
      updateStackBar(stackBar, world);
      updateStatusLine(page.parts.status, world);
      drawMap(page.context, world, layout.tile, layout.font.body, now);
      if (result.events.some((event) => event.kind === "cleared")) {
        const { room, stack } = { room: world.room.number, stack: stackKb(world.stack) };
        save = updateSave(storage, save, (saved) => clearRoom(saved, room, stack));
        refreshSaved();
        show(clearedDestination(room, stack));
      }
    }
    requestAnimationFrame(frame);
  }

  title.sound.update(save.sound);
  roomsScreen.sound.update(save.sound);
  relayout();
  // A room opened with ?room=N unlocks nothing: nothing is saved until it is cleared.
  show(direct === null ? { screen: "title" } : { screen: "room", room: direct + 1 });
  // Draw again once the font is there. Until then the browser's own font stands in.
  void document.fonts.load("20px VT323");
  requestAnimationFrame(frame);
}
