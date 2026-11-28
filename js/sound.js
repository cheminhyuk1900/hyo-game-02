// 웨이브 온 — 소리. 음원 파일 없이 Web Audio로 효과음과 배경음을 만든다.
let ac = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
let enabled = { sfx: true, bgm: true };
let bgm = { mode: null, timer: null, nextTime: 0, step: 0, rain: null };

function ctx() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  bgmBus = ac.createGain(); bgmBus.gain.value = 0.32; bgmBus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}

// 무음 WAV (아이폰 무음 스위치를 켜 둬도 소리가 나게 하는 용도)
function silentWavUrl() {
  const n = 4000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const str = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
let silentEl = null;

// 사용자가 화면을 누르거나 키를 칠 때마다 호출한다 (브라우저 자동 재생 제한 해제).
// 오디오 장치는 이때 처음 만든다. 페이지가 열리자마자 만들면 일부 브라우저에서 잠긴 채로 남는다.
export function unlockAudio() {
  const first = !ac;
  const a = ctx();
  if (!a) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iOS 17+: 무음 스위치 무시
    else if (!silentEl) { silentEl = new Audio(silentWavUrl()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); }
    if (silentEl && silentEl.paused) silentEl.play().catch(() => {});
  } catch { /* 무시 */ }
  if (a.state !== 'running') {
    a.resume().then(() => { if (bgm.wanted && !bgm.timer) playBgm(bgm.wanted); }).catch(() => {});
    // 오래된 iOS: 빈 소리를 한 번 재생해야 풀린다
    const b = a.createBuffer(1, 1, 22050), src = a.createBufferSource();
    src.buffer = b; src.connect(a.destination); src.start(0);
  }
  if (first && bgm.wanted) playBgm(bgm.wanted);
}

export const audioState = () => (ac ? ac.state : 'none');

export function setSound({ sfx, bgm: music }) {
  if (sfx !== undefined) enabled.sfx = sfx;
  if (music !== undefined) {
    enabled.bgm = music;
    if (!music) stopBgm(); else if (bgm.wanted) playBgm(bgm.wanted);
  }
}

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function noise(t, dur, { type = 'bandpass', freq = 1000, q = 1, peak = 0.5, a = 0.005, to = null, bus = sfxBus } = {}) {
  const src = ac.createBufferSource(); src.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain(); env(g, t, a, peak, dur);
  src.connect(f).connect(g).connect(bus); src.start(t, Math.random()); src.stop(t + a + dur + 0.05);
}
function tone(t, freq, dur, { type = 'sine', peak = 0.4, a = 0.005, to = null, bus = sfxBus, lp = null } = {}) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain(); env(g, t, a, peak, dur);
  let node = o;
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); node = f; }
  node.connect(g).connect(bus); o.start(t); o.stop(t + a + dur + 0.05);
}

const SFX = {
  swing(t) { noise(t, 0.16, { freq: 900, to: 2600, q: 1.2, peak: 0.35, a: 0.02 }); },
  heavy(t) { noise(t, 0.26, { freq: 500, to: 1600, q: 1, peak: 0.45, a: 0.03 }); },
  thrust(t) { noise(t, 0.12, { freq: 1800, to: 3500, q: 2, peak: 0.3, a: 0.01 }); },
  throw(t) { noise(t, 0.3, { freq: 1400, to: 600, q: 3, peak: 0.25, a: 0.02 }); },
  hit(t) { tone(t, 140, 0.14, { type: 'triangle', to: 60, peak: 0.6 }); noise(t, 0.08, { freq: 1800, q: 0.8, peak: 0.35 }); },
  crit(t) { tone(t, 180, 0.2, { type: 'triangle', to: 50, peak: 0.7 }); tone(t, 1400, 0.25, { type: 'square', peak: 0.08, lp: 3000 }); noise(t, 0.12, { freq: 2600, q: 1, peak: 0.4 }); },
  block(t) { tone(t, 920, 0.35, { type: 'square', peak: 0.12, lp: 2500 }); tone(t, 1380, 0.3, { type: 'square', peak: 0.08, lp: 3000 }); noise(t, 0.05, { freq: 4000, q: 1, peak: 0.3 }); },
  hurt(t) { tone(t, 220, 0.25, { type: 'sawtooth', to: 90, peak: 0.25, lp: 900 }); noise(t, 0.15, { freq: 400, q: 0.7, peak: 0.4 }); },
  kill(t) { tone(t, 90, 0.5, { type: 'sine', to: 40, peak: 0.7 }); noise(t, 0.4, { type: 'lowpass', freq: 800, to: 200, peak: 0.35 }); },
  arrow(t) { noise(t, 0.22, { freq: 3000, to: 1200, q: 6, peak: 0.2, a: 0.02 }); },
  spit(t) { noise(t, 0.2, { freq: 700, to: 300, q: 4, peak: 0.25 }); tone(t, 300, 0.15, { type: 'sine', to: 160, peak: 0.15 }); },
  slam(t) { tone(t, 70, 0.6, { type: 'sine', to: 30, peak: 0.9 }); noise(t, 0.5, { type: 'lowpass', freq: 500, to: 120, peak: 0.6 }); },
  charge(t) { noise(t, 0.5, { freq: 300, to: 900, q: 2, peak: 0.3, a: 0.1 }); },
  spawn(t) { noise(t, 0.6, { freq: 400, to: 1200, q: 5, peak: 0.12, a: 0.2 }); },
  reward(t) { [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.09, f, 0.9, { type: 'triangle', peak: 0.22, a: 0.02 })); },
  equip(t) { tone(t, 523, 0.5, { type: 'triangle', peak: 0.25 }); tone(t + 0.08, 784, 0.7, { type: 'triangle', peak: 0.22 }); noise(t, 0.06, { freq: 5000, q: 1, peak: 0.2 }); },
  wave(t) { tone(t, 110, 1.4, { type: 'sawtooth', peak: 0.12, a: 0.3, lp: 600 }); tone(t, 165, 1.4, { type: 'sawtooth', peak: 0.1, a: 0.3, lp: 600 }); },
  boss(t) { [0, 0.45, 0.9].forEach((d) => tone(t + d, 55, 0.6, { type: 'sine', to: 35, peak: 0.9 })); tone(t, 82, 2.2, { type: 'sawtooth', peak: 0.15, a: 0.5, lp: 500 }); },
  click(t) { tone(t, 660, 0.06, { type: 'triangle', peak: 0.15 }); },
  over(t) { [330, 262, 196, 147].forEach((f, i) => tone(t + i * 0.28, f, 0.8, { type: 'triangle', peak: 0.2 })); },
  clear(t) { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(t + i * 0.12, f, 1.2, { type: 'triangle', peak: 0.2 })); },
};

