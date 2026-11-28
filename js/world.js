// 웨이브 온 — 숲 지도: 장애물 배치, 충돌, 배경·소품 그리기
import { cel2, E, PG, glow, shadow, dk } from './art.js';

export const W = 360;
export const H = 740;

// 플레이어가 움직일 수 있는 범위 (위 HUD·아래 조작부 영역은 피함)
export const BOUNDS = { x0: 12, x1: 348, y0: 196, y1: 592 };
// 몬스터가 나오는 곳: 위쪽 유적의 문, 아래쪽 돌 고리
export const SPAWNS = [
  { x: 181, y: 182, name: '유적의 문' },
  { x: 250, y: 566, name: '돌 고리' },
];
export const PLAYER_START = { x: 180, y: 420 };

// 충돌하는 소품. wall: 사각형(아랫면), tree·pillar: 원
export const PROPS = [
  { kind: 'wall', x: 96, y: 206, w: 42, h: 26, t: 10 },
  { kind: 'wall', x: 222, y: 200, w: 46, h: 30, t: 12 },
  { kind: 'wall', x: 16, y: 330, w: 58, h: 30, t: 10 },
  { kind: 'wall', x: 286, y: 410, w: 50, h: 36, t: 12 },
  { kind: 'wall', x: 20, y: 520, w: 40, h: 22, t: 8 },
  { kind: 'pillar', x: 320, y: 286, r: 11 },
  { kind: 'tree', x: 26, y: 256, r: 18, size: 26 },
  { kind: 'tree', x: 348, y: 190, r: 16, size: 22 },
  { kind: 'tree', x: 340, y: 528, r: 20, size: 28 },
  { kind: 'tree', x: 42, y: 456, r: 16, size: 22 },
];
for (const p of PROPS) {
  if (p.kind === 'wall') {
    p.cx = p.x; p.cy = p.y + p.t; p.cw = p.w; p.ch = p.h; // 충돌 사각형
    p.sortY = p.y + p.t + p.h;
  } else {
    p.sortY = p.y + p.r * 0.6;
  }
}

// 원(x,y,r)을 장애물 밖으로 밀어낸다.
export function resolveCollisions(ent) {
  for (const p of PROPS) {
    if (p.kind === 'wall') {
      const nx = Math.max(p.cx, Math.min(ent.x, p.cx + p.cw));
      const ny = Math.max(p.cy, Math.min(ent.y, p.cy + p.ch));
      let dx = ent.x - nx, dy = ent.y - ny;
      const d2 = dx * dx + dy * dy;
      if (d2 < ent.r * ent.r) {
        if (d2 === 0) { // 중심이 안에 들어간 경우: 가장 가까운 면으로
          const l = ent.x - p.cx, r = p.cx + p.cw - ent.x, t = ent.y - p.cy, b = p.cy + p.ch - ent.y;
          const m = Math.min(l, r, t, b);
          if (m === l) ent.x = p.cx - ent.r; else if (m === r) ent.x = p.cx + p.cw + ent.r;
          else if (m === t) ent.y = p.cy - ent.r; else ent.y = p.cy + p.ch + ent.r;
        } else {
          const d = Math.sqrt(d2), push = ent.r - d;
          ent.x += (dx / d) * push; ent.y += (dy / d) * push;
        }
      }
    } else {
      const dx = ent.x - p.x, dy = ent.y - p.y, d = Math.hypot(dx, dy), min = ent.r + p.r;
      if (d < min && d > 0) { ent.x += (dx / d) * (min - d); ent.y += (dy / d) * (min - d); }
    }
  }
}

