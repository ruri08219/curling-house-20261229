// ai.js — the Frost skip: searches real simulated shots (draws, guards, take-outs, freezes)
// and plays the one whose resting position scores best, with human-sized error.
import { SHEET, simulateShot, scoreEnd, nearestStone } from './physics.js';

export function describeAiPlan(state) {
  const mine = nearestStone(state.stones, 'frost'), theirs = nearestStone(state.stones, 'ember');
  if (theirs && theirs.d < SHEET.houseR && (!mine || theirs.d < mine.d)) return 'take-out the shot stone';
  if (mine && mine.d < 70) return 'guard the shot stone';
  return 'draw to the button';
}
// Evaluate a simulated resting layout from Frost's point of view.
export function evaluateLayout(stones, lastStone) {
  const sc = scoreEnd(stones);
  let v = 0;
  if (sc.team === 'frost') v += 100 + sc.points * 46;
  if (sc.team === 'ember') v -= 100 + sc.points * 46;
  const mine = nearestStone(stones, 'frost'), theirs = nearestStone(stones, 'ember');
  if (mine) v -= mine.d * 0.32;
  if (theirs) v += Math.min(theirs.d, 260) * 0.16;
  for (const s of stones) { // guards in front of the house are worth keeping
    if (!s.live) continue;
    const guardZone = s.x > SHEET.houseX - 330 && s.x < SHEET.houseX - SHEET.houseR && Math.abs(s.y - SHEET.houseY) < 95;
    if (guardZone) v += s.team === 'frost' ? 13 : -10;
  }
  if (lastStone && !lastStone.live) v -= 26;                 // thrown through: wasted stone
  if (lastStone && lastStone.live && lastStone.x < SHEET.hogX) v -= 18; // hogged
  return v;
}
// Grid-search angle x weight x curl through the true physics, then add error.
export function chooseAiShot(state, difficulty = 1) {
  const plan = describeAiPlan(state);
  let best = null;
  for (const spin of [-1.5, -0.8, 0.8, 1.5])
    for (let power = 330; power <= 640; power += 26)
      for (let deg = -7; deg <= 7; deg += 1.4) {
        const angle = deg * Math.PI / 180;
        const sim = simulateShot(state.stones, angle, power, spin, 0.25);
        const v = evaluateLayout(sim.stones, sim.shot) + (plan === 'guard the shot stone' && sim.shot.x > SHEET.houseX - 340 && sim.shot.x < SHEET.houseX - 150 ? 22 : 0);
        if (!best || v > best.v) best = { angle, power, spin, v };
      }
  const err = (1.15 - difficulty * 0.35);
  best.angle += (Math.random() - 0.5) * 0.011 * err;
  best.power *= 1 + (Math.random() - 0.5) * 0.028 * err;
  best.plan = plan;
  return best;
}
