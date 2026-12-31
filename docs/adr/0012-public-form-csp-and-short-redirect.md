# ADR 0012 — 공개 폼 CSP(nonce) + 단축 리다이렉트

- 상태: 채택
- 날짜: 2026-12-29

## 맥락

공개 폼 페이지(`/f/:slug`)는 운영자가 등록한 HTML을 렌더한다. [[0003]]이 sanitize + iframe sandbox로 이중 방어하지만, 외부에 직접 노출되는 페이지이므로 브라우저 레벨 방어선(CSP)을 추가한다. 또한 배포 링크가 폼 슬러그에 직접 묶이면 슬러그가 바뀔 때 뿌린 링크가 깨진다.

## 결정

- 폼 페이지 응답에 **요청별 nonce**를 생성해 `Content-Security-Policy`를 세운다: `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `script-src 'self' 'nonce-…'`, `frame-ancestors 'none'`, `form-action 'self'` 등. 인라인 스크립트는 nonce를 단 것만 실행된다.
- 부가 헤더: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`.
- 이를 위해 폼 페이지는 `@Res()`로 직접 응답을 쓴다(헤더·nonce 주입 필요).
- 배포 링크는 **`/r/:token` 단축 리다이렉트**를 거쳐 `/f/:slug?r=token`으로 302한다. 토큰이 정식 공유 URL이고, 폼 슬러그와 분리된다. 리다이렉트는 캠페인 라이브 게이트([[0006]])를 통과해야 한다(비라이브/미존재 토큰 404).

## 대안

- CSP 없이 sanitize만 — 우회 가능한 공격 표면에 브라우저 방어선이 없음. 다층 방어 원칙에 미흡.
- nonce 없이 `unsafe-inline` — 인라인 스크립트 전체 허용이라 CSP 의미가 약화.
- 링크를 슬러그에 직접 결합 — 슬러그 변경 시 배포 링크 전부 폐기. 토큰 간접화가 운영 유연성 확보.

## 결과

- 공개 페이지가 프레이밍·외부 스크립트·폼 탈취에 강해진다.
- 토큰↔슬러그 분리로 폼을 바꿔도 뿌린 링크가 유지되고, 채널/크리에이터 귀속([[0010]])이 토큰에 안정적으로 묶인다.
