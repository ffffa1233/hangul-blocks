# 스도쿠 대결

무제한으로 새 문제가 생성되는 스도쿠 웹앱. 정적 파일만으로 동작합니다.

## 문제 생성

- 시드 기반 난수(mulberry32)로 완성판을 만들고, 구멍을 뚫을 때마다
  해답이 유일한지 백트래킹으로 검사해 **답이 딱 하나인 문제만** 냅니다.
- 난이도: 하(처음 숫자 40개) / 중(32개) / 상(26개) / 마스터(22~23개, 시드 기반 재시도로 유일 해답 보장)
- 같은 시드 + 같은 난이도 = 언제나 같은 문제 (문제 코드/대결 링크의 기반)
- 생성 속도는 보통 수 ms 수준입니다.

## 힌트 설정

홈에서 고르고, 선택은 기기에 저장됩니다(localStorage). 모든 모드에 적용되고
결과/승리 화면에도 모드가 표시됩니다.

- **노힌트 모드 (기본)** — 틀린 숫자도 빨갛게 표시하지 않고, 실수 횟수도 세지 않으며,
  힌트 버튼도 없습니다. 행/열/박스 중복도 강조하지 않습니다. 진행률과 숫자 패드의
  남은 개수도 정답 여부가 새지 않게 채운 칸 기준으로 셉니다.
  판을 다 채웠을 때만 완성인지 판단하고, 완성이 아니면 어느 칸인지 짚지 않고
  "아직 완성되지 않았어요"라고만 알려줍니다.
- **힌트 모드** — 틀린 숫자가 빨갛게 표시되고, 실수 횟수와 힌트 3회를 쓸 수 있습니다.

혼자 풀기 최고 기록은 힌트 모드별로 따로 저장됩니다.
노힌트 방에서는 서버도 실수 횟수를 저장하지 않아 상대 진행 바 등으로
정답 여부가 새지 않습니다.
대결 링크에는 힌트 설정이 함께 실려(`&help=nohint|hint`) 상대도 같은 설정으로 풉니다.
온라인 대결은 방장이 고른 설정으로 진행되고, 대기실에서 상대에게도 표시됩니다.

## 모드

1. **혼자 풀기** — 타이머, 메모, 난이도·힌트 모드별 최고 기록(localStorage)
2. **같은 화면 2인 대결** — 한 기기에서 두 판이 나란히(넓은 화면) 또는 위아래로(좁은 화면),
   같은 문제를 같은 힌트 설정으로 동시에 풀고 먼저 완성한 사람이 승리. 각자 타이머·진행률 표시
3. **문제 코드 / 대결 링크 대결** — `SD-M-K7QX2A` 같은 문제 코드나
   `?duel=SD-M-K7QX2A&level=중&help=nohint` 대결 링크를 상대에게 보내면 상대 기기에도 같은 문제가 열립니다.
   링크를 열면 시작 화면이 먼저 뜨고(문제 숨김), "시작!"을 누르면 3·2·1 카운트다운 뒤
   문제가 열리며 타이머가 시작됩니다. 다 풀면 승리 화면(시간·모드)과
   결과 공유 문구 복사 버튼이 나옵니다.
   정적 페이지라 상대의 실시간 진행은 볼 수 없고, 결과 문구로 비교합니다.
   문제 코드 난이도 글자: E=하, M=중, H=상, X=마스터 (기존 코드 그대로 호환).
4. **온라인 실시간 대결** — 라즈베리파이 서버(`server/`)로 방을 만들고 초대 링크
   (`?room=방코드`)를 보내면 상대가 같은 링크로 입장합니다. 둘 다 준비하면 방장이
   시작하고, 서버가 정한 시각에 카운트다운 뒤 같은 문제가 동시에 열립니다.
   상대 진행률 바가 실시간으로 움직이고, 먼저 완성한 사람이 양쪽 화면에 승리로
   선언됩니다. 대결 중 상대가 방을 나가면 남은 사람이 승리합니다.
   재대결 버튼으로 대기실로 돌아가 다음 라운드를 할 수 있습니다.
   같은 탭에서 새로고침하면 자기 자리로 다시 접속합니다.
   서버에 연결할 수 없으면 문제 코드 대결로 안내합니다.

## 화면 맞춤

게임 화면은 스크롤 없이 한 화면에 들어갑니다. 판 크기는 남은 높이와 너비 중
좁은 쪽에 맞춰지고, 승리 배너·상대 진행 바가 나타나면 판이 줄어들 뿐
숫자 패드와 버튼이 화면 밖으로 밀리거나 판을 덮지 않습니다.
같은 화면 2인 대결은 휴대폰에서도 두 판과 각자 패드가 동시에 보입니다
(대신 판이 작아지므로 2인 대결은 태블릿이 편합니다).

## 조작

