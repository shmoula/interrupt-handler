import type { ControlPart } from "./controls";
import { dialPart } from "./dial-button";
import { modemPart } from "./modem";
import { resultsPart } from "./results-screen";
import { roomsPart } from "./rooms-screen";
import { soundPart } from "./sound-button";
import { titlePart } from "./title-screen";
import { walkPart } from "./walk-button";

/** Each control and screen adds its part here. */
export const PARTS: readonly ControlPart[] = [walkPart, dialPart, modemPart, titlePart, roomsPart, resultsPart, soundPart];
