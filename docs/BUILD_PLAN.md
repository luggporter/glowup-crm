# glowup-crm 빌드 계획 · 진행상태 (세션 핸드오프용)

> 글로우업리즈 "리드마그넷 CRM 운영 시스템" 과제. 제출 기한: 과제 수령 후 3일.
> 목표: 운영자가 HTML 폼 등록 → 캠페인·채널 링크 생성 → 방문/신청 수집 → 채널별 전환 성과 조회, 이 한 바퀴를 실제로 완성.

## 확정 스택
- TypeScript · **NestJS 10** · **TypeORM** · **MySQL 8**(docker)
- 관리자 API = **GraphQL(code-first)** / 공개 API = **얇은 REST(인증 없음)**
- 공개 API 문서 = Swagger(`/docs`), 관리자 = GraphQL 스키마
- 인증 = **JWT(httpOnly 쿠키)**, 관리자 전용
- 프론트 = **Next.js 16**(App Router), **API와 다른 origin**(:3000 vs :4000)
- 저장소 = **pnpm 모노레포**
- 테스트 = Jest + Supertest(성공/실패 흐름)

## 모노레포 구조
```
glowup-crm/
├─ apps/api/     NestJS : 관리자 GraphQL + 공개 REST + 폼 서빙  :4000
├─ apps/admin/   Next.js : 운영자 대시보드                       :3000 (다른 origin)
├─ packages/shared/  공유 타입(미생성, U3에서)
├─ docker-compose.yml  db(3307) · db-test(3308)
└─ .env.example
```

## 데이터 모델 (TypeORM 엔티티, MySQL)
- **Operator** id CHAR(36) PK · email VARCHAR(191) UNIQUE · passwordHash · createdAt
- **HtmlTemplate** id · operatorId FK · name · rawHtml LONGTEXT · safeHtml LONGTEXT · createdAt (운영자가 올린 신뢰불가 HTML, 저장 시 DOMPurify sanitize)
- **Campaign** id · operatorId FK · templateId FK · name · status ENUM(draft|live|closed) · createdAt
- **Form** id · campaignId FK UNIQUE · publicSlug VARCHAR(191) UNIQUE · fields JSON([{key,label,required,type}]) · createdAt
- **DistributionLink** id · campaignId FK · channel ENUM(instagram|x|youtube|threads) · token VARCHAR(191) UNIQUE · createdAt · UNIQUE(campaignId,channel)
- **Visit** id · campaignId FK · linkId FK(nullable) · channel · visitorId · ipHash · userAgent · createdAt
- **Submission** id · campaignId FK · linkId FK(nullable) · channel · visitorId · payload JSON · email · name · phone · createdAt

### 토큰 생애주기 (채널 귀속의 핵심)
링크마다 채널 고유 token(`?r=tok_ig`). 방문 비콘·폼 제출 **양쪽에** token을 실어 보냄 → 서버가 token→channel 해석해 Visit/Submission에 channel 비정규화 저장. 직접유입=channel `direct`, linkId null. 제출 때 token 유실 시 visitorId로 직전 방문 채널 폴백.

### 지표
방문=COUNT(Visit) · 방문자=COUNT(DISTINCT visitorId) · 신청=COUNT(Submission) · 전환율=신청/방문자 · 채널별=GROUP BY channel

## 보안 격리 (ADR 1순위)
- admin(:3000) ↔ api(:4000) origin 분리 → 쿠키 격리
- 운영자 HTML은 `<iframe sandbox>` 안에서만 렌더, safeHtml만 서빙
- 공개 REST는 인증 Guard 없음 → 관리자 GraphQL과 라우팅·권한 완전 분리
- IP는 해시만 저장(ipHash), 원문 저장 금지

## 의도적 제외 범위 (ADR에 기록)
- 실제 AI 모델 연동, 실제 CRM/문자/알림톡/광고 연동, 범용 폼빌더, 결제/계약/상담사
- 운영자 SSO(OAuth) — JWT로 범위 한정
- 심층 행동분석(스크롤/체류/필드이탈) — Visit→Submission 퍼널로 과제 요구 충족. 최대 선택: Visit에 referrer / 전환소요시간 정도만.

