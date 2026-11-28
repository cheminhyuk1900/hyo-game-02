// 웨이브 온 — 무기 그림. 손잡이가 원점, 날은 위쪽(-y)을 향한다. s = 배율 (1이면 길이 약 40px)
import { glow } from './art.js';

const OL = '#2a2620';
function blade(c, pts, fill, line = OL) {
  c.beginPath(); c.moveTo(...pts[0]); pts.slice(1).forEach((p) => c.lineTo(...p)); c.closePath();
  c.fillStyle = fill; c.fill(); c.lineWidth = 1.2; c.strokeStyle = line; c.lineJoin = 'round'; c.stroke();
}
function shaft(c, len, col = '#8a6a40') {
  c.fillStyle = col; c.strokeStyle = OL; c.lineWidth = 1;
  c.beginPath(); c.roundRect(-1.6, -len, 3.2, len + 6, 1); c.fill(); c.stroke();
}
function guard(c, w, col = '#5a4a2a') { c.fillStyle = col; c.strokeStyle = OL; c.lineWidth = 1; c.fillRect(-w / 2, -1, w, 3.5); c.strokeRect(-w / 2, -1, w, 3.5); }
function grip(c, col = '#4a3420') { c.fillStyle = col; c.fillRect(-1.6, 2, 3.2, 7); }

const DRAW = {
  stick(c) {
    c.strokeStyle = OL; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(2, -14, -1, -34); c.stroke();
    c.strokeStyle = '#8a6a40'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#6a4a28'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(1, -16); c.lineTo(6, -22); c.stroke();
  },
  rusty(c) {
    blade(c, [[-2.6, -1], [-2.6, -30], [0, -34], [2.6, -30], [2.6, -1]], '#9a8f80');
    c.fillStyle = '#7a4a2a'; c.beginPath(); c.arc(-1, -12, 1.4, 0, 7); c.arc(1, -22, 1.1, 0, 7); c.fill();
    guard(c, 13); grip(c);
  },
  javelin(c) {
    shaft(c, 30);
    blade(c, [[0, -42], [4, -32], [1.5, -26], [-1.5, -26], [-4, -32]], '#c8ccc4');
  },
  steel(c) {
    blade(c, [[-2.8, -1], [-2.8, -32], [0, -37], [2.8, -32], [2.8, -1]], '#d4d8dc');
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, -32); c.stroke();
    guard(c, 14, '#7a7e86'); grip(c, '#2a3040');
  },
  merc(c) {
    shaft(c, 34, '#6a4a2a');
    blade(c, [[0, -48], [5, -38], [2, -32], [-2, -32], [-5, -38]], '#b8bcc0');
    c.fillStyle = '#8a3a2a'; c.fillRect(-3, -33, 6, 3);
  },
  abyss(c) {
    shaft(c, 34, '#2a2a3a');
    glow(c, 0, -40, 12, 'rgba(90,140,255,.45)');
    blade(c, [[0, -52], [5, -40], [2, -32], [-2, -32], [-5, -40]], '#3a5a9a', '#14203a');
    c.strokeStyle = '#9ac0ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -49); c.lineTo(0, -35); c.stroke();
  },
  witch(c) {
    shaft(c, 26, '#4a3a2a');
    glow(c, 0, -32, 13, 'rgba(184,138,232,.45)');
    c.fillStyle = '#5a3a6a'; c.strokeStyle = OL; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -32, 7, 9, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#d8b0ff'; for (const [x, y] of [[-6, -34], [6, -30], [0, -41]]) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }
  },
  doom(c) {
    glow(c, 0, -22, 16, 'rgba(240,160,64,.35)');
    blade(c, [[-4.5, -1], [-5, -30], [-2, -40], [0, -44], [2, -40], [5, -30], [4.5, -1]], '#3a3434', '#140e0e');
    c.strokeStyle = '#f0a040'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -4); c.lineTo(0, -38); c.stroke();
    guard(c, 18, '#c9a64a'); grip(c, '#2a1a14');
  },
  shadow(c) {
    shaft(c, 40, '#1e1e26');
    glow(c, 0, -48, 12, 'rgba(240,160,64,.4)');
    blade(c, [[0, -60], [4, -46], [1.6, -40], [-1.6, -40], [-4, -46]], '#2a2a34', '#0a0a10');
    c.strokeStyle = '#f0a040'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -57); c.lineTo(0, -43); c.stroke();
    c.fillStyle = '#3a2a4a'; c.beginPath(); c.moveTo(-2, -40); c.lineTo(-7, -30); c.lineTo(-1, -36); c.fill();
  },
  blackmoon(c) {
    glow(c, 4, -22, 22, 'rgba(200,190,255,.55)');
    c.fillStyle = '#2a2440'; c.strokeStyle = '#e8e0ff'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-3, 2); c.bezierCurveTo(-12, -16, -2, -36, 12, -42); c.bezierCurveTo(2, -30, 0, -14, 4, 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#6a5a3a'; c.fillRect(-2, 2, 5, 9);
  },
};

export function drawWeapon(c, id, x = 0, y = 0, angle = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(s, s); (DRAW[id] || DRAW.stick)(c); c.restore();
}

// 아이콘: size×size 칸 가운데에 비스듬히
export function drawWeaponIcon(c, id, size) {
  const len = { shadow: 62, abyss: 54, merc: 50, javelin: 44, blackmoon: 46 }[id] || 42;
  const s = (size * 0.95) / (len + 10);
  drawWeapon(c, id, size * 0.36, size * 0.68, Math.PI / 4, s);
}
