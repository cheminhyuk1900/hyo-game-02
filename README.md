# ⚔️ 웨이브 온 (hyo-game-02)

숲 속 유적의 몬스터 생성지에서 몰려오는 몬스터를 쓰러뜨리고, 5마리마다 새 무기를 얻어 더 강한 웨이브에 맞서는 탑다운 액션 웹게임입니다. 9번째 웨이브의 보스 켄타우로스를 쓰러뜨리면 지도 클리어.

- 플레이: https://hyo-game-02.netlify.app
- 기획안: [docs/웨이브온-기획안.md](docs/웨이브온-기획안.md)

## 조작

| 동작 | PC | 모바일 |
| --- | --- | --- |
| 이동 | 방향키 / WASD | 왼쪽 아래 방향 패드 |
| 공격 | J / Space | 오른쪽 아래 공격 버튼 |
| 방어 | K / Shift 누르고 있기 | 방어 버튼 누르고 있기 (최대 2초) |
| 일시정지 | Esc / P | 왼쪽 위 Ⅱ 버튼 |

## 실행

빌드가 필요 없습니다. 로컬 서버로 띄워 주세요 (ES 모듈을 쓰기 때문에 `file://`로는 열리지 않습니다).

```bash
python3 -m http.server 8000
```

그다음 `http://localhost:8000`에 접속합니다.

## 테스트

```bash
npm test
```

## 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `index.html`, `css/style.css` | 화면 (메뉴, HUD, 팝업, 도감, 설정) |
| `js/data.js` | 무기·몬스터·웨이브 표. 밸런스 조정은 여기만 |
| `js/game.js` | 게임 규칙 (킬 게이지, 보상, 피해) — DOM 없음, 테스트 대상 |
| `js/main.js` | 전투 루프, 몬스터 AI, 입력, 그리기, 화면 전환 |
| `js/world.js` | 숲 지도 배치, 충돌, 배경 그리기 |
| `js/art.js`, `js/weapons-art.js` | 셀 셰이딩 캐릭터·몬스터·무기 그림 (코드로 그림) |
| `js/sound.js` | Web Audio로 만든 효과음과 배경음 (음원 파일 없음) |
| `js/storage.js` | 레벨·기록·도감 저장 (localStorage) |
| `tests/` | `node --test` 테스트 |
| `docs/` | 기획안, 화면 설계 이미지, 원본 스케치 |

글꼴은 Google Fonts의 함렛(Hahmlet)과 본고딕(Noto Sans KR)을 씁니다 (둘 다 OFL).
