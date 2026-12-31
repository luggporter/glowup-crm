// PROBE 픽스처 (formatter 가 감싼 여러 줄 import) — 일부러 규칙 위반.
// import 키워드와 from-절이 다른 줄에 있어 line-by-line 매칭은 놓친다. 선언 전체 파싱은 잡아야 한다.
import {
  GqlAuthGuard,
} from '../auth/gql-auth.guard';

export const guard = GqlAuthGuard;
