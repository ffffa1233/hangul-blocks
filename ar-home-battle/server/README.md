# 홈배틀 AR 서버 (라즈베리파이 등 집 서버)

의존성 없는 Node 서버. 앱 화면 서빙과 온라인 대결 방(HP 동기화)을 맡는다.

## 실행

```sh
sudo apt install -y nodejs   # 처음 한 번만
cd ar-home-battle/server
node server.js               # 기본 포트 3000, PORT=4000 node server.js 로 변경 가능
```

같은 와이파이에서 두 휴대폰 모두 `http://라즈베리파이IP:3000` 으로 접속한다.
한 명이 방을 만들고 초대 링크나 방 코드를 상대에게 알려주면 된다.

## 카메라 주의 (중요)

브라우저 카메라는 **HTTPS 주소나 localhost에서만** 열린다.
집 서버를 HTTP로 열면 온라인 동기화는 되지만 카메라가 막혀 연습 화면으로 떨어진다.
실제 카메라로 대결하려면 둘 중 하나가 필요하다.

1. **GitHub Pages 주소로 앱을 열고** 서버 주소 칸에 집 서버 주소를 적기
   — 단, HTTPS 페이지에서 HTTP 서버를 부르는 것(혼합 콘텐츠)도 브라우저가 막는다.
   그래서 이 방법만으로는 보통 안 된다.
2. **집 서버에 HTTPS 붙이기** — Cloudflare Tunnel 같은 터널로
   `https://...` 주소를 만들면 카메라와 온라인이 둘 다 된다. 이쪽을 권한다.

터널 없이도 마커 대결 자체는 각자 GitHub Pages 주소에서 카메라로 할 수 있고,
HP는 각자 화면에서만 줄어든다(수동 판정 병행).

## systemd로 켜두기 (선택)

`/etc/systemd/system/home-battle.service`:

```ini
[Unit]
Description=Home Battle AR
After=network.target

[Service]
WorkingDirectory=/home/pi/ar-home-battle/server
ExecStart=/usr/bin/node server.js
Restart=on-failure
User=pi

[Install]
WantedBy=multi-user.target
```

```sh
sudo systemctl enable --now home-battle
```

## API 요약

- `POST /api/rooms` 방 만들기, `POST /api/rooms/:code/join` 들어가기
- `POST /api/rooms/:code/ready|start|hit|rematch|leave`
- `GET /api/rooms/:code/events?token=...` 상태 실시간 수신(SSE)
- `GET /api/health`

방 코드가 곧 입장 열쇠다. 외부에 공개할 서버라면 터널 뒤에 두고,
방 코드를 아는 사람만 들어올 수 있다는 점을 감안할 것.
