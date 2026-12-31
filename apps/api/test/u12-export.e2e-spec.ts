import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'u12-slug';
const HUMAN_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

describe('U12 리드 CSV 내보내기 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'u12@test.com', 'password123');

    const tpl = await gql(
      app,
      `mutation($i: CreateTemplateInput!){ createTemplate(input:$i){ id } }`,
      { i: { name: 't', rawHtml: '<section>hi</section>' } },
      cookie,
    );
    const templateId = (tpl.data?.createTemplate as { id: string }).id;
    const camp = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
      { i: { name: 'U12 캠페인', templateId } },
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
            { key: 'phone', label: '연락처', type: 'tel', required: false },
          ],
        },
      },
      cookie,
    );
    await gql(
      app,
      `mutation($i: UpdateCampaignStatusInput!){ updateCampaignStatus(input:$i){ status } }`,
      { i: { id: campaignId, status: 'live' } },
      cookie,
    );
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .set('User-Agent', HUMAN_UA)
      .send({
        visitorId: 'v-1',
        data: {
          email: 'lead1@test.com',
          name: '김하나',
          phone: '010-1111-2222',
        },
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .set('User-Agent', HUMAN_UA)
      .send({
        visitorId: 'v-2',
        data: {
          email: 'lead2@test.com',
          name: '이두리',
          phone: '010-3333-4444',
        },
      })
      .expect(201);
  });

  afterAll(async () => {
    await app.close();
  });

  it('BOM·헤더·복호화된 전체 리드가 CSV에 포함된다', async () => {
    const res = await gql(
      app,
      `query($c: ID!){ exportLeadsCsv(campaignId:$c) }`,
      { c: campaignId },
      cookie,
    );
    const csv = res.data?.exportLeadsCsv as string;
    expect(typeof csv).toBe('string');
    expect(csv.charCodeAt(0)).toBe(0xfeff);

    const body = csv.slice(1);
    const lines = body.split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('제출일시');
    expect(lines[0]).toContain('이메일');
    expect(lines[0]).toContain('연락처');
    expect(body).toContain('lead1@test.com');
    expect(body).toContain('lead2@test.com');
    expect(body).toContain('010-1111-2222');
    expect(body).toContain('김하나');
  });

  it('CSV 내보내기는 LEAD_EXPORT 감사 로그를 남긴다', async () => {
    const res = await gql(
      app,
      `query{ auditLogs{ action targetType metaJson } }`,
      undefined,
      cookie,
    );
    const logs = res.data?.auditLogs as Array<{
      action: string;
      targetType: string | null;
      metaJson: string | null;
    }>;
    const exportLog = logs.find((l) => l.action === 'LEAD_EXPORT');
    expect(exportLog).toBeDefined();
    expect(exportLog?.targetType).toBe('campaign');
    expect(JSON.parse(exportLog?.metaJson ?? '{}').count).toBe(2);
  });

  it('다른 운영자는 이 캠페인 CSV를 내보낼 수 없다(격리)', async () => {
    const other = await registerOperator(
      app,
      'u12-other@test.com',
      'password123',
    );
    const res = await gql(
      app,
      `query($c: ID!){ exportLeadsCsv(campaignId:$c) }`,
      { c: campaignId },
      other,
    );
    expect(res.errors).toBeDefined();
    expect(res.data?.exportLeadsCsv ?? null).toBeNull();
  });
});
