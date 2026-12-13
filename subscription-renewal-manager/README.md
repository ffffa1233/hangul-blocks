# 구독 갱신일 관리 도구

구독 서비스의 다음 갱신일, 주기, 금액, 분류와 메모를 관리하는 작은 웹 도구입니다.

서버와 데이터베이스 없이 브라우저에서만 동작하며, 입력한 데이터는 브라우저의 `localStorage`에 저장됩니다.

## 기능

- 구독 추가, 수정, 삭제
- 매주, 매월, 매년, 직접 입력한 일수 주기 지원
- 다음 갱신일까지 남은 일수(D-day) 표시
- 30일 이내 갱신 개수와 월 환산 비용 요약
- 이름, 분류, 메모 검색
- 갱신 완료 시 다음 주기로 날짜 이동
- JSON 백업 내보내기와 가져오기
- 라이트/다크 모드 자동 대응

## 로컬에서 실행

`index.html` 파일을 브라우저로 열면 바로 사용할 수 있습니다.

로컬 서버로 실행하려면:

```bash
python3 -m http.server 8000
```

그다음 브라우저에서 `http://localhost:8000`을 여세요.

## GitHub Pages로 배포

이 도구는 `hangul-blocks` 저장소의 `subscription-renewal-manager/` 폴더에 있습니다.

저장소의 GitHub Pages가 `main` 브랜치의 `/ (root)`로 배포되고 있다면, Pages 주소 뒤에 `subscription-renewal-manager/`를 붙여 접속하세요.

예: `https://ffffa1233.github.io/hangul-blocks/subscription-renewal-manager/`

## 데이터와 개인정보

- 입력 데이터는 서버로 전송되지 않습니다.
- 데이터는 사용 중인 브라우저와 기기에만 저장됩니다.
- 브라우저 데이터를 삭제하면 목록도 사라질 수 있으므로, 중요한 데이터는 **백업 내보내기**로 JSON 파일을 보관하세요.
- 다른 기기에서는 백업 파일을 가져와 복원할 수 있습니다.

## 파일 구성

- `index.html` — 화면 구조
- `styles.css` — 디자인
- `app.js` — 저장, 날짜 계산, 목록 표시 로직
