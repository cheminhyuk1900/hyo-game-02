// 웨이브 온 — 화면, 입력, 전투 루프
import { PLAYER, MONSTERS, WEAPONS, MAPS, GRADE_COLORS, GRADE_NAMES, KILLS_PER_WAVE, weaponById, monsterById } from './data.js';
import { createRun, waveConfig, isBossWave, registerKill, rewardOptions, equipReward, hurtPlayer, rollDamage, hitMonster } from './game.js';
import * as art from './art.js';
import { drawWeapon, drawWeaponIcon } from './weapons-art.js';
import { W, H, BOUNDS, SPAWNS, PLAYER_START, PROPS, resolveCollisions, drawProp, drawGround, drawAtmosphere, drawMenuBackdrop } from './world.js';
import { sfx, playBgm, unlockAudio, setSound, pauseAudio } from './sound.js';
import { loadSave, writeSave, resetSave, levelOf, markSeen } from './storage.js';

const $ = (s) => document.querySelector(s);
const stage = $('#stage'), canvas = $('#game'), ctx = canvas.getContext('2d');
let save = loadSave();
setSound(save.sound);

// ---------- 화면 크기와 그림 캐시 ----------
let R = 1; // 캔버스 픽셀 배율
const cache = {};
const SPRITE_FN = { bat: art.bat, zombie: art.zombie, moblin: art.moblin, yeti: art.yeti, hydra: art.hydra, centaur: art.centaur, hero: art.hero };
const BOX = { // 단위 좌표에서 그림이 차지하는 범위
  bat: [-75, -45, 75, 72], zombie: [-55, -55, 55, 72], moblin: [-50, -62, 50, 70], yeti: [-66, -72, 66, 80],
  hydra: [-72, -78, 78, 82], centaur: [-96, -82, 92, 80], hero: [-26, -30, 26, 32],
};
const FOOT = { bat: 62, zombie: 62, moblin: 62, yeti: 66, hydra: 64, centaur: 64, hero: 24 };

function offscreen(w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * R); cv.height = Math.ceil(h * R);
  const c = cv.getContext('2d'); c.scale(R, R);
  return [cv, c];
}
function makeSprite(id, s) {
  const [x0, y0, x1, y1] = BOX[id], w = (x1 - x0) * s, h = (y1 - y0) * s;
  const [cv, c] = offscreen(w, h);
  SPRITE_FN[id](c, -x0 * s, -y0 * s, s);
  const [wcv, wc] = offscreen(w, h);
  wc.setTransform(1, 0, 0, 1, 0, 0); wc.drawImage(cv, 0, 0); wc.globalCompositeOperation = 'source-in';
  wc.fillStyle = '#fff'; wc.fillRect(0, 0, wcv.width, wcv.height);
  return { cv, wcv, ox: x0 * s, oy: y0 * s, w, h, foot: FOOT[id] * s, top: y0 * s };
}
function buildCaches() {
  for (const m of MONSTERS) cache[m.id] = makeSprite(m.id, m.scale);
  cache.hero = makeSprite('hero', 1);
  let c;
  [cache.ground, c] = offscreen(W, H); drawGround(c);
  [cache.atmo, c] = offscreen(W, H); drawAtmosphere(c);
  [cache.menu, c] = offscreen(W, H); drawMenuBackdrop(c, art);
  cache.props = PROPS.map((p) => {
    const pad = 40, [x0, y0] = p.kind === 'wall' ? [p.x - 10, p.y - 10] : [p.x - pad, p.y - pad - 30];
    const w = p.kind === 'wall' ? p.w + 40 : pad * 2 + 10, h = p.kind === 'wall' ? p.h + p.t + 30 : pad * 2 + 30;
    const [cv, pc] = offscreen(w, h); pc.translate(-x0, -y0); drawProp(pc, p);
    return { p, cv, x0, y0, w, h };
  });
}

function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `scale(${k})`;
  stage.style.left = `${(innerWidth - W * k) / 2}px`;
  stage.style.top = `${(innerHeight - H * k) / 2}px`;
  const nr = Math.min(3, Math.max(1, k * (window.devicePixelRatio || 1)));
  if (Math.abs(nr - R) > 0.01 || !cache.ground) {
    R = nr;
    canvas.width = Math.round(W * R); canvas.height = Math.round(H * R);
    buildCaches();
    refreshIcons();
  }
}

// ---------- 상태 ----------
let screen = 'menu'; // menu | play | popup | pause | result
let run = null, player = null, monsters = [], shots = [], enemyShots = [], fx = [], texts = [];
let time = 0, spawnTimer = 0, waveIntro = 0, bossSpawned = false, endTimer = 0, shake = 0, hurtFlash = 0;
let selectedMap = 'forest';
const input = { keys: new Set(), pad: { x: 0, y: 0 }, attack: false, attackPressed: false, defend: false };

function newPlayer() {
  return {
    x: PLAYER_START.x, y: PLAYER_START.y, r: PLAYER.radius, face: { x: 0, y: -1 },
    atkCd: 0, swing: null, invuln: 0, defending: false, defendT: 0, defendCd: 0, moving: false, walkT: 0,
  };
}

function startRun() {
  run = createRun();
  player = newPlayer();
  monsters = []; shots = []; enemyShots = []; fx = []; texts = [];
  time = 0; shake = 0; hurtFlash = 0; endTimer = 0;
  showScreen('play');
  beginWave();
}

function beginWave() {
  const cfg = waveConfig(run.wave);
  bossSpawned = false;
  spawnTimer = 1.6; waveIntro = 1.6;
  if (cfg.boss) {
    const b = monsterById(cfg.boss);
    banner(b.name, b.title);
    sfx('boss'); playBgm('boss');
  } else {
    banner(`제 ${run.wave} 웨이브`, cfg.monsters.map((id) => monsterById(id).name).join(' · '));
    sfx('wave'); playBgm('battle');
  }
  updateHud(true);
}

