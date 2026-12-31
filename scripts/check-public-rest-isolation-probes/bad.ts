// PROBE 픽스처 (검사기가 "진짜 잡는지" 테스트용) — 일부러 규칙 위반.
// check-public-rest-isolation.mjs 를 이 폴더에 돌리면 아래 import 를 잡아 exit 1 해야 한다.
import { GqlAuthGuard } from '../auth/gql-auth.guard';

export const guard = GqlAuthGuard;
