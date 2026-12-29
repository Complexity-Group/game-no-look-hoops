const test = require("node:test");
const assert = require("node:assert");
const { QUARTERS, POINTS } = require("../js/phrases.js");
const { keyFor, reachFor, cleanName, typeableName, buildGame, Session } = require("../js/typing.js");

test("every call uses only the keys its quarter teaches", () => {
  for (const q of QUARTERS) {
    for (const [, text] of q.possessions.flat()) {
      const extra = [...text.replace(/\{name\}/g, "")].filter((c) => !q.keys.includes(c));
      assert.deepEqual(extra, [], `${q.title}: "${text}"`);
    }
  }
});

test("every possession is two moves and then a shot", () => {
  const moves = ["dribble", "drive", "cross", "spin", "pass"];
  for (const p of QUARTERS.flatMap((q) => q.possessions)) {
    assert.equal(p.length, 3);
    assert.ok(moves.includes(p[0][0]) && moves.includes(p[1][0]));
    assert.ok(p[2][0] in POINTS);
  }
});

test("every character has a finger", () => {
  for (const [, text] of QUARTERS.flatMap((q) => q.possessions.flat())) {
    for (const c of text.replace(/\{name\}/g, "")) assert.ok(keyFor(c).finger, c);
  }
});

test("Shift is on the other hand", () => {
  assert.equal(keyFor("A").shift, "right");
  assert.equal(keyFor("L").shift, "left");
  assert.deepEqual([keyFor("!").key, keyFor("!").shift], ["1", "right"]);
  assert.equal(keyFor("a").shift, null);
});

test("names are tidied and made typeable", () => {
  assert.equal(cleanName("  Maya <b>7 "), "Maya b");
  assert.equal(typeableName("zoë"), "Zoe");
  assert.equal(typeableName("Mary-Jo"), "MaryJo");
  assert.equal(typeableName("Юля"), "");
  assert.equal(typeableName(""), "");
});

test("a game has nine calls, with the name in place", () => {
  const calls = buildGame(QUARTERS[3], "Maya", 3);
  assert.equal(calls.length, 9);
  assert.ok(calls.some((c) => c.text.includes("Maya")));
  assert.ok(buildGame(QUARTERS[4], "", 5).every((c) => !/[{}]/.test(c.text)));
});

test("typing: hits, one miss per letter, and the and-one", () => {
  const s = new Session();
  s.begin("ab");
  assert.equal(s.type("a", 0), "hit");
  assert.equal(s.type("x", 10), "miss");
  assert.equal(s.type("y", 20), "miss");
  assert.equal(s.type("b", 6000), "done");
  assert.equal(s.misses, 1);
  assert.equal(s.score(3), false);
  assert.equal(s.points, 3);
  s.begin("a");
  s.type("a", 7000);
  assert.equal(s.score(2), true);
  assert.equal(s.points, 6);
  assert.deepEqual(s.summary(3).trouble, ["b"]);
  assert.equal(s.summary(3).accuracy, 66);
});

test("capitals matter only when the quarter teaches them", () => {
  const strict = new Session();
  strict.begin("A");
  assert.equal(strict.type("a", 0), "miss");
  const easy = new Session({ anyCase: true });
  easy.begin("a");
  assert.equal(easy.type("A", 0), "done");
});

test("the reach tells apart keys that share a finger", () => {
  assert.deepEqual(["e", "d", "c"].map(reachFor), ["reach up", "", "reach down"]);
  for (const cols of ["rftgvb", "yhnujm", "qaz", "wsx", "edc", "ik,", "ol."]) {
    const said = [...cols].map(reachFor);
    assert.equal(new Set(said).size, said.length, cols);
  }
});