let bannerTimer = null;
function banner(title, sub) {
  const el = $('#banner');
  el.innerHTML = `${title}<small>${sub}</small>`;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

// ---------- 몬스터 ----------
function spawnMonster(id, at) {
  const def = monsterById(id);
  const sp = at || [...SPAWNS].sort((a, b) => dist(b, player) - dist(a, player))[0];
  const m = {
    id, def, x: sp.x + (Math.random() - 0.5) * 20, y: sp.y + (Math.random() - 0.5) * 10, r: def.radius,
    hp: def.hp, maxHp: def.hp, vx: 0, vy: 0, flash: 0, slow: 0, t: Math.random() * 10, state: 'walk', st: 0,
    cd: 1 + Math.random(), contactCd: 0, face: 1, dash: null, born: 0, dying: null,
  };
  monsters.push(m);
  markSeen(save, 'monster', id);
  puff(m.x, m.y, '#cfc4b0', 10);
  sfx('spawn');
  return m;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
const clampMonster = (m) => { m.x = Math.max(14, Math.min(346, m.x)); m.y = Math.max(176, Math.min(604, m.y)); };

function updateMonster(m, dt) {
  m.t += dt; m.born += dt; m.flash = Math.max(0, m.flash - dt); m.slow = Math.max(0, m.slow - dt);
  m.cd -= dt; m.contactCd -= dt;
  const def = m.def, spd = def.speed * (m.slow > 0 ? 0.5 : 1);
  const to = norm(player.x - m.x, player.y - m.y), d = dist(m, player);
  let mx = 0, my = 0;
  switch (def.behavior) {
    case 'zigzag': {
      const side = Math.sin(m.t * 4.5) * 0.9;
      mx = to.x - to.y * side; my = to.y + to.x * side;
      ({ x: mx, y: my } = norm(mx, my)); mx *= spd; my *= spd;
      break;
    }
    case 'chase': mx = to.x * spd; my = to.y * spd; break;
    case 'charge': {
      if (m.state === 'walk') {
        mx = to.x * spd; my = to.y * spd;
        const aligned = Math.abs(player.x - m.x) < 18 || Math.abs(player.y - m.y) < 18;
        if (aligned && d < 230 && d > 40 && m.cd <= 0) {
          m.state = 'wind'; m.st = 0.45;
          m.dash = Math.abs(player.x - m.x) < 18 ? { x: 0, y: Math.sign(player.y - m.y) } : { x: Math.sign(player.x - m.x), y: 0 };
          sfx('charge');
        }
      } else if (m.state === 'wind') { m.st -= dt; if (m.st <= 0) { m.state = 'dash'; m.st = 0.7; } }
      else if (m.state === 'dash') { mx = m.dash.x * 210; my = m.dash.y * 210; m.st -= dt; if (m.st <= 0) { m.state = 'rest'; m.st = 0.6; m.cd = 2; } }
      else { m.st -= dt; if (m.st <= 0) m.state = 'walk'; }
      break;
    }
    case 'slam': {
      if (m.state === 'walk') {
        mx = to.x * spd; my = to.y * spd;
        if (d < 58 && m.cd <= 0) { m.state = 'wind'; m.st = 0.7; }
      } else if (m.state === 'wind') {
        m.st -= dt;
        if (m.st <= 0) {
          m.state = 'rest'; m.st = 0.5; m.cd = 2.4;
          fx.push({ kind: 'ring', x: m.x, y: m.y + 18, r: 10, max: 66, life: 0.35, t: 0, col: '232,223,186' });
          sfx('slam'); shake = Math.max(shake, 0.25);
          if (dist(m, player) < 66 + player.r) damagePlayer(def.atk, m);
        }
      } else { m.st -= dt; if (m.st <= 0) m.state = 'walk'; }
      break;
    }
    case 'spit':
    case 'boss': {
      const want = def.behavior === 'boss' ? 170 : 150;
      if (m.state === 'dash') {
        mx = m.dash.x * 260; my = m.dash.y * 260; m.st -= dt;
        if (m.st <= 0) { m.state = 'walk'; m.cd = 1.2; }
        break;
      }
      if (m.state === 'wind') { m.st -= dt; if (m.st <= 0) { m.state = 'dash'; m.st = 0.8; m.dash = norm(player.x - m.x, player.y - m.y); } break; }
      if (d > want + 20) { mx = to.x * spd; my = to.y * spd; }
      else if (d < want - 30) { mx = -to.x * spd; my = -to.y * spd; }
      else { mx = -to.y * spd * 0.6 * Math.sign(Math.sin(m.t * 0.7)); my = to.x * spd * 0.6 * Math.sign(Math.sin(m.t * 0.7)); }
      if (m.cd <= 0) {
        if (def.behavior === 'spit') {
          enemyShots.push({ kind: 'poison', x: m.x, y: m.y - 18, vx: to.x * 150, vy: to.y * 150, r: 6, dmg: def.atk, life: 3 });
          sfx('spit'); m.cd = 2;
        } else if (m.hp <= m.maxHp / 2 && (m.charges = (m.charges || 0) + 1) % 2 === 0) {
          m.state = 'wind'; m.st = 0.6; m.cd = 2.6; sfx('charge');
        } else {
          const base = Math.atan2(player.y - (m.y - 20), player.x - m.x);
          for (const off of [-0.22, 0, 0.22]) {
            const a = base + off;
            enemyShots.push({ kind: 'arrow', x: m.x - 20 * m.face, y: m.y - 22, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 4, dmg: Math.ceil(def.atk / 2), life: 2.5 });
          }
          sfx('arrow'); m.cd = 2.4;
        }
      }
      break;
    }
  }
  if (m.state === 'wind') { mx = 0; my = 0; }
  m.x += (mx + m.vx) * dt; m.y += (my + m.vy) * dt;
  m.vx *= Math.pow(0.002, dt); m.vy *= Math.pow(0.002, dt);
  if (Math.abs(player.x - m.x) > 4) m.face = player.x < m.x ? 1 : -1;
  if (!def.flying) resolveCollisions(m);
  clampMonster(m);
  // 접촉 피해
  if (d < m.r + player.r + 2 && m.contactCd <= 0) {
    m.contactCd = 1;
    damagePlayer(def.atk, m);
  }
}

function separate() {
  for (let i = 0; i < monsters.length; i++) for (let j = i + 1; j < monsters.length; j++) {
    const a = monsters[i], b = monsters[j], d = dist(a, b), min = (a.r + b.r) * 0.8;
    if (d < min && d > 0) { const nx = (b.x - a.x) / d, ny = (b.y - a.y) / d, p = (min - d) / 2; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p; }
  }
}

// ---------- 플레이어 ----------
function damagePlayer(amount, src) {
  if (run.state !== 'playing' || player.invuln > 0) return;
  if (player.defending) {
    sfx('block');
    fx.push({ kind: 'spark', x: player.x + player.face.x * 14, y: player.y + player.face.y * 14 - 6, life: 0.25, t: 0 });
    if (src && src.vx !== undefined && src.def) { const k = norm(src.x - player.x, src.y - player.y); src.vx += k.x * 160; src.vy += k.y * 160; }
    texts.push({ x: player.x, y: player.y - 30, text: '막음', col: '#cfe0f0', life: 0.7, t: 0 });
    return;
  }
  const dealt = hurtPlayer(run, amount);
  if (!dealt) return;
  player.invuln = PLAYER.invulnTime; hurtFlash = 0.3; shake = Math.max(shake, 0.2);
  sfx('hurt');
  texts.push({ x: player.x, y: player.y - 30, text: `-${dealt}`, col: '#ff8a6a', life: 0.8, t: 0, big: true });
  updateHud();
  if (run.state === 'dead') { endTimer = 1.2; player.dead = true; }
}

function aimDir() {
  // 바라보는 방향 ±80° 안, 120px 안의 가장 가까운 몬스터를 살짝 조준
  let best = null, bd = 130;
  for (const m of monsters) {
    if (m.dying != null) continue;
    const d = dist(m, player); if (d > bd) continue;
    const v = norm(m.x - player.x, m.y - 6 - player.y);
    if (v.x * player.face.x + v.y * player.face.y > 0.17) { best = v; bd = d; }
  }
  return best || player.face;
}

function attack() {
  const w = weaponById(run.weaponId);
  player.atkCd = w.cooldown;
  const dir = aimDir(); player.face = { ...dir };
  const ang = Math.atan2(dir.y, dir.x);
  player.swing = { t: 0, dur: w.type === 'thrust' ? 0.16 : 0.2, type: w.type, ang, arc: (w.arc || 0) * Math.PI / 180 };
  const ox = player.x, oy = player.y - 6;
  if (w.type === 'swing') {
    fx.push({ kind: 'arc', x: ox, y: oy, ang, arc: w.arc * Math.PI / 180, r: w.range + 6, life: 0.2, t: 0, col: w.grade >= 7 ? GRADE_COLORS[w.grade] : '#fffae6', wide: w.grade >= 6 });
    sfx(w.arc >= 140 ? 'heavy' : 'swing');
    for (const m of monsters) {
      if (m.dying != null) continue;
      const dx = m.x - ox, dy = m.y - oy, d = Math.hypot(dx, dy);
      if (d > w.range + m.r) continue;
      let da = Math.abs(Math.atan2(dy, dx) - ang); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da <= (w.arc * Math.PI / 180) / 2 + 0.2 || d < m.r + 8) strike(m, w, dir);
    }
    if (w.wave) {
      shots.push({ kind: 'moon', x: ox + dir.x * 16, y: oy + dir.y * 16, vx: dir.x * 300, vy: dir.y * 300, ang, traveled: 0, range: 210, pierce: 99, hit: new Set(), r: 16 });
    }
  } else if (w.type === 'thrust') {
    fx.push({ kind: 'thrust', x: ox, y: oy, ang, len: w.range + 10, life: 0.16, t: 0, col: GRADE_COLORS[w.grade] });
    sfx('thrust');
    const hits = [];
    for (const m of monsters) {
      if (m.dying != null) continue;
      const dx = m.x - ox, dy = m.y - oy, along = dx * dir.x + dy * dir.y, perp = Math.abs(-dx * dir.y + dy * dir.x);
      if (along > -m.r && along < w.range + m.r && perp < w.width / 2 + m.r) hits.push([along, m]);
    }
    hits.sort((a, b) => a[0] - b[0]).slice(0, w.pierce).forEach(([, m]) => strike(m, w, dir));
  } else if (w.type === 'throw') {
    shots.push({ kind: 'javelin', x: ox, y: oy, vx: dir.x * w.speed, vy: dir.y * w.speed, ang, traveled: 0, range: w.range, pierce: w.pierce, hit: new Set(), r: 6 });
    sfx('throw');
  }
}

function strike(m, w, dir) {
  const { amount, crit } = rollDamage(w.id);
  const dead = hitMonster(m, amount);
  m.flash = 0.12;
  const knock = (w.knock || 8) * (m.def.boss ? 0.3 : m.def.radius > 15 ? 0.5 : 1);
  m.vx += dir.x * knock * 9; m.vy += dir.y * knock * 9;
  if (w.slow) m.slow = w.slow;
  if (m.state === 'dash' && m.def.behavior === 'charge') { m.state = 'rest'; m.st = 0.5; m.cd = 2; }
  sfx(crit ? 'crit' : 'hit');
  hitstop = crit ? 0.06 : 0.035;
  texts.push({ x: m.x + (Math.random() - 0.5) * 10, y: m.y + m.def.scale * -50, text: String(amount), col: crit ? '#ffb040' : '#fffae6', life: 0.7, t: 0, big: crit, crit });
  burst(m.x, m.y - 6, crit ? '#ffcf80' : '#f4efe0', crit ? 10 : 6);
  if (crit) shake = Math.max(shake, 0.12);
  if (dead) killMonster(m);
}

function killMonster(m) {
  m.dying = 0.35;
  burst(m.x, m.y, '#e8dfba', 14); puff(m.x, m.y + 8, '#bfb6a0', 8);
  sfx('kill');
  registerKill(run, { isBoss: Boolean(m.def.boss) });
  if (run.state === 'reward') endTimer = 0.8;
  if (run.state === 'cleared') { endTimer = 1.6; monsters.forEach((o) => { if (o.dying == null) { o.dying = 0.5; puff(o.x, o.y, '#cfc4b0', 6); } }); }
  updateHud();
}

// ---------- 효과 ----------
function burst(x, y, col, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 40 + Math.random() * 90; fx.push({ kind: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.35 + Math.random() * 0.25, t: 0, col, size: 1.5 + Math.random() * 1.8 }); }
}
function puff(x, y, col, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 10 + Math.random() * 25; fx.push({ kind: 'puff', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 8, life: 0.6 + Math.random() * 0.4, t: 0, col, size: 5 + Math.random() * 6 }); }
}

