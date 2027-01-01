import { startScreen } from "./start-screen";

// This file only starts the game and connects its parts. Everything else has a file of its own.
const canvas = document.querySelector<HTMLCanvasElement>("#game");
const context = canvas?.getContext("2d");
if (!canvas || !context) throw new Error("This browser can't draw the game");

startScreen(canvas, context);
