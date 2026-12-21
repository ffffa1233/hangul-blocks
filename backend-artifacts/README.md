# backend 종류에 따른 산출물 차이

`build.sh --soc --backend --os` 3축 빌드에서, backend(`native` / `autosar`) 선택에 따라
산출물이 어떻게 달라지는지 설명하는 기술 문서 웹페이지입니다.

- `index.html` — 문서 본문 (한국어)
- `styles.css` — 문서 스타일

## 다루는 내용

1. 개요 — 3축이 각각 무엇을 정하는지
2. 빌드 흐름 — build.sh → CMake configure(aggregator, `project()` 하나) → 소스 선택 → manifest 변환 → 링킹 → 산출물
3. backend별 산출물 비교표
4. Manifest 변환 — 원본 하나를 native 형식 / autosar 형식으로 변환
5. 라이브러리 선택과 링킹 — native는 자체 빌드, autosar는 네이티브 소스를 선택하지 않고 autosar-sdk lib 링킹
6. Aggregator와 `project()` 하나인 이유, 조합 폭발 방지
7. 산출물 디렉터리 예시 트리
8. 자주 헷갈리는 점 · 체크리스트

파일 이름·경로·명령 중 "예시" 표시가 붙은 것은 설명용 가상 예시입니다.
실제 프로젝트의 이름·경로와 다를 수 있습니다.

좌측 목차의 backend 강조 토글(native / autosar / 둘 다)로 비교표와
디렉터리 트리의 해당 쪽을 강조할 수 있습니다. 선택은 브라우저에 저장됩니다.