// ---------- 메인 업데이트 ----------
let hitstop = 0;
function update(dt) {
  time += dt;
  if (hitstop > 0) { hitstop -= dt; return; }
  shake = Math.max(0, shake - dt); hurtFlash = Math.max(0, hurtFlash - dt);
  const cfg = waveConfig(run.wave);

  // 이동 입력
  let ix = input.pad.x, iy = input.pad.y;
  const k = input.keys;
  if (k.has('ArrowLeft') || k.has('KeyA')) ix -= 1;
  if (k.has('ArrowRight') || k.has('KeyD')) ix += 1;
  if (k.has('ArrowUp') || k.has('KeyW')) iy -= 1;
  if (k.has('ArrowDown') || k.has('KeyS')) iy += 1;
  const il = Math.hypot(ix, iy);
  if (il > 1) { ix /= il; iy /= il; }

  if (!player.dead && run.state !== 'cleared') {
    // 방어
    player.defendCd = Math.max(0, player.defendCd - dt);
    const wantDefend = input.defend || k.has('KeyK') || k.has('ShiftLeft') || k.has('ShiftRight');
    if (player.defending) {
      player.defendT += dt;
      if (!wantDefend || player.defendT >= PLAYER.defendMax) { player.defending = false; player.defendCd = PLAYER.defendCooldown; }
    } else if (wantDefend && player.defendCd <= 0 && !player.swing) { player.defending = true; player.defendT = 0; }
    // 이동
    const spd = PLAYER.speed * (player.defending ? PLAYER.defendSpeed : 1);
    player.moving = il > 0.15;
    if (player.moving) {
      player.x += ix * spd * dt; player.y += iy * spd * dt; player.walkT += dt;
      if (!player.swing) player.face = norm(ix, iy);
    }
    resolveCollisions(player);
    player.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, player.x));
    player.y = Math.max(BOUNDS.y0, Math.min(BOUNDS.y1, player.y));
    // 공격
    player.atkCd -= dt;
    const wantAttack = input.attack || input.attackPressed || k.has('KeyJ') || k.has('Space');
    if (wantAttack && player.atkCd <= 0 && !player.defending && run.state === 'playing') attack();
    input.attackPressed = false;
  }
  player.invuln = Math.max(0, player.invuln - dt);
  if (player.swing) { player.swing.t += dt; if (player.swing.t >= player.swing.dur) player.swing = null; }

  // 몬스터 생성
  waveIntro = Math.max(0, waveIntro - dt);
  if (run.state === 'playing' && waveIntro <= 0) {
    spawnTimer -= dt;
    if (cfg.boss && !bossSpawned) { spawnMonster(cfg.boss, SPAWNS[0]); bossSpawned = true; spawnTimer = 3; }
    const alive = monsters.filter((m) => m.dying == null && !m.def.boss).length;
    if (spawnTimer <= 0 && alive < cfg.max) {
      spawnMonster(cfg.monsters[Math.floor(Math.random() * cfg.monsters.length)]);
      spawnTimer = cfg.boss ? 4 : 1.3 + Math.random() * 0.6;
    }
  }

  for (const m of monsters) {
    if (m.dying != null) { m.dying -= dt; continue; }
    if (run.state === 'playing' && !player.dead) updateMonster(m, dt);
  }
  monsters = monsters.filter((m) => m.dying == null || m.dying > 0);
  separate();

  // 플레이어 투사체
  for (const s of shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.traveled += Math.hypot(s.vx, s.vy) * dt;
    for (const m of monsters) {
      if (m.dying != null || s.hit.has(m) || s.pierce <= 0) continue;
      if (Math.hypot(m.x - s.x, m.y - s.y) < m.r + s.r) {
        s.hit.add(m); s.pierce -= 1;
        strike(m, weaponById(run.weaponId), norm(s.vx, s.vy));
      }
    }
  }
  shots = shots.filter((s) => s.traveled < s.range && s.pierce > 0 && s.x > -20 && s.x < W + 20 && s.y > 120 && s.y < 640);

  // 몬스터 투사체
  for (const s of enemyShots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (!player.dead && Math.hypot(player.x - s.x, player.y - 6 - s.y) < player.r + s.r) { damagePlayer(s.dmg, null); s.life = 0; }
    for (const p of PROPS) if (p.kind === 'wall' && s.x > p.cx && s.x < p.cx + p.cw && s.y > p.cy && s.y < p.cy + p.ch) s.life = 0;
  }
  enemyShots = enemyShots.filter((s) => s.life > 0 && s.y > 150 && s.y < 640);

  for (const f of fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.kind === 'p') f.vy += 200 * dt; } }
  fx = fx.filter((f) => f.t < f.life);
  for (const t of texts) { t.t += dt; t.y -= 34 * dt; }
  texts = texts.filter((t) => t.t < t.life);

  // 끝 처리 (보상 팝업 / 클리어 / 게임 오버)
  if (endTimer > 0) {
    endTimer -= dt;
    if (endTimer <= 0) {
      if (run.state === 'reward') openReward();
      else if (run.state === 'cleared') finishRun(true);
      else if (run.state === 'dead') finishRun(false);
    }
  }
}

