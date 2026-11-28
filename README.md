# hyo-game-02

두 번째 웹게임입니다. (게임 소개는 제작 후 채웁니다.)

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
| `index.html` | 진입 페이지 |
| `css/` | 스타일 |
| `js/game.js` | 게임 규칙·상태 (DOM 없음) |
| `js/main.js` | 화면과 입력 처리 |
| `tests/` | `node --test` 테스트 |
| `docs/` | 기획안, 설계 이미지 |
| `assets/` | 폰트, 이미지, 사운드 |
