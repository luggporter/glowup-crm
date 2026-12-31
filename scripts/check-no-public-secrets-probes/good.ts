// PROBE 픽스처 (clean) — 위반 아님. 공개 URL/키는 NEXT_PUBLIC_ 이어도 허용(비밀 접미사 아님).
// 검사기는 이 파일에서 아무것도 잡지 않아야 한다.
export const api = process.env.NEXT_PUBLIC_API_URL;
export const base = process.env.NEXT_PUBLIC_BASE_PATH;
