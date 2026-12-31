# verify-glowup 기능 맵

각 기능: 무엇 / 어떻게 도달 / 어떻게 drive / 관찰 가능한 end state(이게 증명이다).
journey 는 이 맵의 진입점을 타야 한다. 앱이 바뀌면 이 맵과 `check.mjs` 를 같은 PR 에서 갱신.

## login (현재 journey — 최소 스모크, 실행 검증됨)
- **무엇**: 관리자 로그인 화면. 인증·백엔드 없이 뜨는 가장 작은 공개 경로.
- **도달**: `/login` (apps/admin/app/login/page.tsx — 'use client' 페이지. 폼 제출 전까지 API 무접촉).
- **drive**: `page.goto('/login')`, 1440·390 두 뷰포트.
- **end state**: 5xx 아님 + "Application error" 부재 + 콘텐츠 렌더됨. (증거 PNG 를 눈으로 확인.)

## (TODO) 캠페인 대시보드 — 후속 journey
- **무엇**: 로그인 후 캠페인 목록/상세(apps/admin/app/page.tsx·campaigns/).
- **필요**: API(@glowup/api) + MySQL + auth 세션. 현재 환경엔 DB 없음 → 나중에.
- **도달**: `/` · `/campaigns/[id]` (useRequireAuth 가드 → 미인증 시 `/login` 리다이렉트. 세션 위조 필요).
- **drive**: API 를 띄우고 로그인 뮤테이션으로 세션 쿠키 획득 후 대시보드 렌더 확인.
- **end state**: 캠페인 카드 목록 렌더 + "Application error" 부재. (가능하면 특정 캠페인 제목 문자열 assert.)
