// PROBE 픽스처 (baseUrl 비상대 import) — 일부러 규칙 위반.
// tsconfig baseUrl:'./' 라 'src/admin/…' 도 유효 import. 상대경로만 보면 놓친다. 잡아야 한다.
import { AdminService } from 'src/admin/admin.service';

export const svc = AdminService;
