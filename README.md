# interrupt-handler

A small puzzle game for the browser. It is 1996 and the bunker is sealed. You are the technician, and all you have is a modem.

Cameras, turrets and doors each sit on a numbered line. Plug the modem into a line and dial. While the call lasts, more and more lines freeze, and a frozen camera is blind, so you can slip past. But every call fills the **Stack**, and the Stack never empties. A full Stack crashes the room. Your score is the Stack you used, and less is better.

## Controls

| Action | Phone or mouse | Keyboard |
|---|---|---|
| Plug the modem into a line | Tap a line in the list | Up / Down, or the line's number |
| Dial / hang up | DIAL, which reads HANG UP during a call | Space |
| Walk | WALK, or tap the next safe spot or the exit | Right arrow or Enter |
| Restart | RESTART | R |
| Hint | HINT, once it appears | H |
| Skip | SKIP, once it appears | none |
| Pause | PAUSE | P or Esc |
| Sound on/off | The sound button | M |

<!-- When the game is online, put the play link here: https://shmoula.github.io/interrupt-handler/ -->
<!-- Screenshots come from a demo level, never from a real one, so they give nothing away. -->

## Run it yourself

`npm ci --ignore-scripts`, then `npx vite`.

## Put it online

On GitHub, open **Settings → Pages** and pick **GitHub Actions** as the source. From then on every push to `main` that passes the checks is published. Until then nothing is. To publish right away, run `gh workflow run deploy.yml`.

## Licence

MIT, see [LICENSE](LICENSE).
