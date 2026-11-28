// 웨이브 온 — 게임 데이터 표. 밸런스 조정은 이 파일만 고친다.

export const PLAYER = {
  maxHp: 40,
  speed: 112, // px/s
  radius: 10,
  invulnTime: 0.8, // 피격 후 무적 (초)
  healOnWeapon: 10,
  defendMax: 2, // 방어 최대 유지 (초)
  defendCooldown: 1, // 방어 해제 후 재사용 대기 (초)
  defendSpeed: 0.5, // 방어 중 이동 속도 배율
};

export const KILLS_PER_WAVE = 5;

// 등급 색은 팝업·무기 원·도감에서 공통으로 쓴다.
export const GRADE_COLORS = {
  1: '#b9b6aa',
  2: '#8fc46a',
  3: '#7cc4e8',
  4: '#5fc4b0',
  5: '#5f8fe8',
  6: '#b88ae8',
  7: '#f0a040',
  9: '#ff6a5a',
};

export const GRADE_NAMES = {
  1: '일반', 2: '고급', 3: '희귀', 4: '희귀', 5: '희귀', 6: '영웅', 7: '전설', 9: '신화',
};

// type: swing(휘두르기) / thrust(찌르기) / throw(던지기)
// range: 사거리(px), arc: 휘두르기 각도(도), width: 찌르기 폭, cooldown: 공격 간격(초)
// pierce: 관통 수, knock: 밀어내기(px), slow: 느려짐(초), crit: 치명타 확률, wave: 검기 발사
export const WEAPONS = [
  { id: 'stick', name: '나무막대기', grade: 1, atk: 1, type: 'swing', range: 34, arc: 100, cooldown: 0.45, knock: 6,
    desc: '처음 들고 시작하는 막대기' },
  { id: 'rusty', name: '녹슨 검', grade: 1, atk: 2, type: 'swing', range: 38, arc: 100, cooldown: 0.45, knock: 8,
    desc: '녹이 슬었지만 아직 쓸 만한 검' },
  { id: 'javelin', name: '투창', grade: 2, atk: 3, type: 'throw', range: 230, cooldown: 0.8, speed: 340, pierce: 1, knock: 10,
    desc: '던져서 멀리 있는 몬스터를 공격한다' },
  { id: 'steel', name: '강철검', grade: 3, atk: 4, type: 'swing', range: 40, arc: 110, cooldown: 0.36, knock: 10,
    desc: '가볍고 단단해 공격 속도가 20% 빠르다' },
  { id: 'merc', name: '용병의 창', grade: 4, atk: 5, type: 'thrust', range: 62, width: 16, cooldown: 0.5, pierce: 1, knock: 26,
    desc: '길게 찌르고, 맞은 몬스터를 밀어낸다' },
  { id: 'abyss', name: '심연의 창', grade: 5, atk: 6, type: 'thrust', range: 70, width: 16, cooldown: 0.5, pierce: 2, knock: 12,
    desc: '일직선의 몬스터 2마리를 꿰뚫는다' },
  { id: 'witch', name: '마녀의 곤봉', grade: 6, atk: 8, type: 'swing', range: 44, arc: 140, cooldown: 0.7, knock: 14, slow: 1,
    desc: '맞은 몬스터가 1초 동안 느려진다' },
  { id: 'doom', name: '종말의 검', grade: 7, atk: 12, type: 'swing', range: 52, arc: 180, cooldown: 0.55, knock: 28,
    desc: '반원을 크게 베고 몬스터를 밀쳐낸다' },
  { id: 'shadow', name: '그림자 사냥꾼의 창', grade: 7, atk: 10, type: 'thrust', range: 84, width: 16, cooldown: 0.38, pierce: 3, knock: 10, crit: 0.2,
    desc: '3마리를 꿰뚫고, 20% 확률로 2배 피해' },
  { id: 'blackmoon', name: '흑월', grade: 9, atk: 20, type: 'swing', range: 48, arc: 150, cooldown: 0.5, knock: 16, wave: true,
    desc: '휘두르면 초승달 검기가 날아간다' },
];

// behavior: zigzag / chase / charge / slam / spit / boss
export const MONSTERS = [
  { id: 'bat', name: '추추벳', hp: 5, atk: 1, speed: 82, radius: 11, behavior: 'zigzag', flying: true, scale: 0.4,
    look: '찢어진 날개의 보라 박쥐', act: '빠르게 지그재그로 날아와 부딪힘' },
  { id: 'zombie', name: '좀비', hp: 6, atk: 2, speed: 34, radius: 11, behavior: 'chase', scale: 0.42,
    look: '이끼빛 피부, 앞으로 뻗은 팔', act: '느리게 똑바로 걸어옴' },
  { id: 'moblin', name: '모리불린', hp: 10, atk: 4, speed: 44, radius: 12, behavior: 'charge', scale: 0.44,
    look: '굽은 양뿔, 하얀 엄니, 돌 곤봉', act: '같은 줄에 서면 돌진' },
  { id: 'yeti', name: '예티', hp: 20, atk: 6, speed: 30, radius: 19, behavior: 'slam', scale: 0.52,
    look: '상아빛 갈기, 굽은 뿔, 푸른 얼굴', act: '가까이 오면 땅을 내려쳐 주변에 피해' },
  { id: 'hydra', name: '히드라', hp: 40, atk: 8, speed: 26, radius: 21, behavior: 'spit', scale: 0.5,
    look: '머리 셋 달린 청록 뱀', act: '거리를 두고 독침 발사' },
  { id: 'centaur', name: '켄타우로스', hp: 70, atk: 12, speed: 52, radius: 26, behavior: 'boss', scale: 0.9, boss: true,
    title: '숲의 유적을 지키는 사냥왕', look: '회색 얼룩말 몸, 붉은 깃털 투구, 활', act: '화살 3연발, HP 절반 이하면 돌진' },
];

// reward: 5킬 보상 무기 (배열이 2개면 하나를 고른다). boss 웨이브는 보스를 쓰러뜨리면 지도 클리어.
export const WAVES = [
  { monsters: ['bat'], max: 2, reward: ['rusty'] },
  { monsters: ['bat', 'zombie'], max: 3, reward: ['javelin'] },
  { monsters: ['zombie'], max: 3, reward: ['steel'] },
  { monsters: ['zombie', 'moblin'], max: 3, reward: ['merc'] },
  { monsters: ['moblin'], max: 3, reward: ['abyss'] },
  { monsters: ['moblin', 'yeti'], max: 3, reward: ['witch'] },
  { monsters: ['yeti'], max: 4, reward: ['doom', 'shadow'] },
  { monsters: ['yeti', 'hydra'], max: 3, reward: ['blackmoon'] },
  { monsters: ['bat'], max: 2, boss: 'centaur' },
];

export const MAPS = [
  { id: 'forest', name: '숲', unlockLevel: 1, ready: true },
  { id: 'river', name: '강', unlockLevel: 2, ready: false },
  { id: 'desert', name: '사막', unlockLevel: 3, ready: false },
];

export const weaponById = (id) => WEAPONS.find((w) => w.id === id);
export const monsterById = (id) => MONSTERS.find((m) => m.id === id);
