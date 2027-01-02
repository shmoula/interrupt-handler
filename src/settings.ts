// Every number the spec marks (tune) lives here, so a playtest only edits this file.
// Times are in seconds, costs in KB per second, pitches in Hz, volumes from 0 to 1.

export const STEPS_PER_SECOND = 60;

export const SETTINGS = {
  /** (tune) Tiles per second. Must give a whole number of units per step, see walking.ts. */
  walkSpeed: 2,

  /** (tune) Stages of a call. CONNECT lasts until hang-up. */
  stages: {
    dial: { seconds: 1.5, kbPerSecond: 20 },
    carrier: { seconds: 3, kbPerSecond: 20 },
    negotiate: { seconds: 3, kbPerSecond: 40 },
    connect: { seconds: null, kbPerSecond: 80 },
  },

  /** (tune) Stack at or below which a room earns silver, by room number. */
  silver: { 1: 200, 2: 240, 3: 320, 4: 410, 5: 440, 6: 520 } as Record<number, number>,

  /** (tune) Seconds the crash screen shows before the room starts again. */
  crashSeconds: 2,

  /** (tune) Seconds before a tap or key press ends the crash screen. */
  crashPressSeconds: 0.5,

  /** (tune) How often the hex picture on the crash screen changes, at most. */
  crashPicturesPerSecond: 3,

  /** (tune) Sound pitches and volumes. The volumes are first guesses. */
  sound: {
    dialToneHz: [350, 440],
    dialToneSeconds: 0.6,
    dialBeeps: 7,
    carrierHz: 2100,
    negotiateHz: [1200, 2400],
    lowPassHz: 3000,
    volume: {
      dialTone: 0.3,
      carrier: 0.25,
      negotiate: 0.22,
      negotiateHiss: 0.05,
      connect: 0.28,
      connectNoise: 0.3,
      click: 0.3,
      tick: 0.15,
      clunk: 0.35,
      buzz: 0.35,
      clear: 0.3,
    },
    turretTickHz: 1000,
    doorClunkHz: { open: 160, shut: 90 },
    buzzHz: 70,
    buzzSeconds: 0.4,
    clearBeepHz: [660, 880, 1100],
  },
} as const;
