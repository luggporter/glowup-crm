# ADR 0004 — JWT httpOnly 쿠키 + origin 분리

- 상태: 채택
- 날짜: 2026-12-29

## 맥락

관리자 인증이 필요하다. 토큰이 스크립트로 읽히면(예: localStorage) 운영자 HTML이나 XSS가 탈취할 수 있다. 또 공개 폼 페이지(신뢰 불가 HTML 포함)와 관리자 세션은 쿠키 전송 경계가 분리돼야 한다.

## 결정

- 로그인/가입 성공 시 JWT를 **httpOnly 쿠키**(`token`)로 내려준다. 자바스크립트가 읽을 수 없다. `secure`는 `COOKIE_SECURE` env로 제어(운영 https에서 true).
- 서버는 쿠키에서 JWT를 추출하는 passport-jwt 전략으로 검증한다.
- 관리자 대시보드(`:3000`)와 API(`:4000`)는 **다른 origin**으로 운영한다. CORS는 `ADMIN_ORIGIN`만 `credentials: true`로 허용한다.
- 비밀번호는 bcrypt 해시로만 저장한다.

## 대안

- 토큰을 응답 바디로 주고 프론트가 보관 — 스크립트 접근 가능 → 탈취 위험. 기각.
- 관리자·공개를 같은 origin에 — 운영자 HTML이 뜨는 페이지와 관리자 쿠키가 같은 origin을 공유하게 되어 격리가 약해진다. 기각.

## 결과

- 운영자 HTML이 `fetch('/graphql')`를 시도해도, 그 코드는 공개 폼 origin(+ sandbox opaque origin)에서 실행되므로 관리자 쿠키가 실리지 않는다. 자격증명이 애초에 도달 불가.
- 로컬에선 admin·api가 둘 다 `localhost`라 SameSite=Lax 쿠키가 교차 포트 fetch에 실려 동작한다. 운영에서 도메인을 완전히 분리하면 `SameSite=None; Secure`가 필요하다(배포 시 과제, 여기선 범위 밖).
- e2e가 쿠키 없는 `me` 조회가 거부됨을 검증한다.
