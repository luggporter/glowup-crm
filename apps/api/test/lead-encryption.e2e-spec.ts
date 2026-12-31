import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'enc-slug';
const EMAIL = 'Lead.Person@Example.COM';
const NAME = '홍길동';
const PHONE = '010-1234-5678';

describe('리드 PII 암호화 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;
  let submissionId: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'enc@test.com', 'password123');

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
      { i: { name: '암호화 캠페인', templateId } },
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
            { key: 'phone', label: '연락처', type: 'tel', required: true },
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
      .send({
        visitorId: 'v-enc',
        data: { email: EMAIL, name: NAME, phone: PHONE },
      })
      .expect(201);
    submissionId = submit.body.submissionId;
  });

  afterAll(async () => {
    await app.close();
  });

  it('DB 저장은 평문이 아니라 AES-256-GCM 암호문 + HMAC 해시', async () => {
    const ds = app.get(DataSource);
    const rows = await ds.query(
      'SELECT email_enc, name_enc, phone_enc, email_hash, phone_hash, payload_enc FROM submissions WHERE id = ?',
      [submissionId],
    );
    const row = rows[0];
    expect(row.email_enc.startsWith('v1:')).toBe(true);
    expect(row.email_enc).not.toContain('Example');
    expect(row.name_enc).not.toContain(NAME);
    expect(row.phone_enc).not.toContain('5678');
    expect(row.payload_enc.startsWith('v1:')).toBe(true);
    expect(row.payload_enc).not.toContain('Example');
    expect(row.email_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.phone_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('관리자 목록(submissions)은 마스킹된 값만 노출', async () => {
    const res = await gql(
      app,
      `query($c: ID!){ submissions(campaignId:$c){ id email name phone } }`,
      { c: campaignId },
      cookie,
    );
    const list = res.data?.submissions as Array<{
      id: string;
      email: string | null;
      name: string | null;
      phone: string | null;
    }>;
    const row = list.find((r) => r.id === submissionId)!;
    expect(row.email).toBe('Le***@Example.COM');
    expect(row.name).toBe('홍*동');
    expect(row.phone).toContain('*');
    expect(row.phone).toContain('5678');
    expect(row.phone).not.toContain('1234');
  });

  it('leadContact reveal은 원문을 복호화해 반환', async () => {
    const res = await gql(
      app,
      `query($s: ID!){ leadContact(submissionId:$s){ email name phone payloadJson } }`,
      { s: submissionId },
      cookie,
    );
    const lead = res.data?.leadContact as {
      email: string;
      name: string;
      phone: string;
      payloadJson: string;
    };
    expect(lead.email).toBe(EMAIL);
    expect(lead.name).toBe(NAME);
    expect(lead.phone).toBe(PHONE);
    const payload = JSON.parse(lead.payloadJson);
    expect(payload.email).toBe(EMAIL);
    expect(payload.name).toBe(NAME);
    expect(payload.phone).toBe(PHONE);
  });

  it('다른 운영자는 leadContact로 원문을 볼 수 없음 (소유권 격리)', async () => {
    const other = await registerOperator(
      app,
      'intruder@test.com',
      'password123',
    );
    const res = await gql(
      app,
      `query($s: ID!){ leadContact(submissionId:$s){ email } }`,
      { s: submissionId },
      other,
    );
    const lead = res.data?.leadContact as { email?: string } | null | undefined;
    expect(lead?.email).toBeUndefined();
    expect(res.errors).toBeDefined();
  });
});
