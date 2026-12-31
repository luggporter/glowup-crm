// 커스텀 규칙 (역피라미드 ② — glowup 왕관보석): 공개 REST 층 격리.
// apps/api/src/public/ (운영자 비인증 공개 표면) 은 admin GraphQL 층·auth 가드를 import 하면 안 된다.
// 공개 표면이 관리자 자격증명/API 에 섞이면 경계가 무너진다. import 만 본다.
//
// 사용:
//   node scripts/check-public-rest-isolation.mjs          # 추적된 src/public/**/*.ts 스캔 → 위반 시 exit 1
//   node scripts/check-public-rest-isolation.mjs <dir>    # probe: 그 폴더만 스캔(검사기 자가검증용)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SELF = 'check-public-rest-isolation';
const PROBES = '-probes/';
// 모든 import 형태에서 모듈 지정자를 뽑는다: static(`import … from '…'`, 여러 줄 포함),
// dynamic(`import('…')`), side-effect(`import '…'`). [\s\S]*? 로 formatter 가 감싼 다줄도 한 선언으로 잡는다.
const SPEC = [
  /\bimport\b[\s\S]*?\bfrom\s*['"]([^'"]+)['"]/g, // static
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // dynamic
  /\bimport\s+['"]([^'"]+)['"]/g, // side-effect
];
// 지정자 매칭: relative(`../admin`)든 baseUrl(`src/admin/…`)든 admin/auth 가드 접근을 다 잡는다.
// (^|/)admin/ : 경로 중간/선두의 admin 디렉터리.  /admin$ : admin 으로 끝나는 지정자.
const BANNED = [/(^|\/)admin\//, /\/admin$/, /auth\/gql-auth\.guard/];
const BANNED_SYMBOL = /\b(GqlAuthGuard|CurrentOperator)\b/;

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.ts')) out.push(p);
  }
  return out;
}

const probeDir = process.argv[2];
const files = probeDir
  ? walk(probeDir)
  : // -z: NUL 구분 → 한글 등 비-ASCII 경로를 git 이 따옴표로 감싸 버리지 않게(필터에서 조용히 누락 방지)
    execSync('git ls-files -z apps/api/src/public', { encoding: 'utf8' })
      .split('\0')
      .filter(
        (f) =>
          f && f.endsWith('.ts') && !f.includes(SELF) && !f.includes(PROBES),
      );

const violations = [];
for (const f of files) {
  let txt;
  try {
    txt = fs.readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  for (const rx of SPEC) {
    for (const m of txt.matchAll(rx)) {
      const spec = m[1];
      if (BANNED.some((re) => re.test(spec)))
        violations.push(`${f}: ${spec}`);
    }
  }
  if (BANNED_SYMBOL.test(txt)) violations.push(`${f}: (symbol) admin/auth`);
}

if (violations.length) {
  console.error(
    '❌ [public-isolation] 공개 REST 층(src/public/)이 admin/auth 를 import:',
  );
  violations.forEach((v) => console.error('  ' + v));
  console.error(
    '  → 공개 표면은 admin GraphQL·auth 가드와 분리하라. 공통 로직은 common/ 으로 추출.',
  );
  process.exit(1);
}
console.log(`✅ [public-isolation] 통과 (스캔 ${files.length}파일)`);
process.exit(0);
