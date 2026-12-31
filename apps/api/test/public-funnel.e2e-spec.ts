import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const OP_HTML = `
  <section><h1>무료 체험</h1></section>
  <script>window.STOLEN=document.cookie</script>
  <button onclick="alert(1)">x</button>
`;
const SLUG = 'pub-slug';

describe('공개 REST 퍼널 + 렌더 보안 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;
  let igToken: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'pub@test.com', 'password123');

    const tpl = await gql(
      app,
      `mutation($i: CreateTemplateInput!){ createTemplate(input:$i){ id } }`,
      { i: { name: 't', rawHtml: OP_HTML } },
      cookie,
    );
    const templateId = (tpl.data?.createTemplate as { id: string }).id;

    const camp = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
      { i: { name: '겨울 캠페인', templateId } },
      cookie,
    );
    campaignId = (camp.data?.createCampaign as { id: string }).id;

    await gql(
      app,
      `mutation($i: CreateFormInput!){ createForm(input:$i){ id } }`,
      {
        i: {
          campaignId,
          publicSlug: SLUG,
          fields: [
            { key: 'email', label: '이메일', type: 'email', required: true },
            { key: 'name', label: '이름', type: 'text', required: true },
          ],
        },
      },
      cookie,
    );

    const links = await gql(
      app,
      `mutation($c: ID!){ generateLinks(campaignId:$c){ channel token } }`,
      { c: campaignId },
      cookie,
    );
    const arr = links.data?.generateLinks as Array<{
      channel: string;
      token: string;
    }>;
    igToken = arr.find((l) => l.channel === 'instagram')!.token;
  });

  afterAll(async () => {
    await app.close();
  });

  async function goLive() {
    await gql(
      app,
      `mutation($i: UpdateCampaignStatusInput!){ updateCampaignStatus(input:$i){ status } }`,
      { i: { id: campaignId, status: 'live' } },
      cookie,
    );
  }

  describe('라이브 게이트 (draft/closed는 비공개)', () => {
    it('draft 캠페인 공개 폼 조회 → 404', async () => {
      await request(app.getHttpServer())
        .get(`/public/forms/${SLUG}`)
        .expect(404);
    });

    it('draft 캠페인 폼 페이지(/f/:slug) → 404', async () => {
      await request(app.getHttpServer()).get(`/f/${SLUG}`).expect(404);
    });
  });

  describe('공개 조회/방문/제출 (인증 Guard 없음)', () => {
    it('live 전환 후 인증 없이 공개 폼 정의 조회 → 200', async () => {
      await goLive();
      const res = await request(app.getHttpServer())
        .get(`/public/forms/${SLUG}`)
        .expect(200);
      expect(res.body.campaignName).toBe('겨울 캠페인');
      expect(res.body.fields).toHaveLength(2);
    });

    it('존재하지 않는 slug → 404', async () => {
      await request(app.getHttpServer())
        .get('/public/forms/no-such-slug')
        .expect(404);
    });

    it('instagram 토큰 방문 비콘 → 채널 instagram 귀속', async () => {
      const res = await request(app.getHttpServer())
        .post(`/public/forms/${SLUG}/visit`)
        .send({ token: igToken, visitorId: 'v-ig' })
        .expect(201);
      expect(res.body.channel).toBe('instagram');
      expect(res.body.visitorId).toBe('v-ig');
    });

    it('instagram 방문자 제출 → CRM 저장, 채널 instagram', async () => {
      const res = await request(app.getHttpServer())
        .post(`/public/forms/${SLUG}/submit`)
        .send({
          token: igToken,
          visitorId: 'v-ig',
          data: { email: 'lead@test.com', name: '홍길동' },
        })
        .expect(201);
      expect(res.body.channel).toBe('instagram');
      expect(res.body.submissionId).toBeDefined();
    });

    it('토큰 없는 직접 유입 방문+제출 → 채널 direct', async () => {
      const visit = await request(app.getHttpServer())
        .post(`/public/forms/${SLUG}/visit`)
        .send({ visitorId: 'v-direct' })
        .expect(201);
      expect(visit.body.channel).toBe('direct');

      const submit = await request(app.getHttpServer())
        .post(`/public/forms/${SLUG}/submit`)
        .send({
          visitorId: 'v-direct',
          data: { email: 'd@test.com', name: '임꺽정' },
        })
        .expect(201);
      expect(submit.body.channel).toBe('direct');
    });

    it('필수 항목 누락 제출 → 400', async () => {
      const res = await request(app.getHttpServer())
        .post(`/public/forms/${SLUG}/submit`)
        .send({ visitorId: 'v-bad', data: {} })
        .expect(400);
      expect(res.body.message).toContain('필수 항목 누락');
    });
  });

  describe('관리자 성과 집계', () => {
    it('방문/방문자/신청/전환율 + 채널별 분해', async () => {
      const res = await gql(
        app,
        `query($c: ID!){ campaignStats(campaignId:$c){ visits visitors submissions conversionRate byChannel{ channel visits visitors submissions } } }`,
        { c: campaignId },
        cookie,
      );
      const s = res.data?.campaignStats as {
        visits: number;
        visitors: number;
        submissions: number;
        conversionRate: number;
        byChannel: Array<{ channel: string; submissions: number }>;
      };
      expect(s.visits).toBe(2);
      expect(s.visitors).toBe(2);
      expect(s.submissions).toBe(2);
      expect(s.conversionRate).toBe(1);
      expect(s.byChannel.map((c) => c.channel).sort()).toEqual([
        'direct',
        'instagram',
      ]);
    });
  });

  describe('폼 페이지 렌더 보안', () => {
    it('/f/:slug → iframe sandbox + 운영자 스크립트 차단 + 보안 헤더', async () => {
      const res = await request(app.getHttpServer())
        .get(`/f/${SLUG}`)
        .expect(200);
      expect(res.headers['content-type']).toContain('text/html');
      expect(res.headers['x-content-type-options']).toBe('nosniff');

      const csp = res.headers['content-security-policy'];
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("connect-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toMatch(/script-src 'self' 'nonce-/);
      expect(res.headers['x-frame-options']).toBe('DENY');

      const html = res.text;
      expect(html).toMatch(/<iframe sandbox[ >]/);
      expect(html).toMatch(/<script nonce="/);
      expect(html).not.toContain('allow-scripts');
      expect(html).not.toContain('allow-same-origin');
      expect(html).not.toContain('STOLEN');
      expect(html).not.toContain('onclick');
    });
  });
});
