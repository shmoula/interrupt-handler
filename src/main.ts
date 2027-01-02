import { startGame } from "./game";
import { ROOMS } from "./rooms";

// This file only starts the game and connects its parts. Everything else has a file of its own.
function savedGames(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // Saving is blocked: the game works without it.
  }
}

startGame({ rooms: ROOMS, storage: savedGames(), search: window.location.search });
