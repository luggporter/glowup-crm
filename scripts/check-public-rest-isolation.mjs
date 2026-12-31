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
// 완전한 import 선언을 통째로 매칭한다(여러 줄 포맷 포함). [\s\S]*? 로 import 키워드와
// from-절이 다른 줄에 있어도(formatter 가 감싼 경우) 하나의 선언으로 잡는다.
const IMPORT = /\bimport\b[\s\S]*?\bfrom\s*['"]([^'"]+)['"]/g;
const BANNED = [/\.\.\/admin(\/|'|")/, /auth\/gql-auth\.guard/];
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
  for (const m of txt.matchAll(IMPORT)) {
    const decl = m[0]; // 선언 전체(여러 줄 가능) — 심볼 검사용
    const spec = m[1];
    if (BANNED.some((re) => re.test(`${spec}'`)) || BANNED_SYMBOL.test(decl)) {
      violations.push(`${f}: ${spec}`);
    }
  }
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
