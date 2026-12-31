import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'audit-slug';

describe('감사 로그 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;
  let submissionId: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'audit@test.com', 'password123');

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
      { i: { name: '감사 캠페인', templateId } },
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
    const submit = await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .send({ visitorId: 'v-a', data: { email: 'a@test.com' } })
      .expect(201);
    submissionId = submit.body.submissionId;
  });

  afterAll(async () => {
    await app.close();
  });

  it('로그인 실패는 operator_id 없이 LOGIN_FAILURE로 기록', async () => {
    await gql(app, `mutation($i: LoginInput!){ login(input:$i){ id } }`, {
      i: { email: 'audit@test.com', password: 'wrong-password' },
    });
    const ds = app.get(DataSource);
    const rows = await ds.query(
      `SELECT operator_id FROM audit_logs WHERE action = 'LOGIN_FAILURE' AND JSON_EXTRACT(meta, '$.email') = ?`,
      ['audit@test.com'],
    );
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows[0].operator_id).toBeNull();
  });

  it('리드 원문 열람은 LEAD_REVEAL로 기록', async () => {
    await gql(
      app,
      `query($s: ID!){ leadContact(submissionId:$s){ email } }`,
      { s: submissionId },
      cookie,
    );
    const res = await gql(
      app,
      `query{ auditLogs{ action targetType targetId } }`,
      {},
      cookie,
    );
    const logs = res.data?.auditLogs as Array<{
      action: string;
      targetType: string | null;
      targetId: string | null;
    }>;
    const reveal = logs.find((l) => l.action === 'LEAD_REVEAL');
    expect(reveal).toBeDefined();
    expect(reveal!.targetType).toBe('submission');
    expect(reveal!.targetId).toBe(submissionId);
  });

  it('auditLogs는 본인(가입/로그인/열람) 활동만 노출', async () => {
    const res = await gql(app, `query{ auditLogs{ action } }`, {}, cookie);
    const actions = (res.data?.auditLogs as Array<{ action: string }>).map(
      (l) => l.action,
    );
    expect(actions).toContain('OPERATOR_REGISTER');
    expect(actions).toContain('LEAD_REVEAL');
    expect(actions).not.toContain('LOGIN_FAILURE');
  });
});
