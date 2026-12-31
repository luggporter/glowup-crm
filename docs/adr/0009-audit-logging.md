# ADR 0009 — 민감 행위 감사 로그

- 상태: 채택
- 날짜: 2026-12-29

## 맥락

인증·PII 열람·데이터 삭제 같은 민감 행위는 누가·언제·무엇을 했는지 사후 추적할 수 있어야 한다. 하지만 감사 기록이 본래 요청의 성공을 가로막아선 안 된다(로깅 실패로 로그인이 막히면 안 됨).

## 결정

- `audit_logs` 테이블에 행위를 적재한다. 필드: `operatorId`(없으면 null — 로그인 실패 등), 자유 문자열 `action`, `targetType`/`targetId`, `ipHash`, `meta`(JSON), `createdAt`.
- `action`은 enum이 아니라 자유 문자열로 둔다(LOGIN_SUCCESS/LOGIN_FAILURE/LOGIN_THROTTLED/OPERATOR_REGISTER/LEAD_REVEAL/LEAD_EXPORT …). 새 행위 추가 시 마이그레이션이 불필요.
- IP는 원문이 아니라 `ipHash`만 저장한다([[0005]] 원칙 준수).
- `AuditService.record`는 **에러를 삼킨다**(best-effort). 기록 실패가 본 요청을 깨지 않는다.
- 운영자는 자기 범위의 최근 로그만 조회한다(`auditLogs` 쿼리 → 대시보드 "최근 활동 로그").

## 대안

- action을 enum/별도 테이블로 강제 — 타입 안전하나 행위 추가마다 스키마 변경. 과제 규모에선 자유 문자열이 민첩.
- 기록 실패 시 요청도 실패 — 가용성 저하. 감사는 보조 기능이므로 best-effort가 맞다.

## 결과

- 로그인 실패/스로틀 등 비인증 이벤트도 `operatorId=null`로 남아 공격 탐지에 쓸 수 있다.
- 기록 유실 가능성(best-effort)은 수용. 법적 수준의 무결성 보장이 필요하면 append-only 스토어로 승격해야 한다(현재 범위 밖).
