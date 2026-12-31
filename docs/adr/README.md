# 아키텍처 결정 기록 (ADR)

이 프로젝트의 중요한 설계 결정과 그 배경·대안·결과를 기록한다. 각 ADR은 결정 시점의 맥락을 담으며, 바뀌면 새 ADR로 대체(supersede)한다.

| # | 제목 | 상태 |
|---|------|------|
| [0001](0001-monorepo-stack.md) | 모노레포 + 스택(NestJS·TypeORM·MySQL, GraphQL+REST) | 채택 |
| [0002](0002-admin-graphql-public-rest-split.md) | 관리자 GraphQL과 공개 REST 라우팅 분리 | 채택 |
| [0003](0003-operator-html-double-defense.md) | 운영자 HTML 이중 방어(sanitize + iframe sandbox) | 채택 |
| [0004](0004-jwt-httponly-cookie-origin-isolation.md) | JWT httpOnly 쿠키 + origin 분리 | 채택 |
| [0005](0005-ip-hash-only.md) | 방문자 IP는 해시만 저장 | 채택 |
| [0006](0006-channel-attribution-and-live-gate.md) | 채널 귀속 모델 + 라이브 게이트 | 채택 |
| [0007](0007-out-of-scope.md) | 의도적 제외 범위 | 채택 |
| [0008](0008-lead-pii-encryption.md) | 리드 PII 저장 암호화 + 조회 마스킹 | 채택 |
| [0009](0009-audit-logging.md) | 민감 행위 감사 로그 | 채택 |
| [0010](0010-creator-attribution.md) | 크리에이터 귀속(링크 파생) | 채택 |
| [0011](0011-login-throttle.md) | 로그인 시도 제한(throttle) | 채택 |
| [0012](0012-public-form-csp-and-short-redirect.md) | 공개 폼 CSP(nonce) + 단축 리다이렉트 | 채택 |
| [0013](0013-bot-visit-exclusion.md) | 봇 방문 성과 집계 제외 | 채택 |
| [0015](0015-lead-csv-export.md) | 리드 CSV 내보내기(일괄 복호화 + 감사) | 채택 |
| [0016](0016-html-form-field-extraction.md) | 등록 HTML에서 신청 폼 필드 추출 | 채택 |
| [0017](0017-inverse-pyramid-verification.md) | 역피라미드 검증 시스템(AI 슬롭을 구조적으로 차단) | 채택 |
