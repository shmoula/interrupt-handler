/** Small symbols for the line list, drawn in code. They take the colour of the text around them. */
const SVG = (body: string): string =>
  `<svg viewBox="0 0 16 16" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICONS = {
  /** A camera lens. */
  camera: SVG('<rect x="1" y="4" width="14" height="9"/><circle cx="8" cy="8.5" r="2.6"/>'),
  /** A gun on a base. */
  turret: SVG('<rect x="1" y="9" width="8" height="4"/><path d="M9 10.5H15M9 8V12"/><path d="M4 9V6H7V9"/>'),
  /** A door frame with the leaf in it. */
  door: SVG('<path d="M3 15V1H13V15"/><rect x="6" y="3" width="4" height="12"/>'),
  /** The modem's plug: two prongs and a cable. */
  plug: SVG('<path d="M5 1V5M11 1V5"/><rect x="3" y="5" width="10" height="5"/><path d="M8 10V15"/>'),
  /** Waiting: the line is frozen. */
  hourglass: SVG('<path d="M3 1H13M3 15H13M4 1C4 6 8 7 8 8C8 9 4 10 4 15M12 1C12 6 8 7 8 8C8 9 12 10 12 15"/>'),
} as const;

export type IconName = keyof typeof ICONS;
