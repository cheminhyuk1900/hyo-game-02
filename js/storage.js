// 웨이브 온 — 기록 저장 (localStorage). 막혀 있어도 게임은 돌아가게 한다.
const KEY = 'wave-on-save-v1';

const fresh = () => ({
  cleared: {}, // { forest: true }
  best: {}, // 지도별 최고 단계(도달한 웨이브) { forest: 3 }
  seenMonsters: [],
  seenWeapons: ['stick'],
  sound: { sfx: true, bgm: true },
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch { /* 저장소 사용 불가 */ }
  return fresh();
}

export function writeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 무시 */ }
}

export function resetSave() {
  try { localStorage.removeItem(KEY); } catch { /* 무시 */ }
  return fresh();
}

// 레벨 = 클리어한 지도 수 + 1
export const levelOf = (save) => 1 + Object.values(save.cleared).filter(Boolean).length;

export function markSeen(save, kind, id) {
  const list = kind === 'monster' ? save.seenMonsters : save.seenWeapons;
  if (!list.includes(id)) { list.push(id); writeSave(save); }
}
