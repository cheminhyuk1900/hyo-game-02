// 웨이브 온 — 게임 규칙 (DOM·Canvas에 의존하지 않는 순수 로직, tests/에서 테스트)
import { PLAYER, KILLS_PER_WAVE, WAVES, weaponById } from './data.js';

export function createRun() {
  return {
    wave: 1,
    kills: 0, // 이번 웨이브 처치 수 (킬 게이지)
    totalKills: 0,
    weaponId: 'stick',
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    state: 'playing', // playing | reward | dead | cleared
  };
}

export const waveConfig = (wave) => WAVES[wave - 1];
export const isBossWave = (wave) => Boolean(waveConfig(wave)?.boss);
export const lastWave = () => WAVES.length;

// 몬스터 처치. 일반 웨이브: 5마리면 보상 상태로. 보스 웨이브: 보스를 잡으면 클리어.
export function registerKill(run, { isBoss = false } = {}) {
  if (run.state !== 'playing') return run;
  run.totalKills += 1;
  if (isBossWave(run.wave)) {
    if (isBoss) run.state = 'cleared';
    return run;
  }
  run.kills = Math.min(KILLS_PER_WAVE, run.kills + 1);
  if (run.kills >= KILLS_PER_WAVE) run.state = 'reward';
  return run;
}

export function rewardOptions(run) {
  return waveConfig(run.wave)?.reward ?? [];
}

// 보상 무기를 장착하고 다음 웨이브로.
export function equipReward(run, weaponId) {
  if (run.state !== 'reward') throw new Error('보상 상태가 아님');
  if (!rewardOptions(run).includes(weaponId)) throw new Error(`이번 보상이 아닌 무기: ${weaponId}`);
  run.weaponId = weaponId;
  run.hp = Math.min(run.maxHp, run.hp + PLAYER.healOnWeapon);
  run.wave += 1;
  run.kills = 0;
  run.state = 'playing';
  return run;
}

// 플레이어 피격. 방어 중이면 피해 0. 반환값: 실제로 받은 피해.
export function hurtPlayer(run, amount, { defending = false } = {}) {
  if (run.state !== 'playing' || defending || amount <= 0) return 0;
  const dealt = Math.min(run.hp, amount);
  run.hp -= dealt;
  if (run.hp <= 0) run.state = 'dead';
  return dealt;
}

// 무기 한 번의 피해. rng는 0~1 난수 함수 (테스트에서 고정).
export function rollDamage(weaponId, rng = Math.random) {
  const w = weaponById(weaponId);
  const crit = Boolean(w.crit) && rng() < w.crit;
  return { amount: crit ? w.atk * 2 : w.atk, crit };
}

// 몬스터 피해 적용. 반환값: 쓰러졌는지.
export function hitMonster(monster, amount) {
  monster.hp = Math.max(0, monster.hp - amount);
  return monster.hp === 0;
}