// ---------- 그리기 ----------
function render() {
  ctx.setTransform(R, 0, 0, R, 0, 0);
  if (screen === 'menu' || !run) { ctx.drawImage(cache.menu, 0, 0, W, H); drawRain(0.8); return; }
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * 8 * shake / 0.25, (Math.random() - 0.5) * 8 * shake / 0.25);
  ctx.drawImage(cache.ground, 0, 0, W, H);

  // 바닥 예고 표시 (내려치기·돌진)
  for (const m of monsters) {
    if (m.state !== 'wind' || m.dying != null) continue;
    const a = 0.25 + 0.25 * Math.sin(time * 30);
    ctx.save();
    if (m.def.behavior === 'slam') {
      ctx.fillStyle = `rgba(232,106,74,${a})`; ctx.beginPath(); ctx.ellipse(m.x, m.y + 18, 66, 30, 0, 0, 7); ctx.fill();
    } else if (m.dash || m.def.behavior === 'boss') {
      const d = m.def.behavior === 'boss' ? norm(player.x - m.x, player.y - m.y) : m.dash;
      ctx.strokeStyle = `rgba(232,106,74,${a + 0.2})`; ctx.lineWidth = m.r * 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y + 10); ctx.lineTo(m.x + d.x * 140, m.y + 10 + d.y * 140); ctx.stroke();
    }
    ctx.restore();
  }

  // 깊이 순서대로: 소품 + 몬스터 + 플레이어
  const items = cache.props.map((pp) => ({ y: pp.p.sortY, draw: () => ctx.drawImage(pp.cv, pp.x0, pp.y0, pp.w, pp.h) }));
  for (const m of monsters) items.push({ y: m.y + cache[m.id].foot, draw: () => drawMonster(m) });
  items.push({ y: player.y + 24, draw: drawPlayer });
  items.sort((a, b) => a.y - b.y).forEach((it) => it.draw());

  // 투사체
  for (const s of shots) drawShot(s);
  for (const s of enemyShots) drawEnemyShot(s);
  // 효과
  for (const f of fx) drawFx(f);
  // 몬스터 정보
  for (const m of monsters) if (m.dying == null && !m.def.boss) drawMonsterInfo(m);
  for (const t of texts) drawText(t);
  ctx.restore();

  ctx.drawImage(cache.atmo, 0, 0, W, H);
  drawRain(1);
  if (hurtFlash > 0) { ctx.fillStyle = `rgba(180,40,20,${hurtFlash})`; ctx.fillRect(0, 0, W, H); }
}

