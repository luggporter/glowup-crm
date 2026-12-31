// PROBE 픽스처 (검사기가 "진짜 잡는지" 테스트용) — 일부러 규칙 위반.
// check-no-public-secrets.mjs 를 이 폴더에 돌리면 아래 줄을 잡아 exit 1 해야 한다.
// allowlist 에 없는 신규 NEXT_PUBLIC_ 비밀 변수 = 위반.
export const leaked = process.env.NEXT_PUBLIC_API_TOKEN;
export const leaked2 = process.env.NEXT_PUBLIC_DB_PASSWORD;
