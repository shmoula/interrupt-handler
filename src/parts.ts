import type { ControlPart } from "./controls";
import { crashPart } from "./crash";
import { dialPart } from "./dial-button";
import { modemPart } from "./modem";
import { roomsPart } from "./rooms-screen";
import { soundPart } from "./sound-button";
import { titlePart } from "./title-screen";
import { walkPart } from "./walk-button";

/** Each control and screen adds its part here. */
export const PARTS: readonly ControlPart[] = [crashPart, walkPart, dialPart, modemPart, titlePart, roomsPart, soundPart];
