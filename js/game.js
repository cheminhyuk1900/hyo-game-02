// 게임 규칙·상태 로직 (DOM에 의존하지 않음 → tests/에서 테스트)
export function createGame() {
  return { started: false };
}