// ---------- 그리기 ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function wallShape(c, x, y, w, h, t) {
  shadow(c, x + w / 2 + 8, y + h + t * 0.6, w * 0.55, 6, 0.3);
  cel2(c, PG([[x, y + t], [x + w, y + t], [x + w, y + t + h], [x, y + t + h]]), '#8a8774', '#6a6858');
  c.fillStyle = '#b6b29a'; c.beginPath(); c.moveTo(x, y + t); c.lineTo(x + w * 0.2, y); c.lineTo(x + w * 0.45, y + 4);
  c.lineTo(x + w * 0.6, y - 2); c.lineTo(x + w, y + t * 0.6); c.lineTo(x + w, y + t); c.closePath(); c.fill();
  c.strokeStyle = '#5a584a'; c.lineWidth = 1.2; c.stroke();
  c.strokeStyle = 'rgba(60,58,48,.6)'; c.lineWidth = 1;
  for (let r = 1; r < h / 9; r++) { c.beginPath(); c.moveTo(x, y + t + r * 9); c.lineTo(x + w, y + t + r * 9); c.stroke(); }
  c.fillStyle = 'rgba(110,140,70,.85)'; c.beginPath(); c.ellipse(x + w * 0.3, y + t + 2, w * 0.18, 3, 0, 0, 7); c.fill();
}

export function drawProp(c, p) {
  if (p.kind === 'wall') wallShape(c, p.x, p.y, p.w, p.h, p.t);
  else if (p.kind === 'pillar') {
    shadow(c, p.x + 2, p.y + 14, 16, 5);
    cel2(c, PG([[p.x - 10, p.y - 34], [p.x + 10, p.y - 34], [p.x + 10, p.y + 10], [p.x - 10, p.y + 10]]), '#94907c', '#6e6a5a');
    cel2(c, E(p.x, p.y - 34, 10, 4), '#b6b29a');
  } else if (p.kind === 'tree') {
    const r = p.size, x = p.x, y = p.y - 6;
    shadow(c, x + r * 0.5, y + r * 0.6, r * 1.1, r * 0.55, 0.32);
    for (const [dx, dy, k] of [[0, 0, 1], [-0.55, 0.25, 0.72], [0.55, 0.3, 0.72], [0, -0.5, 0.7]])
      cel2(c, E(x + dx * r, y + dy * r, r * k, r * k), '#6a7a3e', '#46562a', 'rgba(220,230,170,.55)', r * 0.3, r * 0.35);
  }
}

// 배경(땅·돌길·풀·꽃·생성지)을 한 번 그린다.
export function drawGround(c) {
  seed = 7;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8a978a'); g.addColorStop(0.25, '#7d8a5a'); g.addColorStop(1, '#6a7a44');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++) {
    const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 60;
    glow(c, x, y, r, rnd() < 0.5 ? 'rgba(150,160,100,.35)' : 'rgba(60,74,40,.35)');
  }
  // 깨진 돌바닥
  for (let i = 0; i < 80; i++) {
    const x = 100 + rnd() * 170, y = 220 + rnd() * 340;
    c.fillStyle = `rgba(${140 + rnd() * 20},${140 + rnd() * 15},${120 + rnd() * 15},.5)`;
    c.beginPath(); c.roundRect(x, y, 12 + rnd() * 12, 8 + rnd() * 6, 2); c.fill();
  }
  // 위쪽 유적의 문 (흐릿하게)
  c.save(); c.globalAlpha = 0.75;
  wallShape(c, 150, 96, 16, 70, 6); wallShape(c, 196, 96, 16, 70, 6);
  c.strokeStyle = 'rgba(150,148,128,.9)'; c.lineWidth = 12; c.beginPath(); c.arc(181, 120, 26, Math.PI, Math.PI * 1.65); c.stroke();
  c.restore();
  glow(c, 181, 170, 46, 'rgba(200,190,150,.3)');
  // 아래쪽 돌 고리
  glow(c, 250, 575, 80, 'rgba(200,190,150,.35)');
  for (let k = 0; k < 8; k++) {
    if (k % 3 === 2) continue;
    const a = (k / 8) * 6.283, sx = 250 + Math.cos(a) * 52, sy = 575 + Math.sin(a) * 22;
    shadow(c, sx + 4, sy + 6, 8, 3);
    cel2(c, PG([[sx - 6, sy + 6], [sx - 5, sy - 10 - (k % 3) * 4], [sx + 2, sy - 14], [sx + 6, sy - 6], [sx + 6, sy + 6]]), '#9a9784', '#74725f');
  }
  // 풀·꽃
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W, y = 40 + rnd() * H, l = 5 + rnd() * 9;
    c.strokeStyle = rnd() < 0.5 ? 'rgba(60,76,36,.75)' : 'rgba(180,190,120,.7)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - l / 2, x + 4 + rnd() * 2, y - l); c.stroke();
  }
  for (let i = 0; i < 50; i++) {
    c.fillStyle = ['#f0d860', '#9aa8e8', '#f4efe0'][i % 3];
    c.beginPath(); c.arc(rnd() * W, rnd() * H, 2.1, 0, 7); c.fill();
  }
}