export function sfx(name) {
  if (!enabled.sfx || !ac) return;
  if (ac.state !== 'running') { ac.resume().catch(() => {}); return; }
  SFX[name]?.(ac.currentTime + 0.005);
}

// ---------- 배경음: 빗소리 + 모드별 루프 ----------
// 화음 진행 (A단조 계열): Am - F - C - G / 보스: Dm - Bb - A
const CHORDS = {
  menu: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
  battle: [[45, 52, 57], [41, 48, 53], [43, 50, 55], [40, 47, 52]],
  boss: [[38, 45, 50], [46, 50, 53], [45, 49, 52], [45, 49, 52]],
};
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function startRain() {
  if (bgm.rain) return;
  const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
  const g = ac.createGain(); g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.16, ac.currentTime + 2);
  src.connect(hp).connect(lp).connect(g).connect(bgmBus); src.start();
  bgm.rain = { src, g };
}

function scheduleStep(t, step) {
  const mode = bgm.mode, chords = CHORDS[mode];
  const beat = mode === 'boss' ? 0.42 : mode === 'battle' ? 0.55 : 0.75;
  const bar = Math.floor(step / 8) % chords.length, ch = chords[bar], pos = step % 8;
  if (pos === 0) { // 현악 패드
    for (const n of ch) tone(t, midi(n), beat * 8, { type: 'sawtooth', peak: mode === 'menu' ? 0.05 : 0.07, a: beat * 2, lp: mode === 'boss' ? 900 : 700, bus: bgmBus });
    tone(t, midi(ch[0] - 12), beat * 8, { type: 'sine', peak: 0.18, a: 0.4, bus: bgmBus });
  }
  if (mode === 'menu') { // 잔잔한 피아노 아르페지오
    const notes = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12];
    if (pos % 2 === 0) tone(t, midi(notes[(pos / 2) % 4]), 1.6, { type: 'triangle', peak: 0.07, a: 0.01, bus: bgmBus });
  } else { // 북
    const kick = mode === 'boss' ? [0, 3, 4, 6] : [0, 4];
    if (kick.includes(pos)) tone(t, 90, 0.35, { type: 'sine', to: 40, peak: 0.45, bus: bgmBus });
    if (pos === 4 || (mode === 'boss' && pos === 7)) noise(t, 0.12, { freq: 1600, q: 0.8, peak: 0.12, bus: bgmBus });
    if (mode === 'boss' && pos % 2 === 1) tone(t, midi(ch[2] + 12), 0.3, { type: 'triangle', peak: 0.05, bus: bgmBus });
  }
  return beat;
}

export function playBgm(mode) {
  bgm.wanted = mode;
  if (!enabled.bgm || !ac) return; // 첫 터치 전이면 기억만 해 두고 unlockAudio에서 시작
  if (bgm.mode === mode && bgm.timer) return;
  stopLoop();
  bgm.mode = mode; bgm.step = 0; bgm.nextTime = ac.currentTime + 0.1;
  startRain();
  bgm.timer = setInterval(() => {
    if (ac.state !== 'running') return;
    while (bgm.nextTime < ac.currentTime + 0.3) {
      const beat = scheduleStep(bgm.nextTime, bgm.step);
      bgm.nextTime += beat; bgm.step += 1;
    }
  }, 80);
}

export function pauseAudio(paused) {
  if (!ac) return;
  if (paused) { ac.suspend().catch(() => {}); silentEl?.pause(); }
  else unlockAudio();
}

function stopLoop() { if (bgm.timer) clearInterval(bgm.timer); bgm.timer = null; bgm.mode = null; }

export function stopBgm() {
  stopLoop();
  if (bgm.rain && ac) { const r = bgm.rain; r.g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.5); r.src.stop(ac.currentTime + 0.6); bgm.rain = null; }
}
