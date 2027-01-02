import type { ControlPart } from "./controls";
import { cardState, type Medal, type Progress } from "./progress";
import type { Room } from "./rooms";
import { createSoundButton, type SoundButton } from "./sound-button";

const CARD_PREFIX = "card-";

/** BACK and the cards on the rooms screen. */
export const roomsPart: ControlPart = (input, { screen }) => {
  if (screen !== "rooms" || input.kind !== "button") return null;
  if (input.id === "back") return { type: "back" };
  if (input.id.startsWith(CARD_PREFIX)) {
    const room = Number(input.id.slice(CARD_PREFIX.length));
    return Number.isInteger(room) ? { type: "open-room", room } : null;
  }
  return null;
};

export interface CardText {
  medal: Medal | null;
  /** "BEST 210", NEW, SKIPPED or LOCKED. */
  status: string;
}

export function cardText(progress: Progress, room: number, gold: number, silver: number): CardText {
  const state = cardState(progress, room, gold, silver);
  switch (state.kind) {
    case "medal":
      return { medal: state.medal, status: `BEST ${state.best}` };
    case "new":
      return { medal: null, status: "NEW" };
    case "skipped":
      return { medal: null, status: "SKIPPED" };
    case "locked":
      return { medal: null, status: "LOCKED" };
  }
}

export interface RoomsScreen {
  root: HTMLElement;
  sound: SoundButton;
  /** Redraws the cards from the progress. */
  update(progress: Progress): void;
}

function line(className: string, text: string): HTMLElement {
  const el = document.createElement("span");
  el.className = className;
  el.textContent = text;
  return el;
}

export function createRoomsScreen(
  parent: HTMLElement,
  rooms: readonly Room[],
  onButton: (id: string) => void,
  onSound: () => void,
): RoomsScreen {
  const root = document.createElement("main");
  root.className = "screen rooms-screen";
  const heading = document.createElement("h1");
  heading.textContent = "ROOMS";
  const grid = document.createElement("div");
  grid.className = "cards";
  const cards = rooms.map((room) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "card";
    card.addEventListener("click", () => onButton(`${CARD_PREFIX}${room.number}`));
    grid.append(card);
    return card;
  });
  const buttons = document.createElement("div");
  buttons.className = "buttons";
  const back = document.createElement("button");
  back.type = "button";
  back.textContent = "BACK";
  back.addEventListener("click", () => onButton("back"));
  buttons.append(back);
  const sound = createSoundButton(buttons, onSound);
  root.append(heading, grid, buttons);
  parent.append(root);

  function update(progress: Progress): void {
    rooms.forEach((room, i) => {
      const card = cards[i];
      if (!card) return;
      const text = cardText(progress, room.number, room.gold, room.silver);
      const title = `${room.number} ${room.name}`;
      const parts = [line("card-name", title)];
      if (text.medal) parts.push(line(`medal medal-${text.medal}`, text.medal.toUpperCase()));
      parts.push(line("card-status", text.status));
      card.replaceChildren(...parts);
      card.disabled = text.status === "LOCKED";
      const medal = text.medal ? `${text.medal}, ` : "";
      card.setAttribute("aria-label", `Room ${title}, ${medal}${text.status.toLowerCase()}`);
    });
  }
  return { root, sound, update };
}
