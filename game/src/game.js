// game.js — match flow: ends, hammer, alternating stones, AI turns, scoring, staged screenshots.
import { SHEET, makeStone, stepStones, allRest, simulateShot, scoreEnd, speedOf } from './physics.js';
import { chooseAiShot } from './ai.js';
import { drawIce, drawBrushTrail, drawStone, drawBroom, drawAimPreview, drawHud, drawMeters, drawBanner, shotStoneOf, TEAM } from './render.js';
import { Input } from './input.js';
import { RinkAudio } from './audio.js';

const canvas = document.getElementById('ice'), ctx = canvas.getContext('2d');
const STONES_PER_END = 8;
export class CurlingMatch {
  constructor() {
    this.audio = new RinkAudio(); this.input = new Input(canvas, this);
    this.totalEnds = 4; this.dragArmed = false; this.trail = []; this.banner = null;
    this.newMatch(); this.bindButtons(); this.stageFromQuery();
    this.last = performance.now(); requestAnimationFrame(t => this.frame(t));
  }
  newMatch() {
    this.end = 1; this.score = { ember: 0, frost: 0 }; this.endScores = [];
    this.hammer = 'ember';                       // you hold last stone in end 1
    this.message = 'Your hammer. Aim with the mouse, set weight + curl, THROW!';
    this.startEnd();
  }
  startEnd() {
    this.stones = []; this.thrown = { ember: 0, frost: 0 }; this.trail = []; this.banner = null;
    this.turn = this.hammer === 'ember' ? 'frost' : 'ember'; // hammer throws last, so the other leads
    this.power = 452; this.spin = 1.0; this.sweep = 0; this.phase = 'aim'; this.aiTimer = 0;
    if (this.turn === 'frost') { this.phase = 'aiThink'; this.aiTimer = 1.1; this.message = 'Frost leads this end — the AI skip is reading the ice…'; }
  }
  get stonesLeft() { return { ember: STONES_PER_END - this.thrown.ember, frost: STONES_PER_END - this.thrown.frost }; }
  get weightName() {
    return this.power < 385 ? 'GUARD weight' : this.power < 505 ? 'DRAW weight — to the house'
      : this.power < 575 ? 'HIT weight' : 'PEEL / TAKE-OUT weight';
  }
  aimAngle() {
    const m = this.input.mouse;
    return Math.atan2(m.y - SHEET.hackY, Math.max(60, m.x - SHEET.hackX));
  }
  adjustWeight(d) { if (this.phase === 'aim') this.power = Math.min(680, Math.max(300, this.power + d)); }
  setWeightFromDrag(start, now) {
    if (this.phase !== 'aim') return;
    const pull = Math.hypot(now.x - start.x, now.y - start.y);
    if (pull > 24) { this.dragArmed = true; this.power = Math.min(680, 320 + pull * 1.55); }
  }
  preset(name) {
    if (this.phase !== 'aim') return;
    this.power = { guard: 368, draw: 455, takeout: 612 }[name];
    this.message = { guard: 'Guard weight: stop in front of the house and protect what is behind.',
      draw: 'Draw weight: curl around the guard and settle on the button.',
      takeout: 'Take-out weight: hit it full and roll out — sweeping holds the line.' }[name];
  }
  onKey(code) {
    this.audio.ensure();
    if (code === 'Enter' || code === 'KeyT') this.throwStone();
    if (code === 'Digit1') this.preset('guard');
    if (code === 'Digit2') this.preset('draw');
    if (code === 'Digit3') this.preset('takeout');
    if (code === 'ArrowUp') this.adjustWeight(9);
    if (code === 'ArrowDown') this.adjustWeight(-9);
    if (code === 'KeyA' || code === 'ArrowLeft') this.spin = Math.max(-2, this.spin - 0.25);
    if (code === 'KeyD' || code === 'ArrowRight') this.spin = Math.min(2, this.spin + 0.25);
    if (code === 'KeyN') this.newMatch();
    if (code === 'KeyM') { this.audio.muted = !this.audio.muted; document.getElementById('soundBtn').textContent = `Sound: ${this.audio.muted ? 'off' : 'on'} (M)`; }
    if (code === 'KeyE') this.toggleEnds();
  }
  toggleEnds() { this.totalEnds = this.totalEnds === 4 ? 8 : 4;
    document.getElementById('endsBtn').textContent = `Ends: ${this.totalEnds} ⇄ ${this.totalEnds === 4 ? 8 : 4}`; this.newMatch(); }
  bindButtons() {
    document.getElementById('throwBtn').onclick = () => { this.audio.ensure(); this.throwStone(); };
    document.querySelectorAll('[data-shot]').forEach(b => b.onclick = () => this.preset(b.dataset.shot));
    document.getElementById('endsBtn').onclick = () => this.toggleEnds();
    document.getElementById('newBtn').onclick = () => this.newMatch();
    document.getElementById('soundBtn').onclick = () => this.onKey('KeyM');
  }
  throwStone() {
    if (this.phase !== 'aim' || this.turn !== 'ember') return;
    this.release('ember', this.aimAngle(), this.power, this.spin);
  }
  release(team, angle, power, spin) {
    const s = makeStone(team, SHEET.hackX, SHEET.hackY);
    s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power; s.spin = spin; s.thrown = true;
    this.stones.push(s); this.thrown[team]++; this.moving = s; this.phase = 'sliding'; this.trail = [];
    this.audio.release();
    this.message = team === 'ember' ? 'Away! Scrub the mouse / hold SPACE to sweep it farther and straighter!'
      : 'Frost is away — watch the curl…';
  }
  finishShot() {
    const s = this.moving;
    if (s && s.live && s.x < SHEET.hogX && !this.stones.some(o => o !== s && o.live && Math.hypot(o.x - s.x, o.y - s.y) < 44)) {
      s.live = false; this.message = 'Hogged! It never crossed the hog line, so the stone is pulled.';
    }
    this.audio.setRumble(0); this.moving = null;
    const done = this.thrown.ember >= STONES_PER_END && this.thrown.frost >= STONES_PER_END;
    if (done) return this.finishEnd();
    this.turn = this.turn === 'ember' ? 'frost' : 'ember';
    if (this.turn === 'frost') { this.phase = 'aiThink'; this.aiTimer = 1.0;
      this.message = `Frost to throw (${this.stonesLeft.frost} left). Hammer: ${TEAM[this.hammer].short}.`; }
    else { this.phase = 'aim';
      const last = this.stonesLeft.ember === 1 && this.hammer === 'ember';
      this.message = last ? '🔨 THE HAMMER — last stone of the end. Make it count!'
        : `Your stone (${this.stonesLeft.ember} left). Draw, guard, or take out?`; }
  }
  finishEnd() {
    const sc = scoreEnd(this.stones);
    const rec = { ember: 0, frost: 0 };
    if (sc.team) { rec[sc.team] = sc.points; this.score[sc.team] += sc.points; }
    this.endScores[this.end - 1] = rec;
    this.audio.scoreChime(sc.points);
    const blank = !sc.team;
    const nextHammer = blank ? this.hammer : (sc.team === 'ember' ? 'frost' : 'ember'); // scorer loses hammer
    const matchOver = this.end >= this.totalEnds && this.score.ember !== this.score.frost;
    this.banner = { title: blank ? `End ${this.end}: blanked!` : `End ${this.end}: ${TEAM[sc.team].short} scores ${sc.points}!`,
      lines: [`Score — EMBER ${this.score.ember} : ${this.score.frost} FROST`,
        blank ? `No stone in the house. Hammer stays with ${TEAM[this.hammer].short}.`
              : `${TEAM[sc.team].short} had the shot stone, so the 🔨 hammer passes to ${TEAM[nextHammer].short}.`,
        matchOver ? (this.score.ember > this.score.frost ? '🏆 YOU WIN THE MATCH! Press N to play again.' : 'Frost takes the match. Press N for a rematch.')
                  : this.end >= this.totalEnds ? 'Tied! An extra end decides it — hammer rules still apply.' : `End ${this.end + 1} coming up…`] };
    this.phase = 'banner'; this.bannerTimer = 3.6; this.nextHammer = nextHammer; this.matchOver = matchOver;
    this.message = this.banner.title;
  }
  advanceAfterBanner() {
    if (this.matchOver) { this.phase = 'over'; return; }
    this.end++; if (this.end > this.totalEnds) this.totalEnds = this.end; // extra end
    this.hammer = this.nextHammer; this.startEnd();
    this.message = `End ${this.end} — 🔨 hammer: ${TEAM[this.hammer].short}. ${this.turn === 'ember' ? 'You lead.' : 'Frost leads.'}`;
  }
  update(dt) {
    if (this.phase === 'aiThink') {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) { const shot = chooseAiShot(this, 0.55 + this.end * 0.08);
        this.message = `Frost calls: ${shot.plan}.`; this.release('frost', shot.angle, shot.power, shot.spin); }
    }
    if (this.phase === 'sliding') {
      const playerStone = this.moving?.team === 'ember';
      this.sweep = playerStone ? this.input.sweepPower(dt)
        : (this.moving && speedOf(this.moving) > 90 && Math.sin(performance.now() / 240) > 0.1 ? 0.62 : 0.15); // AI sweepers work too
      if (this.sweep > 0.35 && Math.random() < dt * 9) this.audio.sweepSwish(this.sweep);
      const steps = 3;
      for (let i = 0; i < steps; i++) stepStones(this.stones, dt / steps, this.sweep, s => this.audio.clack(s));
      if (this.moving?.live) {
        const m = this.moving, sp = speedOf(m);
        this.audio.setRumble(Math.min(1, sp / 480));
        if (this.sweep > 0.1 && sp > 30) this.trail.push({ x: m.x + m.vx / sp * 34, y: m.y + m.vy / sp * 34, a: Math.atan2(m.vy, m.vx), p: this.sweep });
        if (this.trail.length > 90) this.trail.shift();
      }
      if (allRest(this.stones)) this.finishShot();
    } else this.sweep = Math.max(0, this.sweep - dt * 2);
    if (this.phase === 'banner') { this.bannerTimer -= dt; if (this.bannerTimer <= 0) this.advanceAfterBanner(); }
  }
  draw() {
    drawIce(ctx, performance.now());
    drawBrushTrail(ctx, this.trail);
    if (this.phase === 'aim' && this.turn === 'ember') {
      const sim = simulateShot(this.stones, this.aimAngle(), this.power, this.spin, 0);
      drawAimPreview(ctx, sim.path, this.weightName.split(' —')[0]);
      const ghost = makeStone('ember', SHEET.hackX, SHEET.hackY); drawStone(ctx, ghost, false);
    }
    const shot = shotStoneOf(this.stones);
    for (const s of this.stones) drawStone(ctx, s, s === shot);
    if (this.phase === 'sliding' && this.moving?.live && this.sweep > 0.1) {
      const m = this.moving, sp = Math.max(1, speedOf(m));
      drawBroom(ctx, m.x + m.vx / sp * 56, m.y + m.vy / sp * 56, Math.atan2(m.vy, m.vx), this.sweep, m.team);
    }
    drawHud(ctx, this); drawMeters(ctx, this);
    if (this.banner && (this.phase === 'banner' || this.phase === 'over')) drawBanner(ctx, this.banner.title, this.banner.lines);
  }
  frame(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    if (!this.frozen) this.update(dt);
    this.draw();
    requestAnimationFrame(tt => this.frame(tt));
  }
  // Deterministic staged scenes for screenshots (?shot=cover|aim|sweep|score) — real renders of this code.
  stageFromQuery() {
    const q = new URLSearchParams(location.search), shot = q.get('shot'); if (!shot) return;
    this.frozen = true;
    const put = (team, x, y, spin = 0) => { const s = makeStone(team, x, y); s.thrown = true; s.angle = x * 0.01; s.spin = spin; this.stones.push(s); return s; };
    this.end = 3; this.score = { ember: 4, frost: 3 }; this.hammer = 'ember';
    this.endScores = [{ ember: 3, frost: 0 }, { ember: 1, frost: 3 }, undefined, undefined];
    this.thrown = { ember: 6, frost: 6 };
    // a busy house: guards, shot stone, counters from both teams
    put('frost', 812, 300); put('ember', 848, 448); put('ember', 1006, 338); put('frost', 1078, 402);
    put('ember', 1030, 376); put('frost', 972, 428); put('ember', 1108, 318); put('frost', 905, 372);
    if (shot === 'cover' || shot === 'sweep') {
      const m = put('ember', shot === 'sweep' ? 862 : 700, shot === 'sweep' ? 402 : 318, 1.2); m.vx = 300; m.vy = shot === 'sweep' ? -18 : 26;
      this.moving = m; this.phase = 'sliding'; this.sweep = 0.92; this.power = 468; this.spin = 1.2;
      for (let i = 0; i < 26; i++) this.trail.push({ x: 470 + i * 10, y: 292 + Math.sin(i / 4) * 14 + i * 1.1, a: 0.08, p: 0.55 + (i % 5) * 0.1 });
      this.message = shot === 'sweep' ? 'Sweepers on it! The brush holds the line past the guard…' : 'HARD! Sweeping straightens the line — draw around the guard to the button!';
    } else if (shot === 'aim') {
      this.phase = 'aim'; this.turn = 'ember'; this.power = 470; this.spin = -1.0;
      this.input.mouse = { x: 1010, y: 355 };
      this.message = 'Draw called: left curl bends around the guard — dotted line is the true path.';
    } else if (shot === 'score') {
      this.thrown = { ember: 8, frost: 8 }; this.phase = 'banner';
      this.endScores[2] = { ember: 3, frost: 0 }; this.score = { ember: 7, frost: 3 };
      this.banner = { title: 'End 3: EMBER scores 3!',
        lines: ['Score — EMBER 7 : 3 FROST', 'EMBER had the shot stone, so the 🔨 hammer passes to FROST.', 'End 4 coming up…'] };
      this.message = 'End 3: EMBER scores 3 — hammer passes to FROST.';
      this.sweep = 0.2; this.power = 455; this.spin = 1;
    }
  }
}
new CurlingMatch();