const rain = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: Math.random() * H, l: 8 + Math.random() * 10, s: 420 + Math.random() * 200 }));
let lastRain = 0;
function drawRain(alpha) {
  const now = performance.now() / 1000, dt = Math.min(0.05, now - lastRain); lastRain = now;
  ctx.strokeStyle = `rgba(230,236,230,${0.3 * alpha})`; ctx.lineWidth = 1; ctx.beginPath();
  for (const d of rain) {
    d.y += d.s * dt; d.x -= d.s * 0.25 * dt;
    if (d.y > H) { d.y = -10; d.x = Math.random() * (W + 60); }
    ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.25, d.y + d.l);
  }
  ctx.stroke();
}

function drawMonster(m) {
  const sp = cache[m.id];
  ctx.save();
  let a = 1, sy = 1, sx = 1, oy = 0;
  if (m.born < 0.4) a = m.born / 0.4;
  if (m.dying != null) { a = Math.max(0, m.dying / 0.35); sy = 1 - (1 - a) * 0.3; }
  if (m.def.flying) { oy = Math.sin(m.t * 6) * 3; sy *= 0.94 + 0.06 * Math.sin(m.t * 18); }
  else oy = -Math.abs(Math.sin(m.t * (m.state === 'dash' ? 18 : 7))) * 2;
  if (m.state === 'wind') { sx = 1 + Math.sin(time * 40) * 0.04; }
  ctx.globalAlpha = a;
  ctx.translate(m.x, m.y + oy);
  ctx.scale((m.def.boss ? -m.face : m.face) * sx * (m.face === 0 ? 1 : 1), sy);
  if (m.slow > 0) ctx.filter = 'hue-rotate(60deg) saturate(1.4)';
  ctx.drawImage(sp.cv, sp.ox, sp.oy, sp.w, sp.h);
  ctx.filter = 'none';
  if (m.flash > 0) { ctx.globalAlpha = a * (m.flash / 0.12) * 0.85; ctx.drawImage(sp.wcv, sp.ox, sp.oy, sp.w, sp.h); }
  ctx.restore();
}

function drawMonsterInfo(m) {
  const sp = cache[m.id], y = m.y + sp.top + 4, x = m.x;
  ctx.fillStyle = 'rgba(20,24,18,.55)'; ctx.beginPath(); ctx.roundRect(x - 20, y - 3, 40, 5, 2.5); ctx.fill();
  ctx.fillStyle = '#e86a4a'; ctx.beginPath(); ctx.roundRect(x - 19, y - 2, 38 * (m.hp / m.maxHp), 3, 1.5); ctx.fill();
  ctx.font = "500 8.5px 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center';
  const t = `${m.def.name} HP ${m.hp}/${m.maxHp} · 공격 ${m.def.atk}`;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,24,18,.65)'; ctx.strokeText(t, x, y - 6); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y - 6);
}