## 빌드 유닛 (각 끝에 검증)
- [x] **U1** 모노레포 골격 + api·admin 스캐폴드 + 루트설정 + docker-compose + .env.example → `pnpm -r build` 통과 ✅ (2026-12-29)
- [x] **U2** TypeORM 엔티티 7종 + DataSource + 첫 마이그레이션(Init) → docker MySQL 8 테이블 생성 확인 ✅ (2026-12-29, **dev db 포트 3309**, test db 3308)
- [x] **U3** JWT(httpOnly 쿠키) 인증 + 관리자 GraphQL(code-first) → 빌드 통과 + 부팅 시 schema.gql 생성 + 스모크테스트(register/me(쿠키 유·무)/createTemplate sanitize) 전부 통과 ✅ (2026-12-29)
- [x] **U4** 공개 REST(GET 폼 / POST 방문비콘 / POST 제출, 토큰→채널 귀속) + `/f/:slug` iframe sandbox 서빙 + Swagger `/docs` → 빌드 통과 + 부팅 + E2E 스모크 15종 전부 통과 ✅ (2026-12-29)
- [x] **U5** Next.js 관리자 대시보드(로그인·템플릿업로드·캠페인생성·링크·성과뷰) → `next build` 통과 + 실브라우저 E2E(회원가입→쿠키인증 대시보드→템플릿등록→캠페인생성→상세(상태/폼빌더/성과뷰)) 통과, 콘솔 에러 0 ✅ (2026-12-29)
- [x] **U6** e2e 테스트(성공+실패 흐름) + README(실행·테스트법만) + ADR → `nest build` 통과 + e2e **23/23 통과**(test DB :3308, dropSchema로 격리) ✅ (2026-12-29)

