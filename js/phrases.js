/*
 * The words of the game. Edit this file to add or change commentary.
 *
 * Each quarter holds possessions. A possession is three calls in order:
 * bring the ball up, make a move, finish at the hoop.
 * Each call is [action, text]. {name} becomes the player's name.
 *
 * Actions for calls 1 and 2: dribble, drive, cross, spin, pass
 * Actions for call 3:        three, jumper, layup, dunk
 *
 * `keys` lists every key the quarter may use. `npm test` checks it.
 */
(function (root) {
  const HOME = "asdfghjkl ";
  const TOP = HOME + "qwertyuiop";
  const ALL = TOP + "zxcvbnm";
  const CAPS = ALL + ALL.trim().toUpperCase();

  const QUARTERS = [
    {
      id: "warmup",
      title: "Warm-up",
      teaches: "Home row",
      keys: HOME,
      possessions: [
        [["drive", "dash"], ["cross", "slash"], ["layup", "glass"]],
        [["dribble", "a dash"], ["drive", "a flash"], ["layup", "all glass"]],
        [["drive", "a flash"], ["spin", "a half dash"], ["jumper", "a glad flash"]],
        [["dribble", "half dash"], ["cross", "a slash"], ["layup", "glass falls"]],
        [["drive", "all dash"], ["cross", "all slash"], ["jumper", "all flash"]],
      ],
    },
    {
      id: "q1",
      title: "1st quarter",
      teaches: "Add the top row",
      keys: TOP,
      possessions: [
        [["dribble", "jets up the floor"], ["drive", "glides past two"], ["layup", "lays it up"]],
        [["dribble", "sets it up"], ["pass", "dishes it out"], ["three", "hits the three"]],
        [["drive", "flies up the side"], ["cross", "slips to the left"], ["dunk", "flushes it"]],
        [["dribble", "speeds up the floor"], ["pass", "feeds the post"], ["layup", "high off the glass"]],
        [["drive", "takes it to the hoop"], ["spin", "twists out of it"], ["jumper", "gets it to go"]],
      ],
    },
    {
      id: "q2",
      title: "2nd quarter",
      teaches: "Every letter",
      keys: ALL,
      possessions: [
        [["dribble", "brings it up the court"], ["cross", "crosses over"], ["three", "from way downtown"]],
        [["drive", "attacks downhill"], ["spin", "spins in the lane"], ["dunk", "throws it down"]],
        [["dribble", "breaks the press"], ["pass", "no look pass"], ["three", "nothing but net"]],
        [["drive", "pushes the fast break"], ["cross", "behind the back"], ["layup", "banks it in"]],
        [["drive", "gets downhill"], ["pass", "kicks it to the corner"], ["jumper", "knocks it down"]],
      ],
    },
    {
      id: "q3",
      title: "3rd quarter",
      teaches: "Capital letters",
      keys: CAPS,
      possessions: [
        [["dribble", "{name} brings it up"], ["drive", "Look at that first step"], ["dunk", "{name} slams it home"]],
        [["drive", "{name} goes downhill"], ["pass", "Great dish from {name}"], ["three", "Splash from deep"]],
        [["dribble", "{name} takes the rock"], ["cross", "What a crossover"], ["jumper", "{name} pulls up and scores"]],
        [["drive", "Here comes {name}"], ["spin", "Oh what a spin move"], ["layup", "{name} kisses it off the glass"]],
        [["dribble", "{name} runs the point"], ["pass", "{name} finds the open shooter"], ["three", "{name} drains the three"]],
      ],
    },
    {
      id: "q4",
      title: "4th quarter",
      teaches: "Commas, periods and !",
      keys: CAPS + ",.!",
      possessions: [
        [["dribble", "Ten seconds left, {name} has the ball."], ["cross", "A crossover, and the crowd goes wild!"], ["three", "{name} for the win, and it is good!"]],
        [["drive", "{name} is heading downhill, look out!"], ["spin", "One spin, two spins, wide open."], ["dunk", "{name} rises up, and throws it down!"]],
        [["dribble", "Tie game, and {name} slows it down."], ["pass", "A no look pass, right on the money!"], ["layup", "{name} scoops it up, off the glass, and in!"]],
        [["drive", "{name} is on the fast break."], ["cross", "Left, right, left. What moves!"], ["jumper", "{name} fades away, and it drops!"]],
        [["dribble", "The clock is ticking, here comes {name}."], ["drive", "{name} splits the defense!"], ["three", "From way downtown, nothing but net!"]],
      ],
    },
  ];

  const POINTS = { three: 3, jumper: 2, layup: 2, dunk: 2 };

  const api = { QUARTERS, POINTS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Phrases = api;
})(typeof window === "undefined" ? globalThis : window);