function drawPlayer() {
  const p = player, sp = cache.hero;
  ctx.save();
  if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  if (p.dead) { ctx.globalAlpha = 0.6; }
  const bob = p.moving ? -Math.abs(Math.sin(p.walkT * 10)) * 2 : 0;
  // 무기가 위쪽이면 몸 뒤에, 아래쪽이면 몸 앞에
  const behind = p.face.y < -0.3;
  if (behind) drawHeldWeapon(bob);
  ctx.drawImage(sp.cv, p.x + sp.ox, p.y + bob + sp.oy, sp.w, sp.h);
  if (!behind) drawHeldWeapon(bob);
  if (p.defending) {
    const fx0 = p.x + p.face.x * 13, fy0 = p.y - 4 + p.face.y * 10;
    ctx.save(); ctx.translate(fx0, fy0);
    ctx.fillStyle = 'rgba(200,220,240,.18)'; ctx.strokeStyle = 'rgba(220,235,250,.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(p.x - fx0, p.y - 4 - fy0, 22, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a6a7a'; ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(8, -6); ctx.lineTo(8, 1); ctx.quadraticCurveTo(7, 7, 0, 10); ctx.quadraticCurveTo(-7, 7, -8, 1); ctx.lineTo(-8, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHeldWeapon(bob) {
  const p = player, w = weaponById(run.weaponId);
  let ang = Math.atan2(p.face.y, p.face.x), reach = 6;
  if (p.swing) {
    const k = p.swing.t / p.swing.dur;
    if (p.swing.type === 'swing') ang = p.swing.ang - p.swing.arc / 2 + p.swing.arc * k;
    else if (p.swing.type === 'thrust') { ang = p.swing.ang; reach = 6 + Math.sin(k * Math.PI) * 16; }
    else if (p.swing.type === 'throw') { ang = p.swing.ang; if (k < 0.6) return; }
  } else if (p.defending) ang += 0.9;
  const hx = p.x + Math.cos(ang) * reach, hy = p.y - 4 + bob + Math.sin(ang) * reach * 0.8;
  drawWeapon(ctx, w.id, hx, hy, ang + Math.PI / 2, 0.62);
}

function drawShot(s) {
  ctx.save(); ctx.translate(s.x, s.y);
  if (s.kind === 'javelin') drawWeapon(ctx, 'javelin', 0, 0, s.ang + Math.PI / 2, 0.7);
  else {
    ctx.rotate(s.ang); ctx.globalCompositeOperation = 'lighter';
    art.glow(ctx, 0, 0, 22, 'rgba(200,190,255,.6)');
    ctx.strokeStyle = 'rgba(230,224,255,.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, 0, 16, -1.1, 1.1); ctx.stroke();
  }
  ctx.restore();
}

function drawEnemyShot(s) {
  ctx.save(); ctx.translate(s.x, s.y);
  if (s.kind === 'arrow') {
    ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.strokeStyle = 'rgba(255,250,230,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-10, 0); ctx.stroke();
    ctx.strokeStyle = '#4a3a28'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(6, 0); ctx.stroke();
    ctx.fillStyle = '#d8d8d0'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(4, -3); ctx.lineTo(4, 3); ctx.fill();
  } else {
    art.glow(ctx, 0, 0, 14, 'rgba(190,140,255,.6)');
    ctx.fillStyle = '#c8a0ff'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0e4ff'; ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.8, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawFx(f) {
  const k = f.t / f.life;
  ctx.save();
  if (f.kind === 'arc') {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineCap = 'round';
    ctx.lineWidth = f.wide ? 7 : 4; ctx.shadowColor = f.col; ctx.shadowBlur = 12;
    const a0 = f.ang - f.arc / 2, a1 = a0 + f.arc * Math.min(1, k * 2.2);
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, a0, a1); ctx.stroke();
  } else if (f.kind === 'thrust') {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = f.col; ctx.lineWidth = 3; ctx.shadowColor = f.col; ctx.shadowBlur = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(f.x + Math.cos(f.ang) * 10, f.y + Math.sin(f.ang) * 10); ctx.lineTo(f.x + Math.cos(f.ang) * f.len, f.y + Math.sin(f.ang) * f.len); ctx.stroke();
  } else if (f.kind === 'p') {
    ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, 7); ctx.fill();
  } else if (f.kind === 'puff') {
    ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = f.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.size * (1 + k), 0, 7); ctx.fill();
  } else if (f.kind === 'ring') {
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = `rgb(${f.col})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r + (f.max - f.r) * k, (f.r + (f.max - f.r) * k) * 0.45, 0, 0, 7); ctx.stroke();
  } else if (f.kind === 'spark') {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - k;
    art.glow(ctx, f.x, f.y, 18, 'rgba(200,225,255,.9)');
  }
  ctx.restore();
}

function drawText(t) {
  const k = t.t / t.life;
  ctx.save(); ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
  ctx.font = `${t.big ? 800 : 700} ${t.big ? 18 : 13}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center';
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(30,26,20,.85)'; ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.col; ctx.fillText(t.text, t.x, t.y);
  if (t.crit) { ctx.font = "700 9px 'Noto Sans KR', sans-serif"; ctx.strokeText('치명타', t.x, t.y - 16); ctx.fillStyle = '#ffd080'; ctx.fillText('치명타', t.x, t.y - 16); }
  ctx.restore();
}

// ---------- HUD ----------
let hudCache = {};
function updateHud(force) {
  if (!run) return;
  const w = weaponById(run.weaponId), boss = isBossWave(run.wave);
  const key = [run.hp, run.wave, run.kills, run.weaponId].join('|');
  if (key === hudCache.key && !force) { updateBossBar(); return; }
  hudCache.key = key;
  $('#hp-fill').style.width = `${(run.hp / run.maxHp) * 100}%`;
  $('#hp-fill').classList.toggle('low', run.hp <= run.maxHp * 0.25);
  $('#hp-text').innerHTML = `${run.hp}<span> / ${run.maxHp}</span>`;
  $('#wave-text').textContent = `제 ${run.wave} 웨이브`;
  $('#map-text').textContent = boss ? '숲 · 보스' : '숲';
  $('#weapon-name').textContent = w.name;
  $('#weapon-name').style.color = GRADE_COLORS[w.grade];
  $('#weapon-info').textContent = boss ? `${w.grade}등급 · 공격력 ${w.atk}` : `공격력 ${w.atk} · 처치 ${run.kills}/${KILLS_PER_WAVE}`;
  drawRing(boss ? -1 : run.kills);
  paintIcon($('#weapon-icon'), w.id, 44);
  $('#boss').classList.toggle('hidden', !boss);
  updateBossBar();
}
function updateBossBar() {
  if (!run || !isBossWave(run.wave)) return;
  const b = monsters.find((m) => m.def.boss), def = monsterById(waveConfig(run.wave).boss);
  $('#boss-name').textContent = def.name; $('#boss-title').textContent = def.title;
  $('#boss-fill').style.width = `${b ? (b.hp / b.maxHp) * 100 : bossSpawned ? 0 : 100}%`;
}
function drawRing(kills) {
  const g = $('#ring-segs'); g.innerHTML = '';
  const r = 37, c = 43, rad = (d) => (d * Math.PI) / 180;
  if (kills < 0) { g.innerHTML = `<circle cx="43" cy="43" r="37" fill="none" stroke="#d9b45a" stroke-width="2.5"/>`; return; }
  for (let i = 0; i < KILLS_PER_WAVE; i++) {
    const a0 = -90 + i * 72 + 6, a1 = a0 + 60;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', `M${c + r * Math.cos(rad(a0))} ${c + r * Math.sin(rad(a0))} A${r} ${r} 0 0 1 ${c + r * Math.cos(rad(a1))} ${c + r * Math.sin(rad(a1))}`);
    p.setAttribute('fill', 'none'); p.setAttribute('stroke-width', '5'); p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke', i < kills ? '#f2c46d' : 'rgba(255,255,255,.3)');
    g.appendChild(p);
  }
}
function silhouette(c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgba(24,28,20,.88)'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); }
function paintIcon(cv, id, size, hidden = false) {
  cv.width = Math.round(size * R); cv.height = Math.round(size * R);
  const c = cv.getContext('2d'); c.scale(R, R); drawWeaponIcon(c, id, size);
  if (hidden) silhouette(c);
}
function paintMonster(cv, id, size, hidden = false) {
  cv.width = Math.round(size * R); cv.height = Math.round(size * R);
  const c = cv.getContext('2d'); c.scale(R, R);
  const [x0, y0, x1, y1] = BOX[id], s = (size * 0.9) / Math.max(x1 - x0, y1 - y0);
  SPRITE_FN[id](c, size / 2 - ((x0 + x1) / 2) * s, size / 2 - ((y0 + y1) / 2) * s, s);
  if (hidden) silhouette(c);
}
function refreshIcons() { if (run) updateHud(true); if (screen === 'menu') renderMenu(); }

// ---------- 보상 팝업 ----------
function openReward() {
  showScreen('popup');
  sfx('reward');
  const cur = weaponById(run.weaponId);
  const list = $('#reward-list'); list.innerHTML = '';
  const opts = rewardOptions(run);
  list.classList.toggle('two', opts.length > 1);
  $('#popup .kicker').textContent = `처치 ${KILLS_PER_WAVE} / ${KILLS_PER_WAVE}`;
  $('#popup h2').textContent = opts.length > 1 ? '새 무기 선택' : '새 무기 획득';
  for (const id of opts) {
    const w = weaponById(id), col = GRADE_COLORS[w.grade];
    const el = document.createElement('div'); el.className = 'reward';
    el.innerHTML = `<div class="icon-wrap" style="background:radial-gradient(circle, ${col}55, transparent 70%);"><div style="position:absolute;inset:10px;border-radius:50%;border:2px solid ${col};background:rgba(20,24,18,.7)"></div><canvas></canvas></div>
      <b>${w.name}</b><span class="grade" style="color:${col};border-color:${col};background:${col}22">${w.grade}등급 · ${GRADE_NAMES[w.grade]}</span>
      <p>공격력 ${cur.atk} → <em>${w.atk}</em> · HP ${PLAYER.healOnWeapon} 회복<br>${w.desc}</p>
      <button class="gold-btn">${opts.length > 1 ? '이걸로 선택' : '장착하기'}</button>`;
    const cv = el.querySelector('canvas'); cv.style.position = 'relative'; paintIcon(cv, id, 64);
    el.querySelector('button').onclick = () => {
      equipReward(run, id); markSeen(save, 'weapon', id); sfx('equip');
      monsters.forEach((m) => { if (m.dying == null) { m.dying = 0.5; puff(m.x, m.y, '#cfc4b0', 6); } });
      enemyShots = []; shots = [];
      showScreen('play'); beginWave();
    };
    list.appendChild(el);
  }
}

// ---------- 결과 ----------
function finishRun(cleared) {
  const best = save.best[selectedMap] || 0;
  save.best[selectedMap] = Math.max(best, cleared ? 9 : run.wave);
  const prevLevel = levelOf(save);
  if (cleared) save.cleared[selectedMap] = true;
  writeSave(save);
  const lv = levelOf(save);
  $('#result-kicker').textContent = cleared ? '지도 클리어' : '게임 오버';
  $('#result-title').textContent = cleared ? '숲을 지켜냈다' : '쓰러졌다';
  $('#result-body').innerHTML = cleared
    ? `켄타우로스를 쓰러뜨렸다!<br>처치 ${run.totalKills}마리 · 무기 ${weaponById(run.weaponId).name}${lv > prevLevel ? `<br><b style="color:#f0dca0">레벨 ${lv} 달성 — 강 지도가 열렸다 (준비 중)</b>` : ''}`
    : `제 ${run.wave} 웨이브에서 쓰러졌다.<br>처치 ${run.totalKills}마리 · 최고 기록 ${save.best[selectedMap]}단계`;
  sfx(cleared ? 'clear' : 'over');
  playBgm('menu');
  showScreen('result');
}

// ---------- 메뉴 ----------
function renderMenu() {
  const lv = levelOf(save), best = save.best[selectedMap] || 0;
  $('#lv-text').textContent = `Lv ${lv}`;
  $('#lv-fill').style.width = `${save.cleared.forest ? 100 : (best / 9) * 100}%`;
  $('#lv-hint').textContent = save.cleared.forest ? '강·사막 지도는 준비 중' : '숲을 클리어하면 레벨업';
  $('#stage-label').textContent = `${MAPS.find((m) => m.id === selectedMap).name} · 최고 기록`;
  $('#stage-text').textContent = `${best}단계`;
  $('#dex-summary').innerHTML = `<b>무기</b>${save.seenWeapons.length} / ${WEAPONS.length} 발견<b style="margin-top:4px">몬스터</b>${save.seenMonsters.length} / ${MONSTERS.length} 발견`;
  const list = $('#map-list'); list.innerHTML = '';
  for (const mp of MAPS) {
    const locked = lv < mp.unlockLevel || !mp.ready;
    const el = document.createElement('button');
    el.className = `map-item${mp.id === selectedMap ? ' sel' : ''}${locked ? ' locked' : ''}`;
    el.innerHTML = `<canvas></canvas><div><b>${mp.name}</b><small>${mp.id === selectedMap ? '선택됨' : lv < mp.unlockLevel ? `Lv ${mp.unlockLevel}` : '준비 중'}</small></div>${locked ? '<svg class="lock" width="16" height="18" viewBox="0 0 16 18"><path d="M4 8 V5 a4 4 0 0 1 8 0 V8" fill="none" stroke="#f4efe0" stroke-width="1.8"/><rect x="2" y="8" width="12" height="9" rx="1.5" fill="#d9b45a"/></svg>' : ''}`;
    paintThumb(el.querySelector('canvas'), mp.id);
    el.onclick = () => { sfx('click'); if (!locked) { selectedMap = mp.id; renderMenu(); } else banner('잠긴 지도', lv < mp.unlockLevel ? `레벨 ${mp.unlockLevel}이 되면 열려요` : '아직 준비 중이에요'); };
    list.appendChild(el);
  }
}
function paintThumb(cv, id) {
  cv.width = Math.round(40 * R); cv.height = Math.round(40 * R);
  const t = cv.getContext('2d'); t.scale(R, R);
  if (id === 'forest') { t.fillStyle = '#76844e'; t.fillRect(0, 0, 40, 40); art.cel2(t, art.E(14, 16, 10, 10), '#6a7a3e', '#46562a', null, 3, 3); art.cel2(t, art.E(28, 24, 9, 9), '#6a7a3e', '#46562a', null, 3, 3); t.fillStyle = '#9a9784'; t.fillRect(6, 28, 8, 8); }
  else if (id === 'river') { t.fillStyle = '#76844e'; t.fillRect(0, 0, 40, 40); t.fillStyle = '#6a90a8'; t.beginPath(); t.moveTo(0, 14); t.bezierCurveTo(14, 8, 24, 30, 40, 22); t.lineTo(40, 32); t.bezierCurveTo(24, 40, 14, 18, 0, 26); t.fill(); }
  else { t.fillStyle = '#d8c08a'; t.fillRect(0, 0, 40, 40); t.fillStyle = '#b89a60'; t.beginPath(); t.ellipse(14, 30, 18, 6, 0, 0, 7); t.fill(); }
}

// ---------- 도감 ----------
let dexTab = 'monster';
function renderDex() {
  document.querySelectorAll('#dex .tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === dexTab));
  const list = $('#dex-list'); list.innerHTML = '';
  const items = dexTab === 'monster' ? MONSTERS : WEAPONS;
  for (const it of items) {
    const seen = (dexTab === 'monster' ? save.seenMonsters : save.seenWeapons).includes(it.id);
    const el = document.createElement('div'); el.className = `dex-item${seen ? '' : ' unseen'}`;
    const meta = dexTab === 'monster' ? `HP ${it.hp} · 공격력 ${it.atk}${it.boss ? ' · 보스' : ''}` : `${it.grade}등급 ${GRADE_NAMES[it.grade]} · 공격력 ${it.atk}`;
    const txt = dexTab === 'monster' ? `${it.look}<br>${it.act}` : it.desc;
    el.innerHTML = `<canvas></canvas><div><b>${seen ? it.name : '???'}</b><div class="meta" ${dexTab === 'weapon' && seen ? `style="color:${GRADE_COLORS[it.grade]}"` : ''}>${seen ? meta : '아직 만나지 못했다'}</div><div class="txt">${seen ? txt : ''}</div></div>`;
    const cv = el.querySelector('canvas');
    if (dexTab === 'monster') paintMonster(cv, it.id, 64, !seen); else paintIcon(cv, it.id, 64, !seen);
    list.appendChild(el);
  }
}

// ---------- 화면 전환 ----------
function showScreen(name) {
  screen = name;
  $('#menu').classList.toggle('hidden', name !== 'menu');
  $('#hud').classList.toggle('hidden', !['play', 'popup', 'pause', 'result'].includes(name));
  $('#popup').classList.toggle('hidden', name !== 'popup');
  $('#pause').classList.toggle('hidden', name !== 'pause');
  $('#result').classList.toggle('hidden', name !== 'result');
  if (name === 'menu') { renderMenu(); playBgm('menu'); }
  input.attack = false; input.defend = false; input.pad = { x: 0, y: 0 };
  $('#pad-knob').style.transform = '';
  document.querySelectorAll('.act-btn').forEach((b) => b.classList.remove('down'));
}
function openSheet(id) { $(`#${id}`).classList.remove('hidden'); }
function closeSheet(id) { $(`#${id}`).classList.add('hidden'); }

function pause() { if (screen === 'play') { showScreen('pause'); } }
function resume() { if (screen === 'pause') showScreen('play'); }

// ---------- 입력 ----------
const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'Space', 'ShiftLeft', 'ShiftRight'];
addEventListener('keydown', (e) => {
  unlockAudio();
  if (GAME_KEYS.includes(e.code)) e.preventDefault();
  if (e.code === 'Escape' || e.code === 'KeyP') { screen === 'play' ? pause() : resume(); return; }
  if ((e.code === 'KeyJ' || e.code === 'Space') && !e.repeat) input.attackPressed = true;
  input.keys.add(e.code);
});
addEventListener('keyup', (e) => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
// 휴대폰·Safari는 손을 뗄 때(pointerup·touchend·click)만 '사용자 동작'으로 인정한다
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(ev, unlockAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => pauseAudio(document.hidden));

// 방향 패드
const pad = $('#pad'), knob = $('#pad-knob');
let padId = null;
function padMove(e) {
  const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2);
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  input.pad = l < 0.2 ? { x: 0, y: 0 } : { x, y };
  knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
}
pad.addEventListener('pointerdown', (e) => { padId = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); });
pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) padMove(e); });
const padEnd = (e) => { if (e.pointerId !== padId) return; padId = null; input.pad = { x: 0, y: 0 }; knob.style.transform = ''; };
pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

