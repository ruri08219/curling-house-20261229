// physics.js — stone sliding, curl, sweeping effect, collisions and house scoring.
export const SHEET = { left: 34, right: 1246, top: 118, bottom: 622, hackX: 150, hackY: 370,
  houseX: 1036, houseY: 370, houseR: 152, hogX: 500, backX: 1212, teeX: 1036, stoneR: 19 };
export const FRICTION = 115;            // px/s^2 on unswept pebble ice
export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: Math.random() * 6.28, live: true, thrown: false, id: Math.random() };
}
export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function allRest(stones) { return stones.every(s => !s.live || speedOf(s) < 4); }
// One physics step. sweep = 0..1 brushing power in front of the moving stone:
// sweeping warms the pebble, so friction drops AND the curl straightens — the
// stone runs farther and holds its line, exactly the trade a skip calls for.
export function stepStones(stones, dt, sweep, onClack) {
  for (const s of stones) {
    if (!s.live) continue;
    const sp = speedOf(s); if (sp < 0.01) continue;
    const ux = s.vx / sp, uy = s.vy / sp;
    const curlAccel = s.spin * 13 * Math.min(1, sp / 260) * (1 - 0.72 * sweep);
    s.vx += (-uy * curlAccel) * dt; s.vy += (ux * curlAccel) * dt;   // curl grows as it slows
    const fric = FRICTION * (1 - 0.20 * sweep) * dt;
    const ns = Math.max(0, speedOf(s) - fric);
    const k = speedOf(s) ? ns / speedOf(s) : 0; s.vx *= k; s.vy *= k;
    s.x += s.vx * dt; s.y += s.vy * dt; s.angle += s.spin * dt * 0.9;
    if (s.y < SHEET.top + SHEET.stoneR) { s.y = SHEET.top + SHEET.stoneR; s.vy = Math.abs(s.vy) * 0.45; }
    if (s.y > SHEET.bottom - SHEET.stoneR) { s.y = SHEET.bottom - SHEET.stoneR; s.vy = -Math.abs(s.vy) * 0.45; }
    if (s.x > SHEET.backX + 26 || s.x < SHEET.left - 30) s.live = false; // through the house / out
  }
  // Equal-mass granite collisions: exchange the normal component, keep the tangent.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j]; if (!a.live || !b.live) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel >= 0) continue;
    const imp = -rel * 0.94;
    a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    a.spin *= 0.55; b.spin = a.spin * 0.6;
    if (onClack && Math.abs(rel) > 26) onClack(Math.min(1, Math.abs(rel) / 420));
  }
}
// Simulate a thrown stone (no rendering) — used for the aim preview and the AI's search.
export function simulateShot(stones, angle, power, spin, sweepPlan = 0) {
  const sim = stones.filter(s => s.live).map(s => ({ ...s }));
  const shot = makeStone('sim', SHEET.hackX, SHEET.hackY);
  shot.vx = Math.cos(angle) * power; shot.vy = Math.sin(angle) * power; shot.spin = spin; shot.thrown = true;
  sim.push(shot); const path = [];
  for (let t = 0; t < 14; t += 1 / 60) {
    stepStones(sim, 1 / 60, sweepPlan);
    if (Math.round(t * 60) % 9 === 0) path.push({ x: shot.x, y: shot.y });
    if (allRest(sim)) break;
  }
  return { stones: sim, shot, path };
}
// Curling scoring: only the team with the stone nearest the button scores,
// one point per stone nearer than the opponent's best, inside the house.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => s.live && Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) <= SHEET.houseR + SHEET.stoneR)
    .map(s => ({ team: s.team, d: Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY) })).sort((a, b) => a.d - b.d);
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const winner = inHouse[0].team, bestOpp = inHouse.find(s => s.team !== winner);
  const counting = inHouse.filter(s => s.team === winner && (!bestOpp || s.d < bestOpp.d));
  return { team: winner, points: counting.length, counting };
}
export function nearestStone(stones, team) {
  let best = null;
  for (const s of stones) if (s.live && s.team === team) {
    const d = Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
    if (!best || d < best.d) best = { stone: s, d };
  }
  return best;
}
