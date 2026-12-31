// PROBE 픽스처 (dynamic import) — 일부러 규칙 위반.
// 동적 import('…') 는 from-절이 없어 static 매칭이 놓친다. 잡아야 한다.
export async function load() {
  const m = await import('../admin/admin.service');
  return m;
}