## 디자인 (2026-12-29, 대표 지시 "디자인 신경써" → "Purity를 우리꺼에 맞게 가져와")
- admin 표현 계층을 **Tailwind v4 → Chakra UI v3**로 교체. 최종 룩 = **Purity UI(MIT) 이식**: 틸 액센트(brand=teal, #4FD1C5/#319795), 네이비 그라데이션 피처/히어로 카드(`linear-gradient(81.62deg,#313860,#151928)`), **Roboto**, 15px 소프트 카드(`0 3.5px 5.5px rgba(0,0,0,.02)`), 사이드바 레이아웃, 틸 아이콘 스탯카드. **데이터 계층(Apollo+codegen)·보안·API는 불변.**
- ⚠️ **라이선스**: `~/Desktop/chakra-nextjs-pro-feature-configurator`=**Horizon UI PRO(유료·재배포 금지)**→소스 미복사(식별만). 최종 채택 **Purity UI(github creativetimofficial/purity-ui-dashboard)=MIT**→이식 합법(원본 Chakra v1+CRA라 v3+Next로 포팅). MIT 출처 루트 `NOTICE.md` 명시. Chakra UI 자체도 MIT.
- 추가 의존성: `@chakra-ui/react@^3` `@emotion/react`(next-themes는 라이트 고정이라 제거—하이드레이션 경고 근본해결). 신규 파일: `src/theme.ts`(createSystem 토큰) · `src/components/ui/provider.tsx`(ChakraProvider) · `src/components/AdminShell.tsx`(사이드바+탑바+인증가드). 재작성: `app/layout.tsx`(DM Sans+Provider) · `app/login`(그라데이션 스플릿) · `app/page`(대시보드) · `app/campaigns/[id]`(상세, Suspense 유지). 삭제: `src/lib/ui.tsx`(Tailwind 프리미티브). 검증: `next build` 통과 + 실브라우저(로그인→대시보드→상세 실데이터) 렌더 + 콘솔 에러 0.

## 경쟁 제출물 분석 + 격차 채우기 계획 (2026-12-29, 대표 "부족한거 없이 우리께 더 좋게 만들어")

두 지원자 공개 레포를 읽기전용 분석(복사 아님, scratchpad에 클론: `cand-kim`, `cand-ssingfly`):
- **kimcno3/lead-magnet-crm** (Java21/Spring+React, 백엔드327파일·ADR25·CI/E2E): 강점=**PII 암호화(AES-256-GCM+HMAC+키교체+마스킹/원문분리), 감사로그, 크리에이터 귀속, 로그인throttle+신뢰프록시, 봇제외, 보존/익명화, CSV, 폼 발행스냅샷**. (A/B·히트맵·여정은 **없음**)
- **ssingfly32/glowuprizz-crm** (Java17/Spring, API전용 66파일·ADR16): 강점=프로세스분리·모듈격리·CSP헤더(connect-src self·frame-ancestors none)·리다이렉트 `/r/{token}`·Postman. **sanitize 없음(CSP만), 암호화·감사·크리에이터 없음.**

**우리가 이미 더 나은 점(유지)**: 운영자 HTML **sanitize + iframe sandbox 이중방어**(ssingfly는 CSP만, 1차 필터 없음) · IP는 ipHash만 · Next16/Chakra 모던 UI.

**격차 채우기 유닛(가치순) — 각 끝 빌드+e2e 검증:**
- [x] **U7** ✅ 완료(2026-12-29, e2e 27/27 통과 = 기존23+암호화4). 저장 암호화·마스킹 목록·`leadContact` 원문열람(소유권가드)·마이그레이션 적용·프론트 "원문 보기"·코드젠·env키 전부 반영. 세부: `common/crypto.ts`(AES-256-GCM `v1:iv:ct:tag` + HMAC-SHA256 dedup해시 + 마스킹, 키는 sha256(env|dev기본)) → Submission 엔티티(email/name/phone/payload 평문 제거→ *_enc TEXT + email_hash/phone_hash CHAR64) → 마이그레이션 `AddLeadEncryption` → public.service recordSubmission 암호화저장+정규화 → admin.service listSubmissions **마스킹 반환** + `leadContact(id)` 원문열람 쿼리(가드) → models/resolver + admin 프론트 "원문 보기" → .env.example 키(LEAD_ENC_KEY/LEAD_HMAC_KEY)
- [x] **U8** ✅ 완료(2026-12-29, e2e 30/30). `audit-log.entity`+`common/audit.service`(+clientIp)+`audit.module`, 마이그레이션 `CreateAuditLogs1798600500000`(dev 적용). 기록: LOGIN_SUCCESS/LOGIN_FAILURE(operator_id null)/OPERATOR_REGISTER(auth.resolver), LEAD_REVEAL(admin.service revealLead, ip·targetId 포함). `auditLogs`(운영자 범위) 쿼리+모델, 대시보드 "최근 활동 로그" 패널. CSV 기록(LEAD_EXPORT)은 U12에서 연결.
- [x] **U9** ✅ 완료(2026-12-29, e2e 35/35 = 기존30+크리에이터5). `creators` 엔티티(operatorId·name, FK→operator CASCADE) + `DistributionLink.creatorId` nullable FK(SET NULL)+`idx_link_creator`, UNIQUE `(campaign,channel)`→`(campaign,channel,creator)`. 마이그레이션 `AddCreators1798601000000`(dev 적용). AdminService: `createCreator`/`listCreators`/`createCreatorLink`(멱등)+`generateLinks`는 creatorId=null 공식링크만 관리(IsNull 가드). StatsService `creatorStats`=visits/submissions를 linkId→distribution_links.creator_id LEFT JOIN 집계(직접/공식=null버킷 "공식·직접 유입"). GraphQL: Creator/CreatorStat 모델, creators/creatorStats 쿼리, createCreator/createCreatorLink 뮤테이션. admin 상세페이지: 크리에이터 등록 카드 + 전용링크 발급(크리에이터·채널 선택) + 링크목록에 귀속배지(공식/크리에이터명) + 크리에이터별 성과 테이블. 귀속은 linkId 조인이라 **공개 제출 흐름 불변**.
- [x] **U10** 로그인 throttle(슬라이딩윈도우) + 공개폼 **CSP 헤더**(ssingfly 아이디어 차용) + 리다이렉트 `/r/:token` — 완료(2026-12-29)
  - throttle: `auth/login-throttle.service.ts`(in-process `Map<ip|email, 실패타임스탬프[]>`, 슬라이딩윈도우, env `LOGIN_MAX_ATTEMPTS`기본5·`LOGIN_WINDOW_SECONDS`기본60, 한도초과 429 `retryAfter`). `auth.resolver.login`이 검증 전 `assertAllowed`→초과 시 audit `LOGIN_THROTTLED`, 실패 시 `recordFailure`, 성공 시 `recordSuccess`(초기화). 키=`ip|email` 복합(계정별·IP별 brute-force 차단; IP-wide/분산은 엣지/WAF 몫 — ADR 기록대상). `auth.module` providers 등록.
  - CSP: `render.ts` `buildCsp(nonce)` = `default-src 'self'; base-uri 'none'; object-src 'none'; script-src 'self' 'nonce-..'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; form-action 'self'; frame-src 'self'; frame-ancestors 'none'`. `page.controller` `/f/:slug`는 `@Res()`로 요청별 nonce 생성(`randomBytes(16).base64`)→CSP·`X-Frame-Options: DENY`·기존 nosniff/referrer 헤더 세팅, 인라인 부트스트랩 `<script nonce>`. 샌드박스 iframe(무플래그 opaque)이라 magnet은 스크립트 불가·스타일만.
  - redirect: `page.controller` `GET /r/:token` → `PublicService.resolveRedirect`(token→DistributionLink→Form.publicSlug, live게이트) → 302 `/f/:slug?r=token`. `toLinkModel` url을 `/r/:token`(짧고 slug-독립 공유링크)로 변경. 미존재 토큰·비live는 404.
  - e2e: `test/u10-security.e2e-spec.ts` 6케이스(한도초과차단·정답도차단·성공시초기화·302리다이렉트·미존재404·closed404) + `public-funnel`에 CSP/nonce/X-Frame-Options 단언 추가 + `auth-admin` url 단언 `/r/`로 갱신. **e2e 41/41 통과**(6 스위트).
- [x] **U11** 봇 방문 제외(UA필터, visits.is_bot) + 데이터 보존/익명화(retention) — 완료(2026-12-30)
  - 봇 제외: `common/bot.ts isBotUserAgent`(알려진 봇 정규식만; 빈 UA는 오탐방지로 false). `Visit.isBot` 컬럼(마이그 AddBotFlagAndRetention). `public.service.recordVisit`가 UA로 isBot 저장. `stats.service`의 campaignStats(visitAgg+distinct)·creatorStats(visitAgg)에 `andWhere('v.isBot = false')` → 봇 방문은 성과/전환율 집계 제외(제출은 가치데이터라 미필터).
  - 보존/익명화: `Submission.anonymizedAt` 컬럼. `admin/retention.service.ts anonymizeExpired(operatorId, retentionDays)` = 운영자 소유 캠페인 중 `created_at <= now-N일` & `anonymized_at IS NULL` 제출을 PII컬럼(email/name/phone enc+hash) null·payloadEnc를 암호화된 `{}`로·`anonymized_at=now` UPDATE, audit `LEAD_ANONYMIZE`(count 메타). 멱등(재실행 0건), 운영자 격리(타운영자 0건). 입력 `AnonymizeLeadsInput{retentionDays @Min0 @Max3650}`, 뮤테이션 `anonymizeExpiredLeads: Int`.
  - admin UI: 리드 카드에 "보존기간(일) 익명화 실행" 컨트롤(confirm 게이트)+`anonymizedAt` 배지("익명화됨"), `SubmissionModel.anonymizedAt` 노출. 코드젠 완료.
  - e2e: `test/u11-privacy.e2e-spec.ts` 5케이스(봇제외집계·마스킹+복호화·익명화후원문소멸payload{}·재실행0·운영자격리). **e2e 46/46 통과**(7 스위트). dev 마이그 5종.
- [x] **U12** ✅ 완료(2026-12-29, e2e 50/50). 리드 CSV 내보내기(원문열람 감사연계).
  - API: `AdminService.exportLeadsCsv(operatorId, campaignId, ip)` — getCampaign로 운영자 스코프 검증 → 폼 `fields`(없으면 email/name/phone 폴백) 기반 동적 컬럼 → 제출별 `payloadEnc` 복호화 후 필드값 매핑(익명화 리드는 payload '{}'라 공란) → BOM(`﻿`)+CRLF CSV 문자열. 컬럼=`제출일시|채널|방문자ID|{폼필드 라벨들}|익명화`. `csvCell`로 `"` 이스케이프(`""`). 감사 `LEAD_EXPORT`/targetType `campaign`/meta`{count}` 기록(revealLead의 단건 LEAD_REVEAL과 동일 패턴의 **일괄** 복호화). 리졸버: `@Query exportLeadsCsv(campaignId:ID!):String!`(GqlAuthGuard, clientIp).
  - admin UI: 리드 카드 헤더에 "CSV 내보내기" 버튼(`useLazyQuery` network-only → Blob `text/csv;charset=utf-8` 다운로드 `leads-<id>.csv`), 안내문에 "복호화 전체·감사기록" 명시. 코드젠 완료(스키마 표면 변경).
  - e2e: `test/u12-export.e2e-spec.ts` 4케이스(BOM+헤더+복호화전체+줄수3 / LEAD_EXPORT 감사 meta.count=2 / 운영자격리 errors / 익명화후 PII공란·"Y"행유지). **e2e 50/50 통과**(8 스위트).
- [x] **U13** ✅ 완료(2026-12-29). ADR 7→**15종** 보강 + README 최종 갱신.
  - ADR 추가: `docs/adr/0008`(리드 PII 암호화)·`0009`(감사 로그)·`0010`(크리에이터 귀속)·`0011`(로그인 throttle)·`0012`(공개폼 CSP+단축리다이렉트)·`0013`(봇 집계제외)·`0014`(보존·익명화)·`0015`(리드 CSV 내보내기). 각 맥락/결정/대안/결과 + 상호 참조([[NNNN]]). `docs/adr/README.md` 인덱스 8행 추가.
  - README: 핵심 기능 절 신설(ADR 번호 연결), env 안내에 `LEAD_ENC_KEY`/`LEAD_HMAC_KEY`/`LOGIN_*` 추가, 마이그레이션 5종 명시, 테스트 커버 50케이스/8스위트로 갱신.
- 지속 강점: sanitize+sandbox 이중방어(1위) 유지·강조.

**🎉 격차해소 빌드(U7~U13) 전부 완료.** e2e **50/50** 통과(암호화4+감사3+크리에이터5+U10보안6+U11프라이버시5+U12CSV4+기존23, 8스위트). dev DB 마이그레이션 5종(Init, AddLeadEncryption, CreateAuditLogs, AddCreators, AddBotFlagAndRetention). ADR 15종. 경쟁작(kimcno3·ssingfly) 대비 격차 전부 해소 + 초과(암호화·감사·크리에이터·throttle·CSP·봇·보존·CSV). 남은 작업 없음.
- 코드젠 절차 메모: 모델 변경 후 ①`apps/api` `pnpm build` ②`node dist/main.js` 7초 부팅으로 `src/schema.gql` 재생성 ③`apps/admin` `pnpm codegen`. 마이그레이션은 `pnpm migration:run`(dev). 테스트DB는 synchronize=true라 자동.

## 재개 방법
`glowup-crm/`에서 `pnpm install` 완료. **U1~U6 전부 완료 — 과제 산출물 완성.** docker db(3309)·db-test(3308) 기동됨, Init 마이그레이션 적용됨. 로컬 DB 자격증명: user=`glowup`/pw=`glowup_pw`, db=`glowup_crm`(dev)·`glowup_crm_test`(test), root pw=`root`.
- **U6 결과물(2026-12-29)**: `apps/api/test/` = `setup-env.ts`(Jest setupFiles: AppModule 임포트 전 test DB env 주입 + `DATABASE_SYNCHRONIZE/DROP_SCHEMA=true`) · `e2e-helpers.ts`(buildApp=main.ts와 동일 미들웨어, gql/cookieFrom/registerOperator) · `auth-admin.e2e-spec.ts`(인증·sanitize·CRUD·운영자 격리) · `public-funnel.e2e-spec.ts`(라이브게이트·공개퍼널·채널귀속·성과·iframe렌더보안) · `jest-e2e.json`(setupFiles+timeout). `test:e2e`에 `--runInBand`(dropSchema 직렬). **data-source.ts에 `synchronize`/`dropSchema`를 env 구동으로 노출(기본 false → 운영 무영향)** — 테스트만 켠다. 루트 `README.md`(실행·테스트법) + `docs/adr/0001~0007`(스택·라우팅분리·HTML이중방어·쿠키격리·IP해시·채널귀속/라이브게이트·제외범위).
- **U6 검증**: `nest build` 통과 + `pnpm test:e2e` **23/23 통과**(성공경로 + 실패경로 404/400/409/인증거부 + 보안격리).
- **U5 결과물(2026-12-29)**: `apps/admin/` = `app/login/page.tsx`(로그인·가입 토글) · `app/page.tsx`(대시보드: 템플릿 업로드+목록, 캠페인 생성+목록, 로그아웃) · `app/campaigns/[id]/page.tsx`(상태 draft/live/closed, 폼 빌더(필드 add/remove·slug), 배포링크 생성+복사, 성과 지표카드+채널별 테이블, 리드 테이블) · `src/lib/ui.tsx`(Button/Input/Card/Badge 등 프리미티브) · `src/lib/useAuth.ts`(useRequireAuth=Me network-only로 게이트+/login 리다이렉트, useLogout). GraphQL은 전부 codegen 타입드 도큐먼트(`@/src/gql/graphql`의 `*Document`) + Apollo `@apollo/client/react` 훅. **Apollo v4는 훅을 `@apollo/client/react`에서 import(루트 아님).** 추가설치: `@graphql-typed-document-node/core`(타입 추론 복구). `[id]` 라우트는 Next16 cacheComponents 탓에 `<Suspense>`로 감쌈(useParams 동적훅).
- **U5 쿠키 메모**: admin(:3000)↔api(:4000)은 same-site(localhost)라 SameSite=Lax 쿠키가 교차-origin fetch에도 전송됨 → 로컬 동작. 운영서 도메인 분리 시 SameSite=None;Secure 필요(배포 과제, ADR 기록 대상).
- **U4 결과물(2026-12-29)**: `apps/api/src/public/` = `dto.ts`(VisitBeaconDto·SubmitDto) · `public.service.ts`(loadLive 라이브게이트 + resolveAttribution 토큰→채널, 유실 시 visitor 직전방문 폴백, 없으면 direct + Visit/Submission 기록, ipHash만) · `public.controller.ts`(`@Controller('public')`, **인증 Guard 없음**: GET `forms/:slug`, POST `forms/:slug/visit`, POST `forms/:slug/submit`) · `page.controller.ts`(`GET /f/:slug` HTML) · `render.ts`(buildFormPage: 운영자 safeHtml을 **`<iframe sandbox>` 무플래그=opaque origin**에 srcdoc으로, 실제 폼은 신뢰된 부모에, 비콘/제출 인라인 스크립트) · `public.module.ts`. `common/hash.ts`(hashIp sha256, `IP_HASH_SALT`). Swagger=`main.ts`에 `/docs`(+`/docs-json`), @nestjs/swagger ^7.4.2(Nest10 호환).
- **U4 보안검증**: 운영자 HTML의 `<script>fetch("/graphql")</script>`·`onclick`·중첩 iframe은 sanitize로 제거됨(페이지 내 0건), 남은 장식 HTML도 sandbox opaque origin이라 admin 쿠키/`/graphql` 접근 불가(이중 방어). 공개 라우트는 Guard 미적용으로 관리자 GraphQL과 완전 분리.
- **U4 라이브게이트**: `/f/:slug`·공개 폼/제출은 campaign.status==='live'일 때만. draft/closed/미존재 slug는 404.
- **U3 결과물**: `apps/api/src/` = `common/`(sanitize·token), `auth/`(JWT 쿠키 전략·가드·데코레이터·서비스·리졸버·모듈), `admin/`(models·dto·types·admin.service·stats.service·admin.resolver·module), `app.module`·`main`·`env` 재작성. GraphQL `/graphql`, 스키마는 부팅 시 `apps/api/src/schema.gql` 자동생성.
- **설치됨**: GraphQL(@nestjs/graphql·@nestjs/apollo·@apollo/server·graphql), 인증(@nestjs/jwt·@nestjs/passport·passport·passport-jwt·bcryptjs·cookie-parser), class-validator/transformer, dotenv. **sanitize는 isomorphic-dompurify 대신 `sanitize-html@2.13.1`(CJS 호환; 최신 버전/jsdom 계열은 ESM-only라 CommonJS 런타임에서 require 불가 → 핀 고정).**
- 포트 주의: 호스트 3307은 다른 MySQL 점유 → dev db 3309.
- **U4 할 일**: 공개 REST 컨트롤러(인증 Guard 없음) — GET `/public/forms/:slug`(폼 정의 JSON), 방문 비콘, POST `/public/forms/:slug/submit`(token→channel 귀속, Visit/Submission 기록, ipHash만), 공개 폼 HTML 페이지 `/f/:slug`(safeHtml을 iframe sandbox로 렌더), Swagger `/docs`. 토큰 귀속: DistributionLink.token→channel, 유실 시 visitorId 직전 방문 폴백, 직접유입=direct.
- **프론트 GraphQL codegen 세팅 완료(2026-12-29)**: 클라이언트=**Apollo Client v4 + client-preset**(대표 확정). operation은 `apps/admin/src/graphql/*.graphql`(auth/templates/campaigns/forms/links/submissions/stats)에서 관리, `pnpm --filter @glowup/admin codegen`이 `../api/src/schema.gql` 읽어 `apps/admin/src/gql/`에 타입 생성(cli v5·preset v4로 핀 — v8은 Node22+ 요구, 런타임 Node20). Apollo 주입=`src/lib/apollo-wrapper.tsx`(HttpLink `/graphql`, `credentials:'include'`) → `app/layout.tsx`에서 래핑. **생성물·schema.gql은 gitignore** → 재생성 순서: api부팅(schema.gql 생성)→codegen→admin빌드.

## V1 — 캠페인-중심 IA 재설계 (2026-12-29, 대표 지시)

대표 지시: "유저가 로그인→캠페인 생성(이름)→캠페인 안에서 정보·템플릿 연결→캠페인 전용 대시보드(배포 링크 포함). 왼쪽 패널에 캠페인 메뉴, 하위에 캠페인 제목들(즐겨찾기)."

- **백워드 호환 전략**: `Campaign.templateId`를 제거하지 않고 **nullable**로 → 기존 e2e 전부 유지하면서 "이름만 생성" 가능.
- API: 엔티티 `templateId` nullable + `isFavorite` 추가(마이그 `CampaignFavoriteAndNullableTemplate1798603000000`, dev 적용). `createCampaign(templateId?)` 옵셔널, 신규 `setCampaignTemplate(campaignId,name,rawHtml)`=HTML sanitize+템플릿 생성+캠페인 귀속(교체 가능), `toggleCampaignFavorite(campaignId)`. `listCampaigns` 정렬 `isFavorite DESC, createdAt DESC`. CampaignModel에 `isFavorite`·nullable `templateId`. 코드젠 완료.
- admin: **사이드바**(AdminShell) "캠페인" 섹션=캠페인 목록 링크(즐겨찾기★ 표시, 활성 하이라이트)+"＋". **홈**=이름만으로 캠페인 생성→생성 즉시 `/campaigns/{id}` 이동, 캠페인 카드(★토글·HTML미연결 배지). **캠페인 상세**="랜딩 HTML" 카드(인라인 등록/교체, 연결됨 배지)+헤더 즐겨찾기★.
- e2e: `test/v1-campaign-flow.e2e-spec.ts` 4케이스(템플릿없이 생성·HTML연결 templateId채움·즐겨찾기 토글후 목록 우선정렬·운영자 격리). **e2e 54/54(9스위트)**. dev 마이그 6종. 라이브 API/대시보드 검증 완료.

## V2 — 리드 익명화/보존 기능 완전 제거 (2026-12-30, 대표 결정 "저게 꼭 필요해?" → 완전 제거)

과제 필수가 아니고 리드 카드 UX 군더더기라 대표가 완전 제거 선택. **봇 집계제외(U11 일부)는 유지**, 익명화/보존만 제거:
- 백엔드: `retention.service.ts` 삭제, admin.module/resolver/dto(AnonymizeLeadsInput·Int/IsInt/Min/Max)/models/types/admin.service(listSubmissions·exportLeadsCsv '익명화'컬럼)에서 익명화 제거. `Submission.anonymizedAt` 컬럼 제거 + 마이그 `DropSubmissionAnonymizedAt1798700000000`(dev 적용). `anonymizeExpiredLeads` 뮤테이션·`LEAD_ANONYMIZE` 감사액션 제거.
- 프론트: campaigns/[id] 익명화 컨트롤·onAnonymize·retentionDays·LeadRow '익명화됨' 배지·import 제거, 홈 AUDIT_LABEL에서 LEAD_ANONYMIZE 제거. submissions.graphql anonymizedAt·AnonymizeExpiredLeads 제거→코드젠.
- 문서: ADR `0014-data-retention-anonymization.md` 삭제+인덱스 행 제거, 0009(action 목록)·0015(CSV 익명화 컬럼) 정리, README 핵심기능·커버 갱신(ADR 14종).
- **e2e 50/50(9스위트)** — u11은 봇제외+마스킹/복호화만, u12는 익명화 케이스 제거. dev 마이그 7종. 라이브 검증(뮤테이션 거부·Submission.anonymizedAt 없음) 완료.

## V3 — API 탐색기 개선 (2026-12-30, 대표 요청)

- **/graphql**: 구형 graphql-playground → **임베디드 Apollo Sandbox**(러니에서 쓰는 Studio Explorer와 동일 UX). `app.module.ts` GraphQLModule에 `playground: false` + `ApolloServerPluginLandingPageLocalDefault({ embed: true, footer: false })`(`@apollo/server/plugin/landingPage/default`). 동일 오리진이라 CORS 추가·graphRef 불요. 라이브 확인: `/graphql` HTML에 `embeddable-sandbox` CDN 로드.
- **/docs(Swagger)**: slug 등 파라미터 input이 "Try it out" 선클릭 없이 바로 입력되게 `SwaggerModule.setup` 옵션에 `tryItOutEnabled: true`(+`persistAuthorization`·`displayRequestDuration`). main.ts.
- 빌드·e2e 50/50 유지(랜딩 플러그인은 GET /graphql HTML만 바꿈, POST 쿼리 불변).

## V4 — 과제 정합성 보완 ①②: HTML 필드 파싱 + .html 업로드 (2026-12-31)

코덱스/대표 지적: "등록 HTML을 이용해 폼을 만든다"와 단절돼 있었음. 보완:
- **① HTML 필드 추출**: `common/extract-fields.ts`(htmlparser2@9 CJS) — `<input>`/`<textarea>`의 name·type·required·라벨(label[for]>감싼label>placeholder>aria>key) 파싱, submit/hidden/file/password/checkbox/radio 제외, type은 text/email/tel/textarea 매핑. `@Query extractFormFields(rawHtml):[FormField]`(관리자). 보안경계 불변 — 추출은 제안값, 실제 폼은 신뢰 필드로 createForm.
- **② .html 업로드**: 랜딩HTML 카드에 `<input type=file accept=.html>` → FileReader로 textarea 채움. "HTML 연결" 시 폼 없으면 extractFormFields 호출→폼 빌더 자동 채움+녹색 안내.
- ADR `0016-html-form-field-extraction.md`(인덱스 등록, ADR 15종). e2e `html-field-extract.e2e-spec.ts` 3케이스. **e2e 54/54(11스위트)**, 라이브 검증(for= 라벨·submit 제외) 완료. dev API htmlparser2@12→@9 다운그레이드(ESM require 이슈).
- 남은 제출 작업(코덱스 ③④): README "실행+테스트만"으로 축소, git 저장소 구성, sanitize `<style>` 검토, 공개폼 빨간표시 정리. 브라우저E2E는 과잉이라 제외.
