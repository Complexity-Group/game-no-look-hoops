# No-Look Hoops

A basketball game that teaches children aged 8 to 10 to type without looking at their hands.

You see your player from behind, facing the hoop and five players from the other team. Type the commentator's call and your player does it: *attacks downhill*, *no look pass*, *from way downtown*, *throws it down*.

## Play

Open `index.html` in a browser on a computer with a keyboard. There is nothing to install.

1. Type a name. It goes on the back of the jersey and into the calls from the 3rd quarter on.
2. Choose a girl or boy player, or skip it.
3. Pick a look: arena, club badge or street court.
4. Pick a quarter and press **Play ball**.
5. Find the bumps on F and J, and press both to tip off.

## How it teaches

| Quarter | New keys |
| --- | --- |
| Warm-up | Home row |
| 1st | Top row |
| 2nd | Bottom row, so every letter |
| 3rd | Capital letters |
| 4th | Comma, period and exclamation mark |

- **Keyboard guide.** The screen shows the next key and which finger to use, so there is no need to look down.
- **No-look mode.** The guide goes blank. It lights the next key only after a miss, or after four seconds without a key press.
- **Accuracy first.** There is no countdown, and every shot goes in. Three calls with no misses earn an extra point, the "and one". Stars depend on accuracy, not speed.
- **Coaching.** After each quarter the game names up to three keys to practise.

A tip for grown-ups: lay a light cloth over the child's hands in no-look mode.

## Three looks

| Look | What it is |
| --- | --- |
| Arena | The original design: a full arena and a keyboard guide with a color for each finger |
| Club badge | Yellow, black and red with thick outlines, and the same keyboard guide |
| Street court | A city court at sunset. It shows two hands and how far to reach, with no keyboard, so it suits children who know some keys |

The game remembers the choice. Colors for the court are in `LOOKS` at the top of `js/scene.js`; everything else is at the end of `css/style.css`. The branch `arena-original` keeps the game as it was before the other looks were added.

## Good to know

- The guide shows a US QWERTY keyboard.
- Accents in a name are kept on the jersey and dropped in the text to type. A name in another alphabet goes on the jersey, and the calls say "our star".
- The name, choices and stars are saved only in the browser. The game sends nothing anywhere.

## Change the commentary

All the calls are in `js/phrases.js`, with notes at the top. Run `npm test` (Node 18 or later) to check that each quarter uses only the keys it teaches.

| File | What it does |
| --- | --- |
| `js/phrases.js` | The calls for each quarter |
| `js/typing.js` | Finger map, typing rules and scoring |
| `js/scene.js` | The court, players and moves |
| `js/sound.js` | Sound effects |
| `js/main.js` | Menus, keyboard guide and game flow |

The fonts, Lexend, Bowlby One, Londrina Solid and Cabin Sketch, are under the SIL Open Font License. See `fonts/`.
