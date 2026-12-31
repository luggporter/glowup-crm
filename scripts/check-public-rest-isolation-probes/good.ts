// PROBE 픽스처 (clean) — 위반 아님. 공개 층 내부(./)·엔티티·공통 import 는 허용.
// 검사기는 이 파일에서 아무것도 잡지 않아야 한다.
import { PublicService } from './public.service';

export const svc = PublicService;