function holdButton(el, onDown, onUp) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('down'); onDown(); });
  const up = () => { el.classList.remove('down'); onUp(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
holdButton($('#attack-btn'), () => { input.attack = true; input.attackPressed = true; }, () => { input.attack = false; });
holdButton($('#defend-btn'), () => { input.defend = true; }, () => { input.defend = false; });

// 버튼
$('#play-btn').onclick = () => { sfx('click'); startRun(); };
$('#map-btn').onclick = () => { sfx('click'); $('#map-list').classList.toggle('closed'); $('#map-btn').classList.toggle('on', !$('#map-list').classList.contains('closed')); };
$('#dex-btn').onclick = () => { sfx('click'); renderDex(); openSheet('dex'); };
$('#settings-btn').onclick = () => { sfx('click'); $('#opt-sfx').checked = save.sound.sfx; $('#opt-bgm').checked = save.sound.bgm; openSheet('settings'); };
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => { sfx('click'); closeSheet(b.dataset.close); }));
document.querySelectorAll('#dex .tabs button').forEach((b) => (b.onclick = () => { dexTab = b.dataset.tab; sfx('click'); renderDex(); }));
$('#opt-sfx').onchange = (e) => { save.sound.sfx = e.target.checked; setSound(save.sound); writeSave(save); };
$('#opt-bgm').onchange = (e) => { save.sound.bgm = e.target.checked; setSound(save.sound); writeSave(save); if (save.sound.bgm) playBgm('menu'); };
$('#sound-test').onclick = () => { unlockAudio(); setTimeout(() => sfx('reward'), 120); };
$('#reset-btn').onclick = () => { if (confirm('레벨, 기록, 도감을 모두 지울까요?')) { save = resetSave(); setSound(save.sound); closeSheet('settings'); renderMenu(); } };
$('#pause-btn').onclick = () => { sfx('click'); pause(); };
$('#resume-btn').onclick = () => { sfx('click'); resume(); };
$('#quit-btn').onclick = () => { sfx('click'); run = null; showScreen('menu'); };
$('#retry-btn').onclick = () => { sfx('click'); startRun(); };
$('#home-btn').onclick = () => { sfx('click'); run = null; showScreen('menu'); };

// ---------- 루프 ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (screen === 'play' && run) { update(dt); updateHud(); }
  render();
  requestAnimationFrame(frame);
}

addEventListener('resize', fit);
fit();
showScreen('menu');
document.fonts?.ready.then(() => { if (screen === 'menu') renderMenu(); });
requestAnimationFrame(frame);

// 테스트·디버그용 (브라우저 콘솔에서 상태 확인)
window.__waveOn = {
  get run() { return run; }, get monsters() { return monsters; }, get player() { return player; }, get screen() { return screen; },
  // 테스트용: 원하는 웨이브·무기로 바로 시작
  jump(wave, weaponId) { startRun(); run.wave = wave; if (weaponId) run.weaponId = weaponId; monsters = []; beginWave(); },
};
