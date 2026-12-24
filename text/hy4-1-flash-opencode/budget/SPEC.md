# 가계부 웹앱

외부 패키지 없이 Node.js 내장 모듈만 사용한다 (ES modules).

## 파일
- `src/store.js`: JSON 파일 저장소. `src/server.js`: `createServer({ dataFile })`를 export하고, 직접 실행하면 `127.0.0.1`의 `PORT`(기본 4310)에서 연다. 데이터 파일은 `DATA_FILE`(기본 `data/entries.json`).
- `public/index.html`, `public/style.css`, `public/app.js`: 화면
- `test/*.test.js`: `node --test`로 실행되는 테스트. 임시 폴더를 쓴다.
- `package.json`: `start`, `test` 스크립트

## 데이터
`{ id, date: "YYYY-MM-DD", type: "income"|"expense", category, amount, memo }`

## API
- `GET /api/entries?month=YYYY-MM`: 해당 월 내역 배열, 날짜 내림차순. month가 없으면 전체.
- `POST /api/entries`: 추가하고 201과 만든 항목을 반환.
- `PUT /api/entries/:id`: 전체 수정, 200. 없으면 404.
- `DELETE /api/entries/:id`: 204. 없으면 404.
- `GET /api/summary?month=YYYY-MM`: `{ income, expense, balance, byCategory }`. byCategory는 지출만 `{ 카테고리: 합계 }`.
- 검증 실패는 400과 `{ error }`. amount는 양의 정수만, date는 실제로 존재하는 날짜만(2026-02-30은 거부), category는 공백이 아닌 문자열, memo는 생략하면 "". 깨진 JSON도 400.
- 동시에 여러 POST가 와도 항목이 사라지지 않아야 하고, 서버를 다시 켜도 데이터가 남아야 한다.
- 정적 파일 경로 탈출(`..`, `%2e%2e`)을 막는다.

## 화면
한국어. 월 이동, 수입·지출·잔액 카드, 카테고리별 지출 막대, 입력 폼, 내역 목록(수정·삭제). 금액은 천 단위 쉼표와 "원". 사용자 입력은 HTML로 해석되지 않게 표시한다. 휴대폰 너비에서도 가로 스크롤이 없어야 한다.
