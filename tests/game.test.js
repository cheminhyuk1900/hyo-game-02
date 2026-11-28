import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createRun, registerKill, rewardOptions, equipReward, hurtPlayer, rollDamage, hitMonster, isBossWave, lastWave,
} from '../js/game.js';
import { WEAPONS, MONSTERS, WAVES, PLAYER, weaponById, monsterById } from '../js/data.js';

test('새 판은 웨이브 1, 나무막대기, HP 40으로 시작한다', () => {
  const run = createRun();
  assert.equal(run.wave, 1);
  assert.equal(run.weaponId, 'stick');
  assert.equal(run.hp, 40);
  assert.equal(run.maxHp, PLAYER.maxHp);
});

test('5마리를 잡으면 보상 상태가 되고 게이지는 5에서 멈춘다', () => {
  const run = createRun();
  for (let i = 0; i < 4; i++) registerKill(run);
  assert.equal(run.state, 'playing');
  assert.equal(run.kills, 4);
  registerKill(run);
  assert.equal(run.state, 'reward');
  assert.equal(run.kills, 5);
  registerKill(run); // 보상 중 처치는 무시
  assert.equal(run.kills, 5);
  assert.equal(run.totalKills, 5);
});

test('보상 무기를 장착하면 다음 웨이브로 가고 HP 10을 회복한다', () => {
  const run = createRun();
  run.hp = 25;
  for (let i = 0; i < 5; i++) registerKill(run);
  assert.deepEqual(rewardOptions(run), ['rusty']);
  equipReward(run, 'rusty');
  assert.equal(run.wave, 2);
  assert.equal(run.kills, 0);
  assert.equal(run.weaponId, 'rusty');
  assert.equal(run.hp, 35);
  assert.equal(run.state, 'playing');
});

test('HP 회복은 최대 40을 넘지 않는다', () => {
  const run = createRun();
  run.hp = 38;
  for (let i = 0; i < 5; i++) registerKill(run);
  equipReward(run, 'rusty');
  assert.equal(run.hp, 40);
});

test('보상이 아닌 무기는 장착할 수 없다', () => {
  const run = createRun();
  for (let i = 0; i < 5; i++) registerKill(run);
  assert.throws(() => equipReward(run, 'blackmoon'));
});

test('웨이브 7 보상은 7등급 무기 2개 중 선택', () => {
  assert.deepEqual(WAVES[6].reward, ['doom', 'shadow']);
});

test('무기 순서대로 끝까지 진행하면 웨이브 9(보스)에 흑월을 들고 도착한다', () => {
  const run = createRun();
  const picks = ['rusty', 'javelin', 'steel', 'merc', 'abyss', 'witch', 'shadow', 'blackmoon'];
  for (const pick of picks) {
    for (let i = 0; i < 5; i++) registerKill(run);
    equipReward(run, pick);
  }
  assert.equal(run.wave, 9);
  assert.equal(run.wave, lastWave());
  assert.ok(isBossWave(run.wave));
  assert.equal(run.weaponId, 'blackmoon');
});

test('보스 웨이브에서는 호위 처치로 끝나지 않고 보스를 잡아야 클리어', () => {
  const run = createRun();
  run.wave = 9;
  for (let i = 0; i < 10; i++) registerKill(run);
  assert.equal(run.state, 'playing');
  registerKill(run, { isBoss: true });
  assert.equal(run.state, 'cleared');
});

test('방어 중에는 피해를 받지 않고, HP가 0이 되면 게임 오버', () => {
  const run = createRun();
  assert.equal(hurtPlayer(run, 12, { defending: true }), 0);
  assert.equal(run.hp, 40);
  assert.equal(hurtPlayer(run, 12), 12);
  assert.equal(run.hp, 28);
  hurtPlayer(run, 100);
  assert.equal(run.hp, 0);
  assert.equal(run.state, 'dead');
});

test('그림자 사냥꾼의 창은 치명타면 2배 피해', () => {
  assert.deepEqual(rollDamage('shadow', () => 0.1), { amount: 20, crit: true });
  assert.deepEqual(rollDamage('shadow', () => 0.5), { amount: 10, crit: false });
  assert.deepEqual(rollDamage('rusty', () => 0), { amount: 2, crit: false });
});

test('몬스터 피해는 0 아래로 내려가지 않는다', () => {
  const m = { hp: 5 };
  assert.equal(hitMonster(m, 2), false);
  assert.equal(hitMonster(m, 10), true);
  assert.equal(m.hp, 0);
});

test('데이터 표가 기획안과 맞다', () => {
  assert.equal(WEAPONS.length, 10);
  assert.equal(MONSTERS.length, 6);
  assert.equal(WAVES.length, 9);
  assert.deepEqual(MONSTERS.map((m) => [m.name, m.hp, m.atk]), [
    ['추추벳', 5, 1], ['좀비', 6, 2], ['모리불린', 10, 4], ['예티', 20, 6], ['히드라', 40, 8], ['켄타우로스', 70, 12],
  ]);
  assert.equal(weaponById('steel').grade, 3);
  assert.equal(weaponById('merc').name, '용병의 창');
  for (const w of WAVES) {
    for (const id of w.monsters) assert.ok(monsterById(id), id);
    for (const id of w.reward ?? []) assert.ok(weaponById(id), id);
  }
});
