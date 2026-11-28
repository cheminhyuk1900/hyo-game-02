import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/game.js';

test('createGame은 시작 전 상태를 반환한다', () => {
  assert.equal(createGame().started, false);
});
