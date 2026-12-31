// verify-glowup Playwright 드라이버 (③ 런타임 검증).
// 호출: node check.mjs [--doctor] <baseUrl> <outDir>   (verify.sh 가 호출)
//
// ⚠️ DRAFT: 오프라인 샌드박스에서 작성 — 미실행. 첫 실행에서 셀렉터/ready 신호를 확정해 deliverable 로.
//    @playwright/test 의존은 아직 설치 안 함(초안). 첫 실행 환경에서 추가한다.
//
// 오프라인 격리: 외부 호스트는 전부 가로채 abort(아무것도 안 나감). 로컬 next 서버(127.0.0.1)만 통과.
// 증거는 <out>/<journey>-<ts>/ 에.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const doctorOnly = args.includes('--doctor');
const [BASE, OUT] = args.filter((a) => !a.startsWith('--'));
const ROUTE = '/login'; // admin 로그인 화면(apps/admin/app/login). 인증·백엔드 없이 뜨는 가장 작은 공개 경로.
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

// --- 외부 트래픽 차단 (오프라인 보장) ---
async function installOfflineRouting(context) {
  await context.route('**/*', async (route) => {
    const req = route.request();
    let url;
    try { url = new URL(req.url()); } catch { return route.abort(); }
    // 로컬 앱 자원(next 서버)은 통과
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();
    return route.abort(); // 그 외 모든 외부(GraphQL API·cdn 등) 차단
  });
}

async function waitReady(page, base, log) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await page.goto(base + ROUTE, { waitUntil: 'domcontentloaded', timeout: 5000 });
      if (res && res.status() < 500) { log(`ready after ${i + 1} try (status ${res.status()})`); return true; }
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

async function main() {
  const report = [];
  const rpt = (s) => { console.log(s); report.push(s); };
  let fail = 0;

  const browser = await chromium.launch(); // channel 생략: CI 의 chromium 사용

  // --- doctor: ready 헬스체크만(read-only) ---
  if (doctorOnly) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const ready = await waitReady(page, BASE, (m) => rpt(`  doctor: ${m}`));
    await browser.close();
    if (!ready) { console.log('BLOCKED: 서버가 ready 되지 않음(NOT_READY)'); process.exit(2); }
    console.log('doctor OK (ready)'); process.exit(0);
  }

  // --- journey: 최소 스모크(login 페이지가 뜨고 에러 없음) ---
  // TODO(첫 실행): 아래 ready 경로/assert 를 실제 glowup-crm admin 화면에 맞게 확정.
  for (const vp of VIEWPORTS) {
    const dir = path.join(OUT, `login-${vp.name}-${process.pid}`);
    fs.mkdirSync(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const consoleLines = [], netFail = [];
    ctx.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleLines.push(`[${m.type()}] ${m.text()}`); });
    await installOfflineRouting(ctx);
    const page = await ctx.newPage();
    page.on('requestfailed', (r) => netFail.push(`${r.method()} ${r.url()} — ${r.failure()?.errorText}`));

    rpt(`\n▶ journey: login @ ${vp.name} (${vp.width}x${vp.height})`);
    try {
      const res = await page.goto(BASE + ROUTE, { waitUntil: 'networkidle', timeout: 30000 });
      await page.screenshot({ path: path.join(dir, '01-loaded.png'), fullPage: true });
      const status = res ? res.status() : 0;
      const bodyText = (await page.locator('body').innerText().catch(() => '')) || '';
      const hasError = /Application error|Unhandled Runtime Error|500/.test(bodyText);
      const hasContent = bodyText.trim().length > 20;
      if (status >= 500) { rpt(`  ❌ FAIL status ${status}`); fail++; }
      else if (hasError) { rpt('  ❌ FAIL "Application error" 감지'); fail++; }
      else if (!hasContent) { rpt('  ❌ FAIL 화면 비어 있음(렌더 안 됨)'); fail++; }
      else rpt(`  ✅ PASS (status ${status}, 콘텐츠 렌더됨)`);
    } catch (e) {
      rpt(`  ❌ FAIL 예외: ${e.message}`); fail++;
      await page.screenshot({ path: path.join(dir, 'error.png'), fullPage: true }).catch(() => {});
    }
    fs.writeFileSync(path.join(dir, 'console.log'), consoleLines.join('\n'));
    fs.writeFileSync(path.join(dir, 'network-failed.log'), netFail.join('\n'));
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.txt'), report.join('\n'));
  rpt('\n════════════════════════════════════');
  rpt(fail === 0 ? '🟢 VERIFY PASS — 증거 PNG 를 실제로 열어 확인하라' : `🔴 VERIFY FAIL (${fail}) — report.txt / PNG 확인`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => { console.error('driver 예외:', e); process.exit(1); });
