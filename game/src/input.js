// input.js — mouse aim, wheel/keys for weight and curl, drag-to-throw, and sweep scrubbing.
export class Input {
  constructor(canvas, game) {
    this.game = game; this.mouse = { x: 1036, y: 370 }; this.lastX = 0; this.scrub = 0;
    this.keys = new Set(); this.dragging = false; this.dragStart = null;
    const pos = e => { const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height }; };
    canvas.addEventListener('mousemove', e => {
      const p = pos(e);
      this.scrub = Math.min(1, this.scrub + Math.abs(p.x - this.lastX) / 260); // fast scrubbing = hard sweeping
      this.lastX = p.x; this.mouse = p;
      if (this.dragging && this.dragStart) game.setWeightFromDrag(this.dragStart, p);
    });
    canvas.addEventListener('mousedown', e => { game.audio.ensure(); this.dragging = true; this.dragStart = pos(e); });
    window.addEventListener('mouseup', () => {
      if (this.dragging && game.dragArmed) game.throwStone();
      this.dragging = false; this.dragStart = null; game.dragArmed = false;
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); game.adjustWeight(e.deltaY < 0 ? 9 : -9); }, { passive: false });
    window.addEventListener('keydown', e => {
      if (e.code === 'Space') e.preventDefault();
      this.keys.add(e.code); game.onKey(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
  }
  // Sweep power this frame: scrub speed, held SPACE, or holding the mouse down and moving.
  sweepPower(dt) {
    this.scrub = Math.max(0, this.scrub - dt * 1.7);
    let p = this.scrub;
    if (this.keys.has('Space')) p = Math.max(p, 0.88);
    if (this.dragging && this.game.phase === 'sliding') p = Math.max(p, 0.55 + this.scrub * 0.45);
    return Math.min(1, p);
  }
}
