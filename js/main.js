/* The page: menus, the keyboard guide and the flow of a game. */
(function () {
  const { QUARTERS, POINTS } = window.Phrases;
  const { keyFor, reachFor, cleanName, buildGame, Session } = window.Typing;
  const POSSESSIONS = 3;
  const STORE = "no-look-hoops";
  const $ = (id) => document.getElementById(id);

  const sound = new window.Sound();
  const scene = new window.Scene($("court"), sound);

  const saved = load();
  const state = { screen: "menu", quarter: 0, ready: new Set(), session: null, calls: [], index: 0, typed: 0, busy: false, run: 0 };
  let hintTimer = 0;

  /* ---------- saved on this device only ---------- */

  function load() {
    const base = { name: "", gender: "", guide: "show", look: "arena", quarter: 0, sound: true, stars: {} };
    try {
      return Object.assign(base, JSON.parse(localStorage.getItem(STORE)) || {});
    } catch (e) {
      return base;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch (e) {
      /* Private windows may refuse. The game still works. */
    }
  }

  /* ---------- menu ---------- */

  const LOOKS = [["arena", "Arena"], ["badge", "Club badge"], ["street", "Street court"]];

  /* The street court shows words and hands on the court itself when there is room. */
  function applyLook() {
    if (!LOOKS.some(([id]) => id === saved.look)) saved.look = "arena";
    document.body.dataset.look = saved.look;
    scene.setTheme(saved.look);
    scene.split = saved.look === "street" && state.screen === "play" && innerWidth > 760;
  }
  addEventListener("resize", applyLook);

  function show(screen) {
    state.screen = screen;
    document.body.dataset.screen = screen;
    ["menu", "play", "result"].forEach((id) => ($(id).hidden = id !== screen));
    $("hud").hidden = screen !== "play";
    applyLook();
  }

  function starText(n) {
    return "★".repeat(n) + "☆".repeat(3 - n);
  }

  function drawMenu() {
    $("name").value = saved.name;
    document.querySelectorAll('input[name="gender"]').forEach((r) => (r.checked = r.value === saved.gender));
    document.querySelectorAll('input[name="guide"]').forEach((r) => (r.checked = r.value === saved.guide));
    $("looks").innerHTML = LOOKS.map(([id, title]) =>
      `<label><input type="radio" name="look" value="${id}" ${id === saved.look ? "checked" : ""}><span class="look ${id}"><i></i>${title}</span></label>`).join("");
    $("quarters").innerHTML = QUARTERS.map((q, i) => {
      const n = saved.stars[q.id] || 0;
      return `<label><input type="radio" name="quarter" value="${i}" ${i === saved.quarter ? "checked" : ""}>
        <span><b>${q.title}</b><small>${q.teaches}</small><i aria-label="${n} of 3 stars">${starText(n)}</i></span></label>`;
    }).join("");
    scene.setLook({ name: saved.name, gender: saved.gender });
  }

  $("name").addEventListener("input", (e) => {
    saved.name = cleanName(e.target.value);
    scene.setLook({ name: saved.name });
    save();
  });
  $("menu").addEventListener("change", (e) => {
    const { name, value } = e.target;
    if (name === "gender") saved.gender = value;
    if (name === "guide") saved.guide = value;
    if (name === "look") {
      saved.look = value;
      applyLook();
    }
    if (name === "quarter") saved.quarter = Number(value);
    scene.setLook({ gender: saved.gender });
    save();
  });
  $("menu").addEventListener("submit", (e) => {
    e.preventDefault();
    startQuarter(saved.quarter);
  });

  function drawSound() {
    sound.on = saved.sound;
    $("sound").textContent = saved.sound ? "Sound on" : "Sound off";
    $("sound").setAttribute("aria-pressed", String(saved.sound));
  }
  $("sound").addEventListener("click", (e) => {
    saved.sound = !saved.sound;
    save();
    drawSound();
    sound.wake();
    e.currentTarget.blur();
  });

  $("quit").addEventListener("click", toMenu);
  $("change").addEventListener("click", toMenu);
  $("again").addEventListener("click", () => startQuarter(state.quarter));
  $("next").addEventListener("click", () => startQuarter(state.quarter + 1));

  function toMenu() {
    state.run++;
    clearTimeout(hintTimer);
    scene.reset();
    scene.curtainTo = 0;
    drawMenu();
    show("menu");
  }

  /* ---------- keyboard guide ---------- */

  function drawKeyboard(withNumbers) {
    const rows = [..."qwertyuiop"].join(" ") + "|" + [..."asdfghjkl;"].join(" ") + "|shiftL z x c v b n m , . / shiftR|space";
    const all = (withNumbers ? "1 2 3 4 5 6 7 8 9 0|" : "") + rows;
    $("keys").innerHTML = all.split("|").map((row) =>
      `<div>${row.split(" ").map((k) => {
        const wide = { shiftL: "Shift", shiftR: "Shift", space: "Space" }[k];
        const f = wide ? { shiftL: "l5", shiftR: "r5", space: "th" }[k] : keyFor(k).finger.id;
        const label = k === "1" ? "1 !" : wide || k.toUpperCase();
        return `<kbd data-k="${k}" class="${f}${wide ? " wide" : ""}${k === "f" || k === "j" ? " bump" : ""}">${label}</kbd>`;
      }).join("")}</div>`).join("");
  }

  function drawHands() {
    const heights = { 5: 30, 4: 44, 3: 50, 2: 43 };
    const hand = (side) => {
      const x = (n) => (side === "l" ? (5 - n) * 17 : 14 + (n - 2) * 17);
      const fingers = [5, 4, 3, 2].map((n) =>
        `<rect class="${side}${n}" x="${x(n) + 2}" y="${56 - heights[n]}" width="14" height="${heights[n] + 14}" rx="7"/>`).join("");
      const thumb = side === "l"
        ? '<rect class="th" x="66" y="58" width="14" height="34" rx="7" transform="rotate(32 73 75)"/>'
        : '<rect class="th" x="4" y="58" width="14" height="34" rx="7" transform="rotate(-32 11 75)"/>';
      return fingers + thumb + `<rect class="palm" x="${side === "l" ? 2 : 16}" y="56" width="65" height="40" rx="14"/>`;
    };
    $("handL").innerHTML = hand("l");
    $("handR").innerHTML = hand("r");
  }

  function point(ch) {
    document.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));
    const { key, finger, shift } = keyFor(ch);
    const light = (sel) => document.querySelectorAll(sel).forEach((el) => el.classList.add("on"));
    light(`kbd[data-k="${key === " " ? "space" : key}"]`);
    if (finger) light(`.hand .${finger.id}`);
    if (shift) {
      light(`kbd[data-k="${shift === "left" ? "shiftL" : "shiftR"}"]`);
      light(`.hand .${shift === "left" ? "l5" : "r5"}`);
    }
    const label = ch === " " ? "Space" : ch;
    const reach = saved.look === "street" ? reachFor(ch) : "";
    $("tip").textContent = finger
      ? `${label}: ${finger.name}${reach ? `, ${reach}` : ""}${shift ? `, hold ${shift} Shift` : ""}`
      : label;
  }

  /* In no-look mode the guide stays blank until the player misses or gets stuck. */
  function guideNext(missed) {
    clearTimeout(hintTimer);
    const ch = state.session.next;
    if (!ch) return;
    const hide = saved.guide === "hide" && !missed;
    $("play").classList.toggle("nolook", hide);
    if (hide) {
      document.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));
      $("tip").textContent = "Eyes on the court. Feel for F and J.";
      hintTimer = setTimeout(() => {
        if (state.screen === "play" && !state.busy) guideNext(true);
      }, 4000);
    } else point(ch);
  }

  /* ---------- playing ---------- */

  function startQuarter(i) {
    const quarter = QUARTERS[i];
    state.run++;
    state.quarter = i;
    saved.quarter = i;
    save();
    state.calls = buildGame(quarter, saved.name, POSSESSIONS);
    state.session = new Session({ anyCase: !/[A-Z]/.test(quarter.keys) });
    state.index = 0;
    state.typed = 0;
    state.busy = false;
    state.ready.clear();
    sound.wake();
    scene.reset();
    scene.curtainTo = 0;
    drawKeyboard(quarter.keys.includes("!"));
    $("quarterName").textContent = quarter.title;
    $("caps").hidden = true;
    $("shout").textContent = "";
    show("play");
    document.activeElement.blur();
    $("play").classList.remove("nolook");
    $("call").innerHTML = "<b>Find the bumps on F and J with your pointers. Press both to tip off!</b>";
    document.querySelectorAll(".on").forEach((el) => el.classList.remove("on"));
    document.querySelectorAll('kbd[data-k="f"],kbd[data-k="j"],.hand .l2,.hand .r2').forEach((el) => el.classList.add("on"));
    $("tip").textContent = "Eyes on the court, not on your hands.";
    state.waiting = true;
    drawHud();
  }

  function nextCall() {
    const call = state.calls[state.index];
    state.session.begin(call.text);
    scene.play(call.action);
    drawCall();
    drawHud();
    guideNext(false);
  }

  function drawCall(bad) {
    const { text, at } = state.session;
    const box = $("call");
    box.textContent = "";
    // Whole words stay together when a long call wraps.
    let i = 0;
    text.split(/(?<= )/).forEach((word) => {
      const w = document.createElement("span");
      w.className = "word";
      [...word].forEach((ch) => {
        const s = document.createElement("span");
        s.textContent = ch;
        s.className = i < at ? "done" : i === at ? (bad ? "now bad" : "now") + (ch === " " ? " space" : "") : "";
        w.append(s);
        i++;
      });
      box.append(w);
    });
  }

  function drawHud() {
    const s = state.session;
    $("points").textContent = s.points;
    $("streak").textContent = s.streak;
    $("possession").textContent = `${Math.min(POSSESSIONS, Math.floor(state.index / 3) + 1)} of ${POSSESSIONS}`;
  }

  function shout(text) {
    const el = $("shout");
    el.textContent = text;
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  addEventListener("keydown", (e) => {
    if (state.screen !== "play") return;
    if (e.key === "Escape") return toMenu();
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey || (e.altKey && !e.getModifierState("AltGraph"))) return;
    e.preventDefault(); // Space must not scroll or press a button.
    if (e.repeat) return;
    sound.wake();
    $("caps").hidden = !(e.getModifierState("CapsLock") && /[A-Z]/.test(QUARTERS[state.quarter].keys));

    if (state.waiting) {
      const k = e.key.toLowerCase();
      if (k === "f" || k === "j") state.ready.add(k);
      if (state.ready.size === 2) {
        state.waiting = false;
        sound.whistle();
        nextCall();
      }
      return;
    }
    if (state.busy) return;

    const result = state.session.type(e.key, performance.now());
    if (result === "miss") {
      sound.miss();
      scene.miss();
      drawCall(true);
      drawHud();
      guideNext(true);
      return;
    }
    sound.key();
    state.typed++;
    scene.progress(state.session.progress);
    drawCall();
    drawHud();
    if (result === "done") finishCall();
    else guideNext(false);
  });

  // Letting go of a key before the other is pressed means they weren't pressed together.
  addEventListener("keyup", (e) => state.waiting && state.ready.delete(e.key.toLowerCase()));

  async function finishCall() {
    const run = state.run;
    const { action, step } = state.calls[state.index];
    clearTimeout(hintTimer);
    state.busy = true;
    const clean = state.session.clean;
    if (step < 2 && clean) shout("Clean!");
    await scene.finish();
    if (run !== state.run) return; // The player left while the move was playing.
    if (step === 2) {
      const andOne = state.session.score(POINTS[action]);
      drawHud();
      shout(andOne ? `+${POINTS[action]} and one!` : `+${POINTS[action]}`);
      await window.wait(700);
      if (run !== state.run) return;
      if (state.index < state.calls.length - 1) await scene.cut(() => run === state.run && scene.reset());
      if (run !== state.run) return;
    }
    state.index++;
    state.busy = false;
    if (state.index < state.calls.length) nextCall();
    else finishQuarter();
  }

  function finishQuarter() {
    const r = state.session.summary(state.typed);
    const quarter = QUARTERS[state.quarter];
    saved.stars[quarter.id] = Math.max(saved.stars[quarter.id] || 0, r.stars);
    save();
    sound.whistle();
    const who = saved.name ? `, ${saved.name}` : "";
    $("resultTitle").textContent = [`Good hustle${who}!`, `Great game${who}!`, `All-star game${who}!`][r.stars - 1];
    $("resultStars").textContent = starText(r.stars);
    $("resultStars").setAttribute("aria-label", `${r.stars} of 3 stars`);
    $("rPoints").textContent = r.points;
    $("rAccuracy").textContent = r.accuracy + "%";
    $("rSpeed").textContent = r.wpm;
    $("rStreak").textContent = r.bestStreak;
    const keys = r.trouble.map((k) => (k === " " ? "Space" : k.toUpperCase()));
    let coach;
    if (r.stars < 3 && keys.length) coach = `Coach says: slow down and feel for ${keys.join(", ")}. Clean typing comes before fast typing.`;
    else if (saved.guide === "show") coach = "Coach says: you're ready to play this quarter in no-look mode.";
    else coach = "Coach says: you did that without looking. Take on the next quarter!";
    if (r.stars === 3 && saved.guide === "hide" && state.quarter === QUARTERS.length - 1) coach = "Coach says: a no-look win in the 4th quarter. You're a champion!";
    $("coach").textContent = coach;
    $("next").hidden = state.quarter === QUARTERS.length - 1;
    show("result");
    $(r.stars > 1 && !$("next").hidden ? "next" : "again").focus();
  }

  // Coming back to the tab must not count the time away.
  addEventListener("visibilitychange", () => {
    const s = state.session;
    if (!s || s.startedAt === null) return;
    if (document.hidden) state.leftAt = performance.now();
    else if (state.leftAt) {
      s.startedAt += performance.now() - state.leftAt;
      state.leftAt = 0;
    }
  });

  drawHands();
  drawSound();
  drawMenu();
  show("menu");
})();
