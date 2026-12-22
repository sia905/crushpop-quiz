# 크러쉬팝 퀴즈쇼

카훗처럼 QR로 참여하는 실시간 4지선다 퀴즈예요. 화면은 GitHub Pages, 실시간 데이터는 Firebase Realtime Database(무료 플랜)를 써요.

## 현재 설정 (2026.12.22)

- 진행자 화면: https://sia905.github.io/crushpop-quiz/host.html
- 참가자 화면: https://sia905.github.io/crushpop-quiz/ (QR이 이 주소로 연결)
- Firebase 프로젝트: `crushpop-quiz` (개인 구글 계정, 무료 Spark 요금제, Realtime Database us-central1)
- 보안 규칙: `rooms/숫자4자리` 경로만 읽기·쓰기 허용, 나머지는 모두 차단
- 아래 1·2단계는 이미 끝났어요. 처음부터 다시 만들 때만 참고하세요.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `host.html` | 진행자·관리자 화면 (빔프로젝터에 띄움, 문제 관리 포함) |
| `index.html` | 참가자 화면 (QR로 접속) |
| `config.js` | Firebase 설정값 넣는 곳 (여기만 수정) |
| `store.js` | 실시간 저장소 연결 |
| `style.css` | 공통 스타일 |

## 1. Firebase 준비 (약 10분)

1. https://console.firebase.google.com 에서 **프로젝트 추가**를 눌러요. Google 애널리틱스는 꺼도 돼요.
2. 왼쪽 메뉴 **빌드 → Realtime Database → 데이터베이스 만들기**를 눌러요. 위치는 `싱가포르(asia-southeast1)`를 고르고, **잠금 모드**로 시작해요.
3. **규칙** 탭에 아래 내용을 붙여 넣고 **게시**를 눌러요.

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "rooms": {
      "$room": {
        ".read": "$room.matches(/^[0-9]{4}$/)",
        ".write": "$room.matches(/^[0-9]{4}$/)"
      }
    }
  }
}
```

4. 톱니바퀴 **프로젝트 설정 → 일반 → 내 앱 → 웹(`</>`)**으로 앱을 등록하고, 나오는 `firebaseConfig` 값을 `config.js`의 `window.FIREBASE_CONFIG = { ... }` 자리에 붙여 넣어요. `databaseURL`이 들어 있는지 꼭 확인하세요.

## 2. GitHub Pages에 올리기 (약 5분)

1. GitHub에서 **New repository**를 만들어요. 예: `crushpop-quiz`, Public.
2. **Add file → Upload files**로 위 5개 파일을 올리고 **Commit**을 눌러요.
3. **Settings → Pages**에서 Branch를 `main`, 폴더를 `/ (root)`로 고르고 **Save**를 눌러요.
4. 1~2분 뒤 주소가 생겨요.
   - 진행자: `https://아이디.github.io/crushpop-quiz/host.html`
   - 참가자: `https://아이디.github.io/crushpop-quiz/` (QR이 이 주소로 연결돼요)

## 3. 행사 전 리허설

- 진행자 화면 상단 배지가 **Firebase 연결됨**이면 준비 완료예요. **데모 모드**로 나오면 `config.js`를 다시 확인하세요.
- **문제 관리** 탭에서 20문제를 입력해요. 문제는 그 브라우저에 저장되므로, 당일 다른 노트북을 쓴다면 **텍스트로 내보내기 → 복사 → 당일 노트북에서 가져오기**로 옮겨요.
- 실제 폰 3~4대로 QR 접속, 답 제출, 정답 공개까지 한 번 돌려보세요.
- **가상 참가자 5명 추가** 버튼으로 혼자서도 흐름을 확인할 수 있어요. 실제 행사 전에는 **참가자까지 모두 초기화**로 지워주세요.

## 게임 규칙

- 문제가 열리면 참가자가 A~D 중 하나를 고르고, 고른 뒤엔 "제출 완료" 화면에서 기다려요.
- **참여자 전원이 답했거나 제한 시간이 끝나면** 모든 화면에 정답과 응답 분포가 동시에 공개돼요.
- 점수: 정답 시 `1000 × (1 − 응답 시간 ÷ 제한 시간 ÷ 2)`, "점수 2배" 문제는 두 배. 응답 시간은 서버 시간 기준이라 폰마다 차이가 없어요.
- 진행 순서: 대기실 → 문제 → 정답 공개 → 순위 TOP 5 → 다음 문제 → 최종 결과(시상대)

## 주의

- `host.html` 주소는 참가자에게 공유하지 마세요. 관리자 화면이에요.
- 행사가 끝나면 Firebase 규칙의 `true`를 `false`로 바꾸거나 프로젝트를 삭제하세요.
- 문제에 회사 기밀이나 개인정보는 넣지 마세요.

## 내 컴퓨터에서 먼저 테스트하기 (선택)

Firebase 없이도 같은 브라우저 안에서 테스트할 수 있어요.

```bash
cd 이_폴더
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000/host.html`과 `http://localhost:8000/?room=방코드`를 각각 열면 돼요.
