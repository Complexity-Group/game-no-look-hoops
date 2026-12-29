/*
 * The court, drawn on a canvas from behind the player.
 * World units are metres: x is left/right, y is up, z runs from half court (0) to the baseline (14).
 */
(function (root) {
  const HOOP = { x: 0, y: 3.05, z: 12.6 };
  /* The three looks. `ink` outlines everything, `chalk` breaks up the court lines. */
  const LOOKS = {
    arena: {
      home: { shirt: "#1d4ed8", dark: "#153a9f", trim: "#ffffff", text: "#ffffff" },
      away: { shirt: "#e11d48", dark: "#a81235", trim: "#ffffff", text: "#ffffff" },
      apron: "#1d4ed8", floor: ["#efc182", "#f3c98d"], key: "#3b6ef0", line: "#ffffff",
      pole: "#1e293b", board: "#ffffff", frame: "#e11d48", rim: "#f4511e", net: "#ffffff",
      curtain: "#2a1238", font: "Lexend", bits: ["#ffd43b", "#ffffff", "#60a5fa", "#fb7185"],
    },
    badge: {
      home: { shirt: "#c93420", dark: "#1d1d1b", trim: "#1d1d1b", text: "#fffdf6" },
      away: { shirt: "#fffdf6", dark: "#1d1d1b", trim: "#1d1d1b", text: "#1d1d1b" },
      apron: "#f5c02c", floor: ["#fffdf6", "#fffdf6"], key: "#c93420", line: "#1d1d1b",
      pole: "#1d1d1b", board: "#fffdf6", frame: "#1d1d1b", rim: "#c93420", net: "#1d1d1b",
      curtain: "#1d1d1b", font: "Londrina", ink: "#1d1d1b", bits: ["#c93420", "#1d1d1b", "#fffdf6"],
    },
    street: {
      home: { shirt: "#12a3a0", dark: "#0b6f74", trim: "#f7f3e8", text: "#ffffff" },
      away: { shirt: "#7b3fb5", dark: "#5a2a8a", trim: "#f7f3e8", text: "#ffffff" },
      apron: "#2f3654", floor: ["#26607a", "#26607a"], key: "", line: "#f7f3e8", chalk: true,
      pole: "#2b1a35", board: "#f7f3e8", frame: "#2b1a35", rim: "#f2683c", net: "#f7f3e8",
      curtain: "#2b1a35", font: "Cabin Sketch", bits: ["#ffc46b", "#f7f3e8", "#12a3a0", "#f2683c"],
    },
  };
  const RIVALS = [
    { x: -1.7, z: 4.6, skin: "#8d5a3b", hair: "#23150f", look: "boy", no: 4 },
    { x: 1.9, z: 6.4, skin: "#f1c6a0", hair: "#a5502a", look: "girl", no: 11 },
    { x: -3.1, z: 8.6, skin: "#c98d62", hair: "#1d1412", look: "girl", no: 7 },
    { x: 3.2, z: 10, skin: "#5f3b28", hair: "#17100d", look: "boy", no: 32 },
    { x: 0.9, z: 11.6, skin: "#e2ab7d", hair: "#4b2e1c", look: "any", no: 15 },
  ];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  class Scene {
    constructor(canvas, sound) {
      this.canvas = canvas;
      this.g = canvas.getContext("2d");
      this.sound = sound;
      this.look = { name: "", gender: "" };
      this.t = LOOKS.arena;
      this.kind = "arena";
      this.split = false; // true puts the player at the left, leaving room for words at the right
      this.pl = { x: 0, y: 0, z: 0, turn: 0, stride: 0, speed: 0 };
      this.ball = { x: 0.5, y: 1, z: 0.2 };
      this.cam = { z: -5, x: 0 };
      this.from = { x: 0, z: 0 };
      this.to = { x: 0, z: 0 };
      this.p = 0;
      this.side = 1; // the hand with the ball: 1 right, -1 left
      this.beat = 0;
      this.time = 0;
      this.net = 0;
      this.cheer = 0;
      this.wobble = 0;
      this.curtain = 0;
      this.bits = [];
      this.anim = null;
      this.pose = "dribble";
      this.rivals = RIVALS.map((r) => ({ ...r, hx: r.x, hz: r.z, y: 0 }));
      this.mate = { x: -4, z: 2.4, y: 0, skin: "#6f4630", hair: "#1b120e", look: "any", no: 3 };
      this.crowd = makeCrowd();
      this.city = makeCity();
      new ResizeObserver(() => this.resize()).observe(canvas);
      this.resize();
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        this.update(dt);
        this.draw();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    resize() {
      const ratio = Math.min(2, devicePixelRatio || 1);
      this.w = this.canvas.clientWidth || 1;
      this.h = this.canvas.clientHeight || 1;
      this.canvas.width = Math.round(this.w * ratio);
      this.canvas.height = Math.round(this.h * ratio);
      this.g.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    setLook(look) {
      Object.assign(this.look, look);
    }

    setTheme(kind) {
      this.kind = LOOKS[kind] ? kind : "arena";
      this.t = LOOKS[this.kind];
    }

    /* Back to half court. */
    reset() {
      Object.assign(this.pl, { x: 0, y: 0, z: 0, turn: 0 });
      this.from = { x: 0, z: 0 };
      this.to = { x: 0, z: 0 };
      this.p = 0;
      this.side = 1;
      this.pose = "dribble";
      this.anim = null;
      this.cam.z = -5;
      this.cam.x = 0;
      this.rivals.forEach((r) => Object.assign(r, { x: r.hx, z: r.hz, y: 0 }));
    }

    /* A new call: the player moves toward `to` as the text is typed. */
    play(action) {
      const { x, z } = this.pl;
      const flip = x > 0 ? -1 : 1;
      this.from = { x, z };
      this.to = {
        dribble: { x: 0.7 * flip, z: z + 1.8 },
        drive: { x: 1.1 * flip, z: z + 2.8 },
        cross: { x: 0.9 * flip, z: z + 1.4 },
        spin: { x: 0.9 * flip, z: z + 1.6 },
        pass: { x: 0.8, z: z + 0.8 },
        three: { x: 1.5 * flip, z: 5.4 },
        jumper: { x: 1.3 * flip, z: 8.2 },
        layup: { x: 1.5, z: 9.6 },
        dunk: { x: 0.5, z: 8.8 },
      }[action];
      this.p = 0;
      this.action = action;
    }

    progress(p) {
      this.p = p;
    }

    miss() {
      this.wobble = 1;
    }

    /* Play the end of the move. Resolves when it is over. */
    finish() {
      const a = this.action;
      const dur = { dribble: 0.35, drive: 0.55, cross: 0.6, spin: 0.75, pass: 1.15, three: 1.9, jumper: 1.7, layup: 1.7, dunk: 1.9 }[a];
      this.p = 1;
      return new Promise((done) => {
        this.anim = { a, t: 0, dur, done, x: this.pl.x, z: this.pl.z, side: this.side, hit: false };
      });
    }

    /* Fade out, run `middle`, fade in. */
    async cut(middle) {
      this.curtainTo = 1;
      await wait(260);
      middle();
      this.curtainTo = 0;
    }

    made(text) {
      this.net = 1;
      this.cheer = 1;
      this.sound.swish();
      this.sound.cheer();
      if (calm.matches) return;
      for (let i = 0; i < 46; i++) {
        this.bits.push({
          x: 0, y: 3.2, z: HOOP.z - 0.4,
          vx: (Math.random() - 0.5) * 7, vy: 2 + Math.random() * 4, vz: -Math.random() * 3,
          c: this.t.bits[i % this.t.bits.length], r: Math.random() * 6,
        });
      }
    }

    update(dt) {
      const { pl, ball } = this;
      this.time += dt;
      const oldX = pl.x;
      const oldZ = pl.z;

      if (!this.anim) {
        const t = ease(this.p);
        const k = 1 - Math.exp(-7 * dt);
        pl.x = lerp(pl.x, lerp(this.from.x, this.to.x, t), k);
        pl.z = lerp(pl.z, lerp(this.from.z, this.to.z, t), k);
        this.bounceBall(dt);
      } else {
        const an = this.anim;
        an.t = Math.min(1, an.t + dt / an.dur);
        this[an.a === "jumper" ? "three" : an.a](an, an.t, dt);
        if (an.t >= 1) {
          this.anim = null;
          this.from = { x: pl.x, z: pl.z };
          this.to = { x: pl.x, z: pl.z };
          pl.turn = 0;
          an.done();
        }
      }

      const v = Math.hypot(pl.x - oldX, pl.z - oldZ) / Math.max(dt, 0.001);
      pl.speed = lerp(pl.speed, clamp(v, 0, 6), 1 - Math.exp(-10 * dt));
      pl.stride += dt * (3 + pl.speed * 3.2);

      this.cam.z = lerp(this.cam.z, Math.min(pl.z - 5, 6.9), 1 - Math.exp(-5 * dt));
      this.cam.x = lerp(this.cam.x, pl.x * (this.split ? 1 : 0.45), 1 - Math.exp(-4 * dt));

      this.rivals.forEach((r, i) => {
        const tz = clamp(Math.max(r.hz, pl.z + 1.3), 0, 13);
        let tx = r.hx + pl.x * 0.35 + Math.sin(this.time * 1.3 + i * 2) * 0.25;
        if (tz - pl.z < 3.2) {
          const away = r.hx >= 0 ? 1 : -1;
          tx = away > 0 ? Math.max(tx, pl.x + 1.25) : Math.min(tx, pl.x - 1.25);
        }
        const k = 1 - Math.exp(-4 * dt);
        r.x = lerp(r.x, tx, k);
        r.z = lerp(r.z, tz, k);
        const shot = this.anim && /three|jumper|layup|dunk/.test(this.anim.a);
        r.y = shot && Math.abs(r.x - pl.x) < 2.6 && r.z - pl.z < 4
          ? Math.sin(Math.PI * part(this.anim.t, 0.15, 0.5)) * 0.45 : 0;
      });
      this.mate.z = lerp(this.mate.z, Math.min(pl.z + 2.2, 11), 1 - Math.exp(-3 * dt));
      this.mate.x = lerp(this.mate.x, -3.3 + pl.x * 0.2, 1 - Math.exp(-3 * dt));

      this.net = Math.max(0, this.net - dt * 1.6);
      this.cheer = Math.max(0, this.cheer - dt * 0.5);
      this.wobble = Math.max(0, this.wobble - dt * 4);
      this.curtain = clamp(this.curtain + (this.curtainTo ? 1 : -1) * dt * 5, 0, 1);
      this.bits = this.bits.filter((b) => b.y > 0);
      this.bits.forEach((b) => {
        b.vy -= 7 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.r += dt * 8;
      });
    }

    bounceBall(dt) {
      const { pl, ball } = this;
      const before = Math.floor(this.beat);
      this.beat += dt * (1.5 + pl.speed * 0.18);
      if (Math.floor(this.beat) !== before) this.sound.bounce();
      this.pose = "dribble";
      ball.x = lerp(ball.x, pl.x + this.side * 0.52, 0.5);
      ball.z = pl.z + 0.12;
      ball.y = 0.13 + 0.8 * Math.abs(Math.sin(Math.PI * this.beat));
    }

    dribble(an, t, dt) {
      this.bounceBall(dt);
    }

    drive(an, t, dt) {
      const e = ease(t);
      this.pl.z = lerp(an.z, an.z + 1.2, e);
      this.bounceBall(dt * 1.3);
    }

    cross(an, t) {
      const { pl, ball } = this;
      const e = ease(t);
      pl.x = an.x + Math.sin(Math.PI * 2 * t) * 0.35 * an.side;
      const s = Math.cos(Math.PI * 3 * e); // over, back and over again
      ball.x = pl.x + an.side * s * 0.52;
      ball.y = 0.2 + 0.55 * Math.abs(s);
      ball.z = pl.z + 0.2;
      this.pose = "dribble";
      this.side = s * an.side >= 0 ? 1 : -1;
    }

    spin(an, t, dt) {
      this.pl.turn = ease(t) * Math.PI * 2;
      this.pl.z = lerp(an.z, an.z + 0.8, ease(t));
      this.bounceBall(dt);
    }

    pass(an, t) {
      const { pl, ball, mate } = this;
      const chest = { x: pl.x, y: 1.15, z: pl.z + 0.35 };
      const there = { x: mate.x + 0.15, y: 1.15, z: mate.z - 0.1 };
      const out = ease(part(t, 0.12, 0.45));
      const back = ease(part(t, 0.58, 0.92));
      const k = out - back;
      ball.x = lerp(chest.x, there.x, k);
      ball.y = lerp(chest.y, there.y, k) + Math.sin(Math.PI * k) * 0.25;
      ball.z = lerp(chest.z, there.z, k);
      this.pose = "push";
      if (t > 0.12 && !an.hit) {
        an.hit = true;
        this.sound.whoosh();
      }
    }

    /* Jump shots, near and far. */
    three(an, t) {
      const { pl, ball } = this;
      pl.y = Math.sin(Math.PI * part(t, 0.08, 0.46)) * 0.5;
      this.pose = "shoot";
      const start = { x: pl.x + 0.08, y: pl.y + 1.98, z: pl.z + 0.15 };
      if (t < 0.24) {
        const e = ease(part(t, 0, 0.18));
        ball.x = lerp(ball.x, start.x, e);
        ball.y = lerp(ball.y, start.y, e);
        ball.z = start.z;
        an.start = { ...start };
        return;
      }
      this.flight(an, part(t, 0.24, 0.72), an.a === "three" ? 2.3 : 1.7);
      if (t > 0.72) this.drop(an, part(t, 0.72, 1));
    }

    layup(an, t) {
      const { pl, ball } = this;
      const e = ease(part(t, 0, 0.42));
      pl.x = lerp(an.x, 0.75, e);
      pl.z = lerp(an.z, 11.7, e);
      pl.y = Math.sin(Math.PI * part(t, 0.16, 0.66)) * 0.95;
      this.pose = "reach";
      if (t < 0.4) {
        ball.x = pl.x + 0.3;
        ball.y = pl.y + lerp(1.1, 1.95, ease(part(t, 0.1, 0.38)));
        ball.z = pl.z + 0.2;
        an.start = { ...ball };
        return;
      }
      // Off the glass, then in.
      const glass = { x: 0.25, y: 3.5, z: 12.95 };
      const a = part(t, 0.4, 0.58);
      const b = part(t, 0.58, 0.7);
      if (a < 1) this.along(an.start, glass, a, 0.1);
      else this.along(glass, HOOP, b, 0.08);
      if (t > 0.7) this.drop(an, part(t, 0.7, 1));
    }

    dunk(an, t) {
      const { pl, ball } = this;
      const e = ease(part(t, 0, 0.42));
      pl.x = lerp(an.x, -0.2, e);
      pl.z = lerp(an.z, 12.1, e);
      const up = ease(part(t, 0.14, 0.42));
      const down = part(t, 0.68, 0.84);
      pl.y = 1.32 * up * (1 - down * down);
      this.pose = "reach";
      if (t < 0.46) {
        ball.x = pl.x + 0.25;
        ball.y = pl.y + lerp(1, 2.02, up);
        ball.z = pl.z + 0.2;
        an.start = { ...ball };
        return;
      }
      if (t < 0.52) this.along(an.start, HOOP, part(t, 0.46, 0.52), 0);
      else {
        if (!an.hit) this.sound.slam();
        this.drop(an, part(t, 0.52, 0.85));
      }
    }

    along(a, b, k, arc) {
      const { ball } = this;
      ball.x = lerp(a.x, b.x, k);
      ball.y = lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * arc;
      ball.z = lerp(a.z, b.z, k);
    }

    flight(an, k, arc) {
      this.along(an.start, HOOP, k, arc);
    }

    drop(an, k) {
      if (!an.hit) {
        an.hit = true;
        this.made();
      }
      const { ball } = this;
      ball.x = HOOP.x;
      ball.z = HOOP.z;
      ball.y = Math.max(0.13, HOOP.y - 3.1 * k * k - 0.25 * k);
    }

    /* ---------- drawing ---------- */

    at(x, y, z) {
      const d = Math.max(0.45, z - this.cam.z);
      if (this.split) {
        const s = (this.h * 1.3) / d;
        const aside = (0.36 * this.w * 5) / (this.h * 1.3);
        return { x: this.w * 0.64 + (x - this.cam.x - aside) * s, y: this.h * 0.4 + (2 - y) * s, s };
      }
      const s = (this.h * 1.13) / d;
      return { x: this.w / 2 + (x - this.cam.x) * s, y: this.h * 0.44 + (2 - y) * s, s };
    }

    path(points, close) {
      const { g } = this;
      g.beginPath();
      points.forEach(([x, y, z], i) => {
        const p = this.at(x, y, z);
        if (i) g.lineTo(p.x, p.y);
        else g.moveTo(p.x, p.y);
      });
      if (close) g.closePath();
    }

    fill(points, colour) {
      this.path(points, true);
      this.g.fillStyle = colour;
      this.g.fill();
    }

    draw() {
      const { g, w, h, pl, ball } = this;
      INK = this.t.ink || "";
      this[this.kind]();
      this.court();
      this.hoopBack();

      const items = [];
      this.rivals.forEach((r) => items.push([r.z, () => this.person(r, this.t.away, true)]));
      items.push([this.mate.z, () => this.person(this.mate, this.t.home, false)]);
      items.push([HOOP.z - 0.25, () => this.rim()]);
      items.push([ball.z - (this.pose === "dribble" ? 0.3 : 0), () => this.drawBall()]);
      const shake = this.wobble * Math.sin(this.time * 50) * 0.05;
      items.push([pl.z, () => this.person({ ...pl, x: pl.x + shake, skin: "#a86f48", hair: "#2a1912", look: this.look.gender || "any", no: 10, star: true }, this.t.home, Math.cos(pl.turn) < 0)]);
      items.sort((a, b) => b[0] - a[0]);
      this.shadow(ball.x, ball.z, 0.13);
      items.forEach((i) => i[1]());

      this.bits.forEach((b) => {
        const p = this.at(b.x, b.y, b.z);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(b.r);
        g.fillStyle = b.c;
        g.fillRect(-0.06 * p.s, -0.03 * p.s, 0.12 * p.s, 0.06 * p.s);
        g.restore();
      });
      if (this.curtain > 0) {
        g.globalAlpha = this.curtain;
        g.fillStyle = this.t.curtain;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      }
    }

    arena() {
      const { g, w, h } = this;
      const sky = g.createLinearGradient(0, 0, 0, h * 0.5);
      sky.addColorStop(0, "#2a1238");
      sky.addColorStop(1, "#6b2a63");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      // Beams from the roof lights.
      for (let i = -2; i <= 2; i++) {
        const p = this.at(i * 5, 17, 19);
        const q = this.at(i * 3.2, 0, 13);
        const beam = g.createLinearGradient(0, p.y, 0, q.y);
        beam.addColorStop(0, "rgba(255,236,200,.28)");
        beam.addColorStop(1, "rgba(255,236,200,0)");
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(p.x - 4, p.y);
        g.lineTo(p.x + 4, p.y);
        g.lineTo(q.x + q.s * 2, q.y);
        g.lineTo(q.x - q.s * 2, q.y);
        g.fill();
      }
      // Stands, then the people in them.
      const near = this.cam.z + 0.5;
      this.fill([[-24, 0, 16.6], [24, 0, 16.6], [24, 5, 22], [-24, 5, 22]], "#431b4d");
      [-1, 1].forEach((s) => this.fill([[s * 9.4, 0, near], [s * 9.4, 0, 16.6], [s * 15, 4.6, 22], [s * 15, 4.6, near]], "#381641"));
      const jump = calm.matches ? 0 : this.cheer;
      this.crowd.forEach((c) => {
        if (c.z - this.cam.z < 1.4) return;
        const y = c.y + Math.abs(Math.sin(this.time * 9 + c.k)) * 0.35 * jump;
        const p = this.at(c.x, y, c.z);
        if (p.x < -30 || p.x > w + 30) return;
        g.fillStyle = c.shirt;
        g.beginPath();
        g.ellipse(p.x, p.y + 0.34 * p.s, 0.3 * p.s, 0.36 * p.s, 0, 0, 7);
        g.fill();
        g.fillStyle = c.skin;
        g.beginPath();
        g.arc(p.x, p.y - 0.12 * p.s, 0.18 * p.s, 0, 7);
        g.fill();
      });
      this.fill([[-9.4, 0, 16.2], [9.4, 0, 16.2], [9.4, 0.8, 16.2], [-9.4, 0.8, 16.2]], "#ffd43b");
    }

    /* Club badge: rays behind the hoop. */
    badge() {
      const { g, w, h } = this;
      g.fillStyle = "#f5c02c";
      g.fillRect(0, 0, w, h);
      const c = this.at(0, 3.3, 13);
      const far = w + h;
      g.fillStyle = "#ffd866";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.13;
        g.beginPath();
        g.moveTo(c.x, c.y);
        g.lineTo(c.x + Math.cos(a) * far, c.y + Math.sin(a) * far);
        g.lineTo(c.x + Math.cos(a + 0.26) * far, c.y + Math.sin(a + 0.26) * far);
        g.fill();
      }
    }

    /* Street court: sunset, city and fence. */
    street() {
      const { g, w, h } = this;
      const sky = g.createLinearGradient(0, 0, 0, h * 0.42);
      sky.addColorStop(0, "#f2683c");
      sky.addColorStop(1, "#ffc46b");
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      const sun = this.at(7, 6.6, 34);
      g.fillStyle = "#ffe7a8";
      g.beginPath();
      g.arc(sun.x, sun.y, 2.6 * sun.s, 0, 7);
      g.fill();
      this.city.forEach((b) => {
        const a = this.at(b.x, b.h, b.z);
        const c = this.at(b.x + b.w, 0, b.z);
        g.fillStyle = b.c;
        g.fillRect(a.x, a.y, c.x - a.x + 1, c.y - a.y);
        g.fillStyle = "#ffc46b";
        b.lit.forEach(([x, y]) => {
          const p = this.at(b.x + x, y, b.z);
          g.fillRect(p.x, p.y, 0.34 * p.s, 0.48 * p.s);
        });
      });
      this.fill([[-60, 0, 16.2], [60, 0, 16.2], [60, 0, 30], [-60, 0, 30]], "#3f2146");
      this.fill([[-60, 0, this.cam.z + 0.5], [60, 0, this.cam.z + 0.5], [60, 0, 16.2], [-60, 0, 16.2]], "#2f3654");
      const top = this.at(0, 3.4, 16.2);
      const foot = this.at(0, 0, 16.2);
      const tall = foot.y - top.y;
      g.strokeStyle = "rgba(43,26,53,.5)";
      g.lineWidth = Math.max(1, 0.025 * top.s);
      g.beginPath();
      for (let x = -26; x < 26; x += 0.55) {
        const p = this.at(x, 0, 16.2).x;
        g.moveTo(p, foot.y);
        g.lineTo(p + tall, top.y);
        g.moveTo(p, top.y);
        g.lineTo(p + tall, foot.y);
      }
      g.stroke();
      g.strokeStyle = "#2b1a35";
      g.lineWidth = Math.max(2, 0.1 * top.s);
      g.beginPath();
      g.moveTo(0, top.y);
      g.lineTo(w, top.y);
      for (let x = -24; x <= 24; x += 4) {
        const p = this.at(x, 0, 16.2).x;
        g.moveTo(p, top.y);
        g.lineTo(p, foot.y);
      }
      g.stroke();
    }

    court() {
      const { g, t } = this;
      const near = this.cam.z + 0.5;
      this.fill([[-9.4, 0, near], [9.4, 0, near], [9.4, 0, 16.2], [-9.4, 0, 16.2]], t.apron);
      for (let i = 0; i < 24; i++) {
        const x = -7.6 + (i * 15.2) / 24;
        this.fill([[x, 0, near], [x + 15.2 / 24 + 0.01, 0, near], [x + 15.2 / 24 + 0.01, 0, 14], [x, 0, 14]], t.floor[i % 2]);
      }
      if (t.key) this.fill([[-2.45, 0, 8.4], [2.45, 0, 8.4], [2.45, 0, 14], [-2.45, 0, 14]], t.key);
      const line = (pts, close) => {
        this.path(pts, close);
        g.strokeStyle = t.line;
        g.lineWidth = Math.max(1.5, this.h * 0.007);
        g.setLineDash(t.chalk ? [46, 5, 80, 4, 20, 6] : []);
        g.stroke();
        g.setLineDash([]);
      };
      const arc = (cx, cz, r, a, b) => {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const t = lerp(a, b, i / 40);
          pts.push([cx + Math.cos(t) * r, 0, cz + Math.sin(t) * r]);
        }
        return pts.filter((p) => p[2] > near);
      };
      g.lineJoin = "round";
      line([[-7.6, 0, near], [-7.6, 0, 14], [7.6, 0, 14], [7.6, 0, near]]);
      line([[-2.45, 0, 14], [-2.45, 0, 8.4], [2.45, 0, 8.4], [2.45, 0, 14]]);
      line(arc(0, 8.4, 1.8, Math.PI, Math.PI * 2));
      const r = 6.7;
      line([[-6.4, 0, 14], ...arc(0, HOOP.z, r, Math.PI + 0.3, Math.PI * 2 - 0.3), [6.4, 0, 14]]);
      if (near < 0) line([[-7.6, 0, 0], [7.6, 0, 0]]);
      line(arc(0, 0, 1.8, 0, Math.PI * 2));
    }

    hoopBack() {
      const { g, t } = this;
      const pole = this.at(0, 0, 14.6);
      const top = this.at(0, 3, 14.6);
      g.fillStyle = t.pole;
      g.fillRect(pole.x - 0.13 * pole.s, top.y, 0.26 * pole.s, pole.y - top.y);
      const z = 13.05;
      this.path([[0, 3.2, 14.6], [0, 3.3, z]]);
      g.strokeStyle = t.pole;
      g.lineWidth = 0.16 * pole.s;
      g.stroke();
      const a = this.at(-0.92, 3.98, z);
      const b = this.at(0.92, 2.9, z);
      g.fillStyle = t.board;
      g.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      g.strokeStyle = t.frame;
      g.lineWidth = (t.ink ? 0.08 : 0.05) * a.s;
      g.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
      g.strokeStyle = t.ink || t.chalk ? t.rim : t.frame;
      const c = this.at(-0.3, 3.6, z);
      const d = this.at(0.3, 3.13, z);
      g.strokeRect(c.x, c.y, d.x - c.x, d.y - c.y);
    }

    rim() {
      const { g, t } = this;
      const p = this.at(HOOP.x, HOOP.y, HOOP.z);
      const r = 0.27 * p.s;
      const flat = r * 0.3;
      const sway = Math.sin(this.net * 14) * this.net * 0.12 * p.s;
      const long = (0.45 + 0.14 * this.net) * p.s;
      g.strokeStyle = t.net;
      g.lineWidth = Math.max(1, 0.022 * p.s);
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const u = (i / 6) * 2 - 1;
        g.moveTo(p.x + u * r, p.y);
        g.lineTo(p.x + clamp(u + 0.5, -1, 1) * r * 0.55 + sway, p.y + long);
        g.moveTo(p.x + u * r, p.y);
        g.lineTo(p.x + clamp(u - 0.5, -1, 1) * r * 0.55 + sway, p.y + long);
      }
      g.stroke();
      g.strokeStyle = t.rim;
      g.lineWidth = Math.max(2, 0.05 * p.s);
      g.beginPath();
      g.ellipse(p.x, p.y, r, flat, 0, 0, 7);
      g.stroke();
    }

    shadow(x, z, r) {
      const p = this.at(x, 0, z);
      this.g.fillStyle = "rgba(80,40,10,.28)";
      this.g.beginPath();
      this.g.ellipse(p.x, p.y, r * p.s, r * p.s * 0.3, 0, 0, 7);
      this.g.fill();
    }

    drawBall() {
      const { g, ball } = this;
      const p = this.at(ball.x, ball.y, ball.z);
      const r = 0.145 * p.s;
      g.save();
      g.translate(p.x, p.y);
      g.fillStyle = "#e8590c";
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.clip();
      g.fillStyle = "#ff8a3d";
      g.beginPath();
      g.arc(-r * 0.3, -r * 0.35, r * 0.75, 0, 7);
      g.fill();
      g.rotate(this.time * 3);
      g.strokeStyle = "#4a1c06";
      g.lineWidth = Math.max(1, r * 0.11);
      g.beginPath();
      g.moveTo(-r, 0);
      g.lineTo(r, 0);
      g.moveTo(0, -r);
      g.lineTo(0, r);
      g.moveTo(r * 1.35 + r * 0.8, 0);
      g.arc(r * 1.35, 0, r * 0.8, 0, 7);
      g.moveTo(-r * 1.35 + r * 0.8, 0);
      g.arc(-r * 1.35, 0, r * 0.8, 0, 7);
      g.stroke();
      g.restore();
      if (INK) {
        g.strokeStyle = INK;
        g.lineWidth = Math.max(2, 0.034 * p.s);
        g.beginPath();
        g.arc(p.x, p.y, r, 0, 7);
        g.stroke();
      }
    }

    /*
     * One player. `front` true shows the face, false shows the back.
     * Drawn in metres with the feet at 0,0 and y pointing down.
     */
    person(o, kit, front) {
      const { g } = this;
      this.shadow(o.x, o.z, 0.36);
      const p = this.at(o.x, o.y || 0, o.z);
      g.save();
      g.translate(p.x, p.y);
      g.scale(p.s, p.s);
      if (o.star && o.turn) g.scale(Math.max(0.25, Math.abs(Math.cos(o.turn))), 1);
      g.lineCap = "round";
      g.lineJoin = "round";

      const sway = Math.sin(this.time * 4 + (o.no || 0)) * 0.02;
      const run = o.star ? clamp(o.speed / 3, 0.12, 1) : 0.25;
      const step = o.star ? o.stride : this.time * 5 + o.no;
      const air = (o.y || 0) > 0.05;
      const bob = air ? 0 : Math.abs(Math.sin(step)) * 0.04 * run;
      const hip = -0.86 - bob;
      const chest = -1.34 - bob;

      // Legs and shoes.
      [-1, 1].forEach((s) => {
        const lift = air ? (s > 0 ? 0.24 : 0.1) : Math.max(0, Math.sin(step) * s) * 0.3 * run;
        const fx = s * (front ? 0.24 : 0.17);
        const knee = [s * (front ? 0.23 : 0.16), -0.46 - lift * 0.7];
        limb(g, [[s * 0.12, hip], knee, [fx, -0.1 - lift]], 0.125, o.skin);
        limb(g, [[lerp(knee[0], fx, 0.62), -0.22 - lift], [fx, -0.1 - lift]], 0.13, "#ffffff", true);
        g.fillStyle = kit.shirt;
        g.beginPath();
        g.ellipse(fx + s * 0.02, -0.055 - lift, 0.105, 0.075, 0, 0, 7);
        g.fill();
        edge(g);
        g.fillStyle = "#ffffff";
        g.fillRect(fx + s * 0.02 - 0.1, -0.03 - lift, 0.2, 0.035);
      });

      // Where the hands go.
      let L;
      let R;
      const bx = this.ball.x - o.x;
      const by = -(this.ball.y - (o.y || 0));
      if (!o.star) {
        const mateCatch = !front && this.pose === "push" && this.anim;
        if (mateCatch) {
          L = [-0.16, -1.12];
          R = [0.16, -1.12];
        } else if (front) {
          const up = air ? -1.95 : -1.32 + sway * 3;
          L = [air ? -0.25 : -0.68, up];
          R = [air ? 0.25 : 0.68, up - sway * 4];
        } else {
          L = [-0.42, -0.95];
          R = [0.42, -1.3 + sway];
        }
      } else if (this.pose === "shoot") {
        const k = this.anim && this.anim.t > 0.3 ? 1 : 0;
        L = [-0.12, k ? -1.85 : clamp(by, -1.92, -1)];
        R = [0.14, k ? -1.95 : clamp(by, -1.92, -1)];
      } else if (this.pose === "reach") {
        L = [-0.45, -1.05];
        R = this.anim && this.anim.t < 0.68 ? [clamp(bx, 0.1, 0.4), clamp(by, -2, -1)] : [0.42, -1.1];
      } else if (this.pose === "push") {
        L = [-0.3, -1.15];
        R = [0.3, -1.15];
      } else {
        const hand = [this.side * 0.52, clamp(by - 0.13, -1.08, -0.72)];
        const free = [-this.side * 0.44, -0.98 + Math.sin(step) * 0.08 * run];
        L = this.side < 0 ? hand : free;
        R = this.side < 0 ? free : hand;
      }
      const arm = (s, h) => {
        const sh = [s * 0.25, chest + 0.06];
        limb(g, [sh, elbow(sh, h, s), h], 0.1, o.skin);
        g.fillStyle = o.skin;
        g.beginPath();
        g.arc(h[0], h[1], 0.066, 0, 7);
        if (!INK) g.fill();
      };
      const behind = o.star && this.pose === "push" && !front;
      if (behind) [[-1, L], [1, R]].forEach((a) => arm(...a));

      // Shorts.
      g.fillStyle = kit.dark;
      g.beginPath();
      g.moveTo(-0.21, hip - 0.06);
      g.lineTo(0.21, hip - 0.06);
      g.lineTo(0.27, hip + 0.31);
      g.lineTo(0.03, hip + 0.31);
      g.lineTo(0, hip + 0.17);
      g.lineTo(-0.03, hip + 0.31);
      g.lineTo(-0.27, hip + 0.31);
      g.closePath();
      g.fill();
      edge(g);
      g.strokeStyle = kit.trim;
      g.lineWidth = 0.025;
      g.beginPath();
      g.moveTo(-0.225, hip);
      g.lineTo(-0.262, hip + 0.29);
      g.moveTo(0.225, hip);
      g.lineTo(0.262, hip + 0.29);
      g.stroke();

      // Neck and jersey.
      limb(g, [[0, chest - 0.1], [0, chest + 0.05]], 0.13, o.skin);
      const shirt = new Path2D();
      shirt.moveTo(-0.13, chest - 0.05);
      shirt.quadraticCurveTo(0, chest + (front ? 0.09 : 0.02), 0.13, chest - 0.05);
      shirt.quadraticCurveTo(0.26, chest - 0.03, 0.29, chest + 0.03);
      shirt.quadraticCurveTo(0.22, chest + 0.18, 0.25, chest + 0.24);
      shirt.lineTo(0.225, hip + 0.03);
      shirt.lineTo(-0.225, hip + 0.03);
      shirt.lineTo(-0.25, chest + 0.24);
      shirt.quadraticCurveTo(-0.22, chest + 0.18, -0.29, chest + 0.03);
      shirt.quadraticCurveTo(-0.26, chest - 0.03, -0.13, chest - 0.05);
      g.fillStyle = kit.shirt;
      g.fill(shirt);
      g.save();
      g.clip(shirt);
      g.fillStyle = "rgba(0,0,0,.14)";
      g.fillRect(0.12, chest - 0.1, 0.2, 0.8);
      g.restore();
      g.strokeStyle = kit.trim;
      g.lineWidth = INK ? 0.034 : 0.022;
      g.stroke(shirt);

      // Lettering. Canvas text is unreliable below 1px, so draw it 100 times larger and shrink.
      g.save();
      g.scale(0.01, 0.01);
      g.fillStyle = kit.text;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const name = o.star && !front ? this.look.name.toUpperCase() : "";
      if (name) {
        g.font = `700 ${this.kind === "arena" ? 11 : 14}px "${this.t.font}", Arial, sans-serif`;
        const k = Math.min(1, 40 / g.measureText(name).width);
        g.save();
        g.translate(0, chest * 100 + 16);
        g.scale(k, Math.max(k, 0.75));
        g.fillText(name, 0, 0);
        g.restore();
      }
      g.font = `700 25px "${this.t.font}", Arial, sans-serif`;
      g.fillText(o.no, 0, chest * 100 + (name ? 38 : 32));
      g.restore();

      if (!behind) [[-1, L], [1, R]].forEach((a) => arm(...a));
      this.head(o, front, chest - 0.27, kit, step, run);
      g.restore();
    }

    head(o, front, y, kit, step, run) {
      const { g } = this;
      const dot = (x, yy, rx, ry, c) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, yy, rx, ry || rx, 0, 0, 7);
        g.fill();
      };
      const swing = Math.sin(step) * 0.07 * run + Math.sin(this.time * 2) * 0.01;
      const tail = () => {
        g.fillStyle = o.hair;
        g.beginPath();
        g.moveTo(-0.05, y - 0.1);
        g.bezierCurveTo(-0.16, y + 0.02, -0.13 + swing, y + 0.16, swing * 1.5, y + 0.3);
        g.bezierCurveTo(0.13 + swing, y + 0.16, 0.16, y + 0.02, 0.05, y - 0.1);
        g.fill();
      };
      if (front && o.look === "girl") tail();
      dot(-0.2, y + 0.02, 0.04, 0.055, o.skin);
      dot(0.2, y + 0.02, 0.04, 0.055, o.skin);
      dot(0, y, 0.2, 0.225, o.skin);
      edge(g);

      if (!front) {
        g.fillStyle = o.hair;
        if (o.look === "girl") {
          dot(0, y - 0.03, 0.212, 0.215, o.hair);
          edge(g);
          tail();
          edge(g);
          dot(0, y - 0.1, 0.06, 0.04, "#ffd43b");
        } else if (o.look === "boy") {
          // Short all over, neat at the neck.
          g.beginPath();
          g.moveTo(-0.205, y + 0.02);
          g.bezierCurveTo(-0.24, y - 0.33, 0.24, y - 0.33, 0.205, y + 0.02);
          g.quadraticCurveTo(0.17, y + 0.12, 0.11, y + 0.13);
          g.lineTo(-0.11, y + 0.13);
          g.quadraticCurveTo(-0.17, y + 0.12, -0.205, y + 0.02);
          g.fill();
        } else {
          [[-0.15, -0.08], [-0.08, -0.17], [0.04, -0.2], [0.14, -0.12], [0.18, 0], [-0.19, 0.02], [-0.11, 0.09], [0, 0.1], [0.11, 0.09], [0, -0.05]]
            .forEach(([a, b]) => dot(a, y + b, 0.09, 0.09, o.hair));
          g.fillStyle = "#ffffff";
          g.fillRect(-0.215, y - 0.05, 0.43, 0.06);
        }
        return;
      }
      // Face.
      g.fillStyle = o.hair;
      g.beginPath();
      g.moveTo(-0.205, y - 0.02);
      g.bezierCurveTo(-0.25, y - 0.32, 0.25, y - 0.32, 0.205, y - 0.02);
      g.quadraticCurveTo(0.12, y - 0.13, 0, y - 0.12);
      g.quadraticCurveTo(-0.12, y - 0.13, -0.205, y - 0.02);
      g.fill();
      if (o.look === "any") {
        g.fillStyle = kit.trim;
        g.fillRect(-0.2, y - 0.13, 0.4, 0.05);
      }
      [-1, 1].forEach((s) => {
        dot(s * 0.08, y + 0.01, 0.035, 0.04, "#ffffff");
        dot(s * 0.08, y + 0.015, 0.02, 0.026, "#22140e");
      });
      g.strokeStyle = "#6b2b1c";
      g.lineWidth = 0.02;
      g.beginPath();
      g.arc(0, y + 0.07, 0.065, 0.3, Math.PI - 0.3);
      g.stroke();
    }
  }

  let INK = ""; // outline colour of the look being drawn, or none

  function edge(g) {
    if (!INK) return;
    g.strokeStyle = INK;
    g.lineWidth = 0.034;
    g.stroke();
  }

  function limb(g, pts, width, colour, plain) {
    if (INK && !plain) limb(g, pts, width + 0.06, INK, true);
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }

  /* Two-bone arm: find the elbow for a shoulder, a hand and a side to bend toward. */
  function elbow(a, b, s) {
    const len = 0.33;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const d = Math.max(0.01, Math.hypot(dx, dy));
    const bend = Math.sqrt(Math.max(0, len * len - (d * d) / 4));
    let nx = -dy / d;
    let ny = dx / d;
    if (nx * s < 0) {
      nx = -nx;
      ny = -ny;
    }
    return [(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend];
  }

  function makeCrowd() {
    const shirts = ["#1d4ed8", "#60a5fa", "#ffffff", "#ffd43b", "#e11d48", "#fb7185", "#8b5cf6"];
    const skins = ["#f1c6a0", "#c98d62", "#8d5a3b", "#5f3b28", "#e2ab7d"];
    const out = [];
    let n = 7;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    const add = (x, y, z) =>
      out.push({ x, y, z, k: rnd() * 6, shirt: shirts[Math.floor(rnd() * 7)], skin: skins[Math.floor(rnd() * 5)] });
    for (let row = 5; row >= 0; row--) {
      for (let i = -13; i <= 13; i++) add(i * 0.95 + (row % 2) * 0.45 + rnd() * 0.2, 0.9 + row * 0.75, 16.9 + row * 0.9);
    }
    for (let z = 16; z > -3; z -= 1.05) {
      for (let row = 4; row >= 0; row--) [-1, 1].forEach((s) => add(s * (9.9 + row * 1.05), 0.7 + row * 0.8, z + rnd() * 0.3));
    }
    return out;
  }

  /* Two rows of buildings, far row first. */
  function makeCity() {
    let n = 11;
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    const out = [];
    [[34, 6, 6.5, "#8f3a5c"], [30, 3.6, 4, "#5b2850"]].forEach(([z, low, more, c], row) => {
      for (let x = -90; x < 90; ) {
        const w = 2.6 + rnd() * 3.2;
        const h = low + rnd() * more;
        const lit = [];
        if (row) for (let a = 0.5; a < w - 0.6; a += 0.9) for (let b = 1.6; b < h - 0.4; b += 1.1) if (rnd() < 0.42) lit.push([a, b]);
        out.push({ x, w, h, z, c, lit });
        x += w;
      }
    });
    return out;
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  root.Scene = Scene;
  root.wait = wait;
})(window);