// 안개·색 보정·가장자리 어둡게 (고정 레이어)
export function drawAtmosphere(c) {
  seed = 99;
  const fg = c.createLinearGradient(0, 0, 0, 300);
  fg.addColorStop(0, 'rgba(150,160,150,.75)'); fg.addColorStop(0.6, 'rgba(150,160,150,.15)'); fg.addColorStop(1, 'rgba(150,160,150,0)');
  c.fillStyle = fg; c.fillRect(0, 0, W, 300);
  for (let i = 0; i < 8; i++) glow(c, rnd() * W, rnd() * H, 70 + rnd() * 60, 'rgba(170,180,165,.12)');
  c.fillStyle = 'rgba(60,80,70,.1)'; c.fillRect(0, 0, W, H);
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.65);
  vg.addColorStop(0, 'rgba(20,26,20,0)'); vg.addColorStop(1, 'rgba(20,26,20,.45)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

// 메뉴 배경 (안개 낀 유적 숲)
export function drawMenuBackdrop(c, { hero, bat, zombie }) {
  seed = 3;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#9aa59a'); g.addColorStop(0.42, '#8a968a'); g.addColorStop(0.5, '#7d8a5a'); g.addColorStop(1, '#5e6c3a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(110,120,110,.6)';
  [[30, 250, 26, 70], [70, 270, 14, 50], [250, 240, 30, 80], [300, 262, 16, 58], [150, 280, 60, 30]].forEach((r) => c.fillRect(...r));
  c.strokeStyle = 'rgba(110,120,110,.6)'; c.lineWidth = 10; c.beginPath(); c.arc(165, 282, 26, Math.PI, 0); c.stroke();
  for (let i = -1; i < 9; i++) {
    const x = i * 44 + 10, y = 316 + (i % 2) * 8, r = 26;
    cel2(c, E(x, y, r, r * 0.9), '#6a7a3e', '#46562a', 'rgba(220,230,170,.45)', 8, 9);
  }
  for (let i = 0; i < 300; i++) {
    const x = rnd() * W, y = 330 + rnd() * 410, l = 5 + rnd() * 9;
    c.strokeStyle = rnd() < 0.5 ? 'rgba(50,64,30,.75)' : 'rgba(180,190,120,.65)'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - l / 2, x + 4, y - l); c.stroke();
  }
  hero(c, 180, 640, 1.6);
  c.save(); c.translate(193, 620); c.rotate(-0.4); c.fillStyle = '#c8ccc4'; c.strokeStyle = '#3a3a34'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-2, 4); c.lineTo(-2, -30); c.lineTo(0, -34); c.lineTo(2, -30); c.lineTo(2, 4); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#5a4a2a'; c.fillRect(-6, 3, 12, 3); c.restore();
  bat(c, 70, 560, 0.45); zombie(c, 300, 680, 0.45);
  const fg = c.createLinearGradient(0, 200, 0, 420);
  fg.addColorStop(0, 'rgba(160,170,160,0)'); fg.addColorStop(0.5, 'rgba(160,170,160,.4)'); fg.addColorStop(1, 'rgba(160,170,160,0)');
  c.fillStyle = fg; c.fillRect(0, 200, W, 220);
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.65);
  vg.addColorStop(0, 'rgba(20,26,20,0)'); vg.addColorStop(1, 'rgba(20,26,20,.5)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

export { dk };