- 칸 선택 → 숫자 패드 입력, 같은 숫자 다시 누르면 지우기
- 행/열/3×3 박스와 같은 숫자 강조, 숫자 패드에 남은 개수 표시
- 메모 모드, 지우기, 힌트(힌트 모드에서만), 일시정지(판 가림), 홈 버튼
- 키보드: 숫자, 방향키, Backspace, N(메모)

## 라즈베리파이 서버 (온라인 대결)

의존성 없는 Node.js 서버입니다. 앱 파일 서빙까지 같이 하므로, 파이에서 서버만
켜면 그 주소가 곧 게임 주소가 됩니다. 실시간 동기화는 SSE(서버→브라우저) +
POST(브라우저→서버) 방식이라 `npm install`이 필요 없습니다.

### 설치와 실행 (Raspberry Pi OS)

```sh
# 1) Node.js 설치 (이미 있으면 생략)
sudo apt update && sudo apt install -y nodejs
node --version   # v14 이상이면 됩니다

# 2) 이 폴더(sudoku-duel)를 파이에 복사한 뒤
cd sudoku-duel/server
node server.js
# 스도쿠 대결 서버 실행 중: http://0.0.0.0:3000
```

- 포트 변경: `PORT=8080 node server.js`
- 같은 와이파이에서 접속: `http://라즈베리파이IP:3000`
  (IP 확인: 파이에서 `hostname -I`, 또는 `http://raspberrypi.local:3000`)
- 앱을 이 주소로 열면 온라인 대결의 서버 주소가 자동으로 채워집니다.
  GitHub Pages 주소로 열었다면 서버 주소 칸에 파이 주소를 직접 입력하세요.
  단, HTTPS 페이지에서는 브라우저가 HTTP 서버 연결을 막으므로(혼합 콘텐츠),
  그 경우 아래 터널로 HTTPS 주소를 만들거나 앱 자체를 파이 주소로 여는 쪽이 낫습니다.

### 부팅할 때 자동 실행 (systemd)

`/etc/systemd/system/sudoku.service` 파일을 만들고:

```ini
[Unit]
Description=Sudoku Duel Server
After=network.target

[Service]
ExecStart=/usr/bin/node /home/pi/sudoku-duel/server/server.js
WorkingDirectory=/home/pi/sudoku-duel/server
Environment=PORT=3000
Restart=on-failure
User=pi

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now sudoku
sudo systemctl status sudoku   # 상태 확인
```

### 집 밖에서 접속하기

- **Cloudflare Tunnel (추천)**: 포트 개방 없이 HTTPS 주소가 생깁니다.
  `cloudflared tunnel --url http://localhost:3000` 으로 임시 주소부터 시험해 보세요.
- **Tailscale**: 내 기기들끼리만 접속하는 VPN. 상대도 Tailscale이 필요합니다.
- **포트포워딩 + DDNS**: 공유기에서 3000번 포트를 파이로 열고 DDNS 주소를 씁니다.
  아래 보안 주의사항을 꼭 읽어 주세요.

### 보안 주의사항

- 로그인/비밀번호가 없습니다. **방 코드(6자리)를 아는 사람은 누구나** 그 방에
  들어올 수 있고, 서버 주소를 아는 사람은 누구나 방을 만들 수 있습니다.
  가족·친구끼리 쓰는 용도로 설계됐습니다.
- 완성 판정은 클라이언트 신고를 믿습니다(서버가 답안을 검증하지 않음).
  마음먹으면 속일 수 있으니 친선 대결용으로만 쓰세요.
- 인터넷에 직접 열 경우(포트포워딩)에는 터널/Tailscale 쪽이 안전합니다.
  방은 2시간 방치되면 자동 삭제되고, 동시 방 수에도 상한이 있습니다.

### 서버 API 요약

- `GET /api/health` — 상태 확인
- `POST /api/rooms` `{difficulty, name, helpMode}` — 방 만들기 (helpMode: `nohint` 기본 | `hint`, 방장 설정)
- `POST /api/rooms/:code/join` `{name}` — 참가
- `GET /api/rooms/:code/events?playerId=&token=` — SSE 실시간 상태
- `POST /api/rooms/:code/ready|start|progress|finish|rematch|leave`

## 파일

- `index.html`, `styles.css`, `app.js` — UI
- `logic.js` — 생성기/검사 로직 (브라우저·Node 공용)
- `server/server.js` — 정적 서빙 + SSE/POST API (의존성 없음)
- `server/rooms.js` — 방 상태 머신 (대기→대결→종료→재대결)
- `tests/logic.test.mjs` — 유일 해답, 힌트 수, 시드 결정성, 코드 왕복
- `tests/rooms.test.mjs` — 방 로직 단위 테스트
- `tests/server.test.mjs` — 실제 HTTP+SSE 두 클라이언트 대결 흐름
- `tests/ui.test.mjs` — 노힌트 정보 누수 방지 규칙 + 기기별 레이아웃 수치 검증

## 테스트

```sh
node tests/logic.test.mjs
node tests/rooms.test.mjs
node tests/server.test.mjs
node tests/ui.test.mjs
```
