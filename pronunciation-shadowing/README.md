# US vs UK 발음 섀도잉

100% 브라우저 로컬 동작. 백엔드·API 키 없음.

## 구조
- `index.html` 화면, `styles.css` 반응형(데스크톱 2열, 아이패드·휴대폰 1열, 큰 터치 타깃)
- `logic.js` 순수 로직(WPM, LCS 단어 Diff, 함정 단어 태그, 저장값 정제) — Node 테스트 가능
- `data.js` 문장 뱅크(리뷰 7·스탠드업 7·함정 7) + US/UK 함정 단어 20개(IPA·설명)
- `app.js` TTS/녹음/파형·피치/STT/기록 연결

## 기능
- en-US/en-GB 보이스 드롭다운 자동 매칭, 없으면 대체 보이스 + 배너 안내
- 속도 0.6–1.3x, 단어 클릭 A–B 구간 선택, 구간 반복, R 반복
- MediaRecorder 녹음, US/UK/내 녹음 전환(1/2/3), Space 녹음 토글
- Canvas 파형 + 자기상관 피치 윤곽, WPM vs 목표(기본 150) 차이
- SpeechRecognition en-US/en-GB 전환, 원문 Diff 하이라이트, 함정 단어 밑줄
- 커스텀 문장, 시도 기록(날짜·모드·WPM·일치율·메모) localStorage

## 실행
정적 파일이라 GitHub Pages 등 HTTPS에서 열면 됩니다. 로컬은 `python3 -m http.server` 후 `http://localhost:8000`.
마이크·STT는 HTTPS 또는 localhost에서만 동작합니다.

## 브라우저 제약
- Chrome/Edge: en-GB TTS 보이스와 STT 모두 대체로 잘 동작. STT는 네트워크 전송 방식이라 오프라인 불가.
- Safari(iPad/iPhone): TTS 보이스는 기기 설치 음성 의존, SpeechRecognition은 iOS 버전에 따라 제한적/미지원일 수 있음.
- Firefox: STT 미지원이 일반적, TTS 보이스는 OS 의존.
- **한계**: 브라우저 정책상 TTS 원문 오디오를 캡처할 수 없어 파형·피치는 내 녹음만 표시됩니다. 피치는 자기상관 추정이라 대략적인 윤곽용입니다.
