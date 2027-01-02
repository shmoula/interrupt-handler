import { decide, type Action, type RawInput } from "./controls";
import { computeLayout, type Layout } from "./layout";
import { drawMap } from "./map";
import { applyLayout, createPage, readBottomInset, showRoom } from "./page";
import { PARTS } from "./parts";
import { roomFromSearch, type Room } from "./rooms";
import { createRoomsScreen } from "./rooms-screen";
import { clearedDestination, destinationFor, screenToShow, type Destination, type Screen } from "./screen";
import { clearRoom } from "./session";
import { loadSave, updateSave, type SaveData } from "./save";
import { toggleSound } from "./sound-button";
import { createTitleScreen } from "./title-screen";
import { createWalkButton, updateWalkButton, WALK_BUTTON_ID } from "./walk-button";
import { NO_INPUT, advance, createWorld, type StepInput, type World } from "./world";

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

/** The stack a cleared room costs. Until the call ticket lands nothing fills the stack. */
const STACK_USED = 0;

function toStepInput(action: Action | null): StepInput {
  return action?.type === "walk" ? { walk: true } : NO_INPUT;
}

export function startGame({ rooms, storage, search }: GameOptions): void {
  const direct = roomFromSearch(search, rooms.length);
  if (rooms.length === 0) throw new Error("There are no rooms");

  const page = createPage();
  let save: SaveData = loadSave(storage);
  let current: Screen = direct === null ? "title" : "room";
  let world: World | null = null;
  let pending: StepInput = NO_INPUT;
  let layout: Layout | null = null;
  const touch = window.matchMedia("(pointer: coarse)").matches;

  const press = (id: string): void => void handle({ kind: "button", id });
  const title = createTitleScreen(document.body, press, () => press("sound"));
  const roomsScreen = createRoomsScreen(document.body, rooms, press, () => press("sound"));
  const walkButton = createWalkButton(page.parts.walk, () => handle({ kind: "button", id: WALK_BUTTON_ID }));

  function relayout(): void {
    layout = computeLayout(
      { width: window.innerWidth, height: window.innerHeight },
      { touch, bottomInset: readBottomInset(), lineCount: world?.room.lines.length ?? 1 },
    );
    if (!world) return;
    showRoom(page, world.room);
    applyLayout(page, layout);
  }

  function show(destination: Destination): void {
    current = destination.screen;
    if (destination.screen === "room") {
      const room = rooms[destination.room - 1];
      if (!room) return;
      world = createWorld(room);
      pending = NO_INPUT;
      relayout();
    } else {
      world = null;
    }
    title.root.hidden = current !== "title";
    roomsScreen.root.hidden = current !== "rooms";
    page.root.hidden = current !== "room";
    roomsScreen.update(save);
  }

  function refreshSaved(): void {
    title.sound.update(save.sound);
    roomsScreen.sound.update(save.sound);
    roomsScreen.update(save);
  }

  function act(action: Action): void {
    if (action.type === "walk") {
      pending = toStepInput(action);
    } else if (action.type === "toggle-sound") {
      save = updateSave(storage, save, toggleSound);
      refreshSaved();
    } else {
      const destination = destinationFor(action, save, rooms.length);
      if (destination) show(destination);
    }
  }

  function handle(input: RawInput): boolean {
    if (!layout) return false;
    const screen = screenToShow({ current });
    const decision = decide(input, { screen, layout, world }, PARTS);
    if (decision.action) act(decision.action);
    return decision.preventDefault;
  }

  window.addEventListener("resize", relayout);
  window.addEventListener("keydown", (event) => {
    if (handle({ kind: "key", key: event.key, repeat: event.repeat })) event.preventDefault();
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
    if (world && layout && playing) {
      const result = advance(world, elapsed, pending);
      if (result.steps > 0) pending = NO_INPUT;
      world = result.world;
      updateWalkButton(walkButton, world);
      drawMap(page.context, world, layout.tile, layout.font.body, now);
      if (result.events.some((event) => event.kind === "cleared")) {
        const room = world.room.number;
        save = updateSave(storage, save, (current) => clearRoom(current, room, STACK_USED));
        refreshSaved();
        show(clearedDestination());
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
