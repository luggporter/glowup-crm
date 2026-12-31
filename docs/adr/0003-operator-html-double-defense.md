# ADR 0003 — 운영자 HTML 이중 방어(sanitize + iframe sandbox)

- 상태: 채택
- 날짜: 2026-12-29

## 맥락

운영자가 올리는 리드마그넷 HTML은 신뢰할 수 없다(AI 생성이거나 붙여넣기). 이 HTML은 방문자의 브라우저에서 공개 폼 페이지(`/f/:slug`)에 렌더된다. 악성/실수 스크립트가 방문자 세션을 노리거나, 같은 페이지의 실제 폼·관리자 자원에 간섭하면 안 된다.

## 결정

두 겹으로 막는다. 한 겹이 뚫려도 다른 겹이 남는다.

1. **저장 시 sanitize** — 템플릿 저장 시 `sanitize-html`로 `rawHtml`을 정화해 `safeHtml`을 따로 보관한다. `<script>`·이벤트 핸들러(`onclick` 등)·중첩 `<iframe>` 등은 제거된다. 원문 `rawHtml`도 보관하지만 서빙하지 않는다.
2. **서빙 시 iframe sandbox** — `safeHtml`은 페이지에 직접 펴지 않고 `<iframe sandbox srcdoc="...">`에 넣는다. `sandbox`에 allow 플래그를 **하나도** 주지 않아 opaque origin + 스크립트 비활성이 된다. 실제 폼과 수집 스크립트는 iframe 바깥(신뢰된 부모)에 둔다.

## 대안

- sanitize만 — 라이브러리 설정 실수나 신종 우회가 생기면 바로 뚫린다. 단일 방어는 약하다.
- sandbox만(정화 없이) — 플래그 실수 한 번이면 노출. 또 DB에 위험 원문이 그대로 서빙 대기 상태로 남는다.
- CSP 헤더만 — 보조 수단으론 좋지만 인라인/주입을 iframe만큼 깔끔히 격리하진 못한다.

## 결과

- 운영자 HTML은 자신만의 opaque origin 안에 갇힌다. 방문자 쿠키·부모 DOM·`/graphql`에 닿을 수 없다.
- e2e가 ① 저장된 `safeHtml`에 script/onclick/iframe이 없고 ② `/f/:slug` 응답의 iframe이 `sandbox`이며 allow 플래그가 없음을 검증한다.
- 트레이드오프: 운영자 HTML은 자바스크립트 상호작용을 가질 수 없다. 리드마그넷 소개 콘텐츠엔 충분하다.
