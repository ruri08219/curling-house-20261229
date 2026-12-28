// render.js — top-down pebbled ice, painted house, granite stones, brush trail, HUD scoreboard.
import { SHEET, scoreEnd, speedOf } from './physics.js';
export const TEAM = {
  ember: { name: 'EMBER (you)', short: 'EMBER', main: '#d8442c', dark: '#8f2415', light: '#ffb59d' },
  frost: { name: 'FROST (AI skip)', short: 'FROST', main: '#1479a8', dark: '#0a4a6b', light: '#a8e2ff' },
};
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export function drawIce(c, t) {
  const g = c.createLinearGradient(0, 0, 1280, 720);
  g.addColorStop(0, '#0a2236'); g.addColorStop(1, '#123a55'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  // wooden boards + sheet
  c.fillStyle = '#5a3d24'; rr(c, 18, 102, 1244, 536, 18); c.fill();
  c.fillStyle = '#7a5533'; rr(c, 24, 108, 1232, 524, 14); c.fill();
  const ice = c.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  ice.addColorStop(0, '#eef8fd'); ice.addColorStop(.5, '#d9edf7'); ice.addColorStop(1, '#c4e2f1');
  c.fillStyle = ice; rr(c, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10); c.fill();
  c.save(); rr(c, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 10); c.clip();
  // pebbled texture (deterministic speckle) + skate scuffs
  for (let i = 0; i < 900; i++) {
    const x = SHEET.left + ((i * 613) % 1200), y = SHEET.top + ((i * 389) % 500);
    c.fillStyle = i % 3 ? 'rgba(255,255,255,.5)' : 'rgba(120,175,205,.35)';
    c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
  }
  c.strokeStyle = 'rgba(140,190,220,.28)'; c.lineWidth = 7;
  for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(60, 170 + i * 66); c.bezierCurveTo(420, 140 + i * 70, 800, 200 + i * 62, 1230, 165 + i * 66); c.stroke(); }
  // centre line, hog line, tee/back lines
  c.strokeStyle = 'rgba(20,90,140,.55)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(SHEET.left, SHEET.houseY); c.lineTo(SHEET.right, SHEET.houseY); c.stroke();
  c.strokeStyle = '#c63b2a'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(SHEET.hogX, SHEET.top); c.lineTo(SHEET.hogX, SHEET.bottom); c.stroke();
  c.fillStyle = '#c63b2a'; c.font = 'bold 15px Verdana'; c.fillText('HOG LINE — cross it or the stone is pulled', SHEET.hogX - 330, SHEET.top + 24);
  c.strokeStyle = 'rgba(20,90,140,.7)'; c.lineWidth = 4;
  for (const x of [SHEET.teeX, SHEET.backX]) { c.beginPath(); c.moveTo(x, SHEET.top); c.lineTo(x, SHEET.bottom); c.stroke(); }
  c.fillStyle = '#145a8c'; c.fillText('BACK LINE', SHEET.backX - 44, SHEET.bottom - 12);
  // the house: 12ft / 8ft / 4ft rings + button
  const rings = [[152, '#2e7fc2'], [114, '#f4fbff'], [76, '#d8442c'], [38, '#f4fbff']];
  for (const [r, col] of rings) { c.fillStyle = col; c.beginPath(); c.arc(SHEET.houseX, SHEET.houseY, r, 0, 7); c.fill();
    c.strokeStyle = 'rgba(10,50,80,.35)'; c.lineWidth = 2; c.stroke(); }
  c.fillStyle = '#123a55'; c.beginPath(); c.arc(SHEET.houseX, SHEET.houseY, 13, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 12px Verdana'; c.textAlign = 'center'; c.fillText('BUTTON', SHEET.houseX, SHEET.houseY + 4); c.textAlign = 'left';
  // hack (starting footholds)
  c.fillStyle = '#33424e'; rr(c, SHEET.hackX - 34, SHEET.hackY - 30, 16, 60, 5); c.fill();
  c.fillStyle = '#145a8c'; c.font = 'bold 14px Verdana'; c.fillText('HACK', SHEET.hackX - 34, SHEET.hackY + 52);
  c.fillStyle = 'rgba(20,90,140,.75)'; c.font = 'italic 17px Georgia';
  c.fillText('“Button & Broom” — the Lantern Rink, est. tonight', 52, SHEET.bottom - 14);
  // lantern glow in the corners (rink character)
  for (const [x, y] of [[70, 150], [1210, 150], [70, 592], [1210, 592]]) {
    const lg = c.createRadialGradient(x, y, 2, x, y, 90);
    lg.addColorStop(0, 'rgba(255,190,90,.55)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(x, y, 90, 0, 7); c.fill();
    c.fillStyle = '#ffb84d'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
  }
  c.restore();
}
export function drawBrushTrail(c, trail) {
  // Frosty brushed streaks the sweepers leave ahead of the stone.
  for (const p of trail) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.a);
    c.fillStyle = `rgba(255,255,255,${0.10 + p.p * 0.30})`;
    rr(c, -34, -17, 68, 34, 16); c.fill();
    c.strokeStyle = `rgba(90,160,200,${0.25 + p.p * 0.45})`; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-30, i * 7); c.lineTo(30, i * 7 + 4); c.stroke(); }
    c.restore();
  }
}
export function drawStone(c, s, isShot) {
  if (!s.live) return;
  const T = TEAM[s.team] || TEAM.ember;
  c.save(); c.translate(s.x, s.y);
  c.fillStyle = 'rgba(10,40,60,.30)'; c.beginPath(); c.ellipse(4, 6, 20, 17, 0, 0, 7); c.fill();
  const g = c.createRadialGradient(-6, -7, 3, 0, 0, 20);
  g.addColorStop(0, '#f2f5f7'); g.addColorStop(.65, '#aeb9c2'); g.addColorStop(1, '#6d7a85');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, SHEET.stoneR, 0, 7); c.fill();
  c.strokeStyle = '#46525c'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(70,82,92,.6)'; c.beginPath(); c.arc(0, 0, 14.5, 0, 7); c.stroke(); // running band
  c.rotate(s.angle);
  c.fillStyle = T.main; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
  c.fillStyle = T.dark; rr(c, -11, -3.5, 22, 7, 3.5); c.fill();          // handle bar
  c.fillStyle = T.light; c.beginPath(); c.arc(7, 0, 3.4, 0, 7); c.fill(); // handle knob shows spin
  c.restore();
  if (isShot) { c.strokeStyle = '#ffb84d'; c.lineWidth = 3; c.setLineDash([6, 5]);
    c.beginPath(); c.arc(s.x, s.y, 27, 0, 7); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#8a5a00'; c.font = 'bold 13px Verdana'; c.textAlign = 'center';
    c.fillText('SHOT STONE', s.x, s.y - 34); c.textAlign = 'left'; }
}
export function drawBroom(c, x, y, angle, power, team) {
  c.save(); c.translate(x, y); c.rotate(angle);
  c.strokeStyle = '#7a5533'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(46, -34); c.stroke();
  c.fillStyle = TEAM[team].main; rr(c, -30, -9, 60, 18, 6); c.fill();
  c.strokeStyle = '#e8d9a0'; c.lineWidth = 2;
  for (let i = -26; i <= 26; i += 6) { c.beginPath(); c.moveTo(i, 8); c.lineTo(i + (power > .4 ? 5 : 0), 19); c.stroke(); }
  c.restore();
  c.fillStyle = '#8a5a00'; c.font = 'bold 15px Verdana'; c.textAlign = 'center';
  c.fillText(power > .55 ? 'HARD! SWEEPING!' : 'SWEEP!', x, y - 46); c.textAlign = 'left';
}
export function drawAimPreview(c, path, weightLabel) {
  path.forEach((p, i) => { if (i % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(p.x, p.y, 7, 0, 7); c.fill(); c.fillStyle = '#123a55'; c.beginPath(); c.arc(p.x, p.y, 4.6, 0, 7); c.fill(); } });
  if (path.length) { const end = path[path.length - 1];
    c.strokeStyle = '#c63b2a'; c.lineWidth = 3; c.beginPath(); c.arc(end.x, end.y, 22, 0, 7); c.stroke();
    c.fillStyle = '#c63b2a'; c.font = 'bold 15px Verdana'; c.textAlign = 'center';
    c.fillText(weightLabel, end.x, end.y - 30); c.textAlign = 'left'; }
}
export function drawHud(c, st) {
  // Scoreboard in the sport's own spirit: ends across the top, hammer marked.
  c.fillStyle = 'rgba(7,26,40,.92)'; rr(c, 18, 10, 1244, 88, 14); c.fill();
  c.strokeStyle = '#6fb6d9'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#ffd98a'; c.font = 'bold 27px Georgia'; c.fillText('🥌 Button & Broom', 34, 46);
  c.fillStyle = '#b9d9ea'; c.font = '14px Verdana';
  c.fillText('Championship curling vs the Frost skip', 34, 72);
  const x0 = 468, cw = 44;
  c.font = 'bold 14px Verdana'; c.fillStyle = '#b9d9ea'; c.fillText('END', x0 - 52, 36);
  for (let e = 1; e <= st.totalEnds; e++) {
    c.fillStyle = e === st.end ? '#ffd98a' : '#7fa8bf'; c.textAlign = 'center';
    c.fillText(String(e), x0 + (e - 1) * cw + cw / 2, 36); c.textAlign = 'left';
  }
  ['ember', 'frost'].forEach((team, row) => {
    const y = 60 + row * 28, T = TEAM[team];
    c.fillStyle = T.main; c.beginPath(); c.arc(420, y - 5, 9, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 15px Verdana'; c.fillText(T.short, 352, y);
    if (st.hammer === team) { c.fillStyle = '#ffd98a'; c.fillText('🔨', 424, y); }
    for (let e = 1; e <= st.totalEnds; e++) {
      const v = st.endScores[e - 1]?.[team];
      c.fillStyle = e === st.end ? 'rgba(255,217,138,.18)' : 'rgba(255,255,255,.06)';
      rr(c, x0 + (e - 1) * cw + 2, y - 19, cw - 4, 24, 5); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center';
      c.fillText(v === undefined ? '·' : String(v), x0 + (e - 1) * cw + cw / 2, y); c.textAlign = 'left';
    }
    c.fillStyle = '#ffd98a'; c.font = 'bold 24px Verdana';
    c.fillText(String(st.score[team]), x0 + st.totalEnds * cw + 16, y + 2);
  });
  c.fillStyle = '#fff'; c.font = 'bold 16px Verdana';
  c.fillText(`END ${st.end}/${st.totalEnds}`, 1052, 38);
  c.fillStyle = '#ffd98a'; c.fillText(`🔨 Hammer: ${TEAM[st.hammer].short}`, 1052, 62);
  c.fillStyle = '#b9d9ea'; c.font = '14px Verdana';
  const left = st.stonesLeft;
  c.fillText(`Stones left  ●${left.ember} ember   ●${left.frost} frost`, 1052, 84);
}
export function drawMeters(c, st) {
  // Bottom strip: weight, curl, sweep — the three decisions of every shot.
  c.fillStyle = 'rgba(7,26,40,.92)'; rr(c, 18, 642, 1244, 68, 14); c.fill();
  c.strokeStyle = '#6fb6d9'; c.stroke();
  const meter = (x, label, frac, text, col) => {
    c.fillStyle = '#b9d9ea'; c.font = 'bold 14px Verdana'; c.fillText(label, x, 666);
    c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x, 674, 250, 18, 9); c.fill();
    c.fillStyle = col; rr(c, x, 674, Math.max(10, 250 * Math.min(1, Math.max(0, frac))), 18, 9); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 14px Verdana'; c.fillText(text, x + 8, 688);
  };
  meter(36, 'WEIGHT  (wheel / ↑↓ / drag)', (st.power - 300) / 380, st.weightName, '#d8442c');
  // curl meter is centred: left curl / straight / right curl
  c.fillStyle = '#b9d9ea'; c.font = 'bold 14px Verdana'; c.fillText('CURL / SPIN  (A ← → D)', 330, 666);
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, 330, 674, 250, 18, 9); c.fill();
  c.fillStyle = '#ffd98a'; c.fillRect(453, 674, 3, 18);
  c.beginPath(); c.arc(455 + st.spin * 58, 683, 10, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.fillText(st.spin < -0.2 ? '◀ curls left' : st.spin > 0.2 ? 'curls right ▶' : 'straight', 338, 688);
  meter(624, 'SWEEP  (scrub mouse / SPACE)', st.sweep, st.sweep > .55 ? 'HARD — line straightens, stone runs!' : st.sweep > .12 ? 'sweeping…' : 'brush ready', '#37b6e8');
  c.fillStyle = '#ffd98a'; c.font = 'bold 16px Verdana';
  wrapText(c, st.message, 920, 664, 330, 20);
}
export function wrapText(c, text, x, y, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = y;
  for (const w of words) { if (c.measureText(line + w).width > maxW && line) { c.fillText(line, x, yy); line = ''; yy += lh; } line += w + ' '; }
  c.fillText(line, x, yy);
}
export function drawBanner(c, title, lines) {
  c.fillStyle = 'rgba(7,26,40,.78)'; rr(c, 330, 210, 620, 300, 20); c.fill();
  c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.stroke();
  c.textAlign = 'center'; c.fillStyle = '#ffd98a'; c.font = 'bold 40px Georgia';
  c.fillText(title, 640, 282);
  c.fillStyle = '#fff'; c.font = '20px Verdana';
  lines.forEach((l, i) => c.fillText(l, 640, 332 + i * 34));
  c.textAlign = 'left';
}
export function shotStoneOf(stones) {
  const sc = scoreEnd(stones); if (!sc.team) return null;
  let best = null;
  for (const s of stones) if (s.live && s.team === sc.team) {
    const d = Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
    if (!best || d < best.d) best = { s, d };
  }
  return best?.s || null;
}
export { speedOf };
