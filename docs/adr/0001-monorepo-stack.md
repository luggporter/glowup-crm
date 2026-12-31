# ADR 0001 — 모노레포 + 스택(NestJS·TypeORM·MySQL, GraphQL+REST)

- 상태: 채택
- 날짜: 2026-12-29

## 맥락

과제는 운영자용 관리자 기능과 방문자용 공개 폼을 모두 요구한다. RDB가 필수다. 관리자 화면은 복잡한 조회(캠페인·폼·링크·성과)를, 공개 폼은 단순하고 빠른 수집 엔드포인트를 쓴다. 한 저장소에서 타입을 공유하며 두 앱을 함께 돌리고 싶다.

## 결정

- pnpm 모노레포. `apps/api`(NestJS 10) + `apps/admin`(Next.js 16).
- ORM은 TypeORM, DB는 MySQL 8(docker). RDB 필수 요건을 충족하고 마이그레이션으로 스키마를 버전 관리한다.
- 관리자 API는 code-first GraphQL. 가변적이고 중첩된 조회를 한 엔드포인트에서 유연하게 처리하고, SDL(`schema.gql`)을 대시보드 코드젠의 타입 원천으로 쓴다.
- 공개 API는 얇은 REST. 이유는 ADR 0002.

## 대안

- 단일 앱(서버 렌더 관리자) — 공개/관리자 origin 분리(ADR 0004)와 상충.
- Prisma — 충분히 가능하나, NestJS와의 1급 통합·마이그레이션·QueryBuilder 집계(성과 지표)에서 TypeORM이 손에 익어 채택.
- 전부 REST 또는 전부 GraphQL — 관리자·공개의 요구가 서로 달라 혼합이 더 단순(ADR 0002).

## 결과

- 두 앱이 하나의 스키마 타입을 공유한다. 대시보드는 `schema.gql`을 읽어 타입드 도큐먼트를 생성한다.
- 런타임이 Node 20이라 일부 패키지를 CJS 호환 버전으로 고정했다(예: `sanitize-html` 2.13.1).
- GraphQL 스키마와 코드젠 산출물은 빌드 산물이라 gitignore. 재생성 순서: API 부팅 → codegen → admin 빌드.
