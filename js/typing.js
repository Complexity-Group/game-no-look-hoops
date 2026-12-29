/* Typing rules and scoring. No drawing and no page code, so it can be tested in Node. */
(function (root) {
  // Which finger presses which key on a US QWERTY keyboard.
  const FINGERS = [
    { id: "l5", name: "left pinky", keys: "1qaz" },
    { id: "l4", name: "left ring finger", keys: "2wsx" },
    { id: "l3", name: "left middle finger", keys: "3edc" },
    { id: "l2", name: "left pointer", keys: "45rtfgvb" },
    { id: "r2", name: "right pointer", keys: "67yuhjnm" },
    { id: "r3", name: "right middle finger", keys: "8ik," },
    { id: "r4", name: "right ring finger", keys: "9ol." },
    { id: "r5", name: "right pinky", keys: "0p;/-'" },
    { id: "th", name: "thumb", keys: " " },
  ];

  /* What to press for a character: the key, its finger, and which Shift (if any). */
  function keyFor(ch) {
    const shifted = ch === "!" || (ch >= "A" && ch <= "Z");
    const key = ch === "!" ? "1" : ch.toLowerCase();
    const finger = FINGERS.find((f) => f.keys.includes(key)) || null;
    const shift = !shifted || !finger ? null : finger.id[0] === "l" ? "right" : "left";
    return { key, finger, shift };
  }

  /* How the finger moves from its home key, for looks that show hands and no keyboard. */
  function reachFor(ch) {
    const { key } = keyFor(ch);
    if ("0123456789".includes(key)) return "reach to the number row";
    if ("ty".includes(key)) return "reach up and in";
    if ("gh".includes(key)) return "reach in";
    if ("bn".includes(key)) return "reach down and in";
    if ("qweruiop".includes(key)) return "reach up";
    if ("zxcvm,./".includes(key)) return "reach down";
    return "";
  }

  /* Tidy what was typed in the name box. Keeps letters of any alphabet. */
  function cleanName(raw) {
    return String(raw || "")
      .normalize("NFC")
      .replace(/[^\p{L}\p{M}' -]/gu, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 12)
      .trim();
  }

  /*
   * The name as it appears in text to type: plain A to Z, first letter capital.
   * Returns "" if the name can't be typed on a US keyboard.
   */
  function typeableName(name) {
    const plain = name.normalize("NFD").replace(/\p{M}/gu, "").replace(/['-]/g, "");
    if (!/^[A-Za-z]+( [A-Za-z]+)*$/.test(plain)) return "";
    return plain[0].toUpperCase() + plain.slice(1);
  }

  /* Pick possessions for one quarter and put the name in. */
  function buildGame(quarter, name, count, random) {
    const rnd = random || Math.random;
    const pool = quarter.possessions.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const who = typeableName(name) || "Our star";
    return pool.slice(0, count).flatMap((possession) =>
      possession.map(([action, text], step) => ({
        action,
        step,
        text: text.replace(/\{name\}/g, (m, at) =>
          who === "Our star" && at > 0 ? "our star" : who),
      }))
    );
  }

  class Session {
    constructor(options) {
      this.anyCase = !!(options && options.anyCase);
      this.hits = 0;
      this.misses = 0;
      this.ms = 0;
      this.points = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.trouble = {};
      this.possessionClean = true;
      this.begin("");
    }

    begin(text) {
      this.text = text;
      this.at = 0;
      this.startedAt = null;
      this.clean = true;
      this.missedHere = false;
    }

    get next() {
      return this.text[this.at];
    }

    get progress() {
      return this.text ? this.at / this.text.length : 0;
    }

    /* Returns "hit", "miss" or "done". `now` is in milliseconds. */
    type(ch, now) {
      if (this.at >= this.text.length) return "done";
      if (this.startedAt === null) this.startedAt = now;
      const same = this.anyCase ? ch.toLowerCase() === this.next.toLowerCase() : ch === this.next;
      if (!same) {
        // Several wrong tries at one letter count once, so mashing doesn't sink a score.
        if (!this.missedHere) {
          this.misses++;
          const key = keyFor(this.next).key;
          this.trouble[key] = (this.trouble[key] || 0) + 1;
        }
        this.missedHere = true;
        this.clean = false;
        this.possessionClean = false;
        this.streak = 0;
        return "miss";
      }
      if (!this.missedHere) this.hits++;
      this.missedHere = false;
      this.at++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (this.at < this.text.length) return "hit";
      this.ms += now - this.startedAt;
      return "done";
    }

    /* Score a made basket. A possession with no misses earns an "and one". */
    score(points) {
      const andOne = this.possessionClean;
      this.points += points + (andOne ? 1 : 0);
      this.possessionClean = true;
      return andOne;
    }

    summary(charsTyped) {
      const letters = this.hits + this.misses;
      const accuracy = letters ? Math.floor((100 * this.hits) / letters) : 0;
      return {
        points: this.points,
        accuracy,
        wpm: this.ms > 0 ? Math.round(charsTyped / 5 / (this.ms / 60000)) : 0,
        bestStreak: this.bestStreak,
        stars: accuracy >= 97 ? 3 : accuracy >= 90 ? 2 : 1,
        trouble: Object.entries(this.trouble)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([key]) => key),
      };
    }
  }

  const api = { FINGERS, keyFor, reachFor, cleanName, typeableName, buildGame, Session };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Typing = api;
})(typeof window === "undefined" ? globalThis : window);
