import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'u11-slug';
const HUMAN_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const BOT_UA = 'Googlebot/2.1 (+http://www.google.com/bot.html)';

describe('U11 프라이버시 — 봇 제외 + 리드 마스킹 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'u11@test.com', 'password123');

    const camp = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
      { i: { name: 'U11 캠페인' } },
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
    await gql(
      app,
      `mutation($i: UpdateCampaignStatusInput!){ updateCampaignStatus(input:$i){ status } }`,
      { i: { id: campaignId, status: 'live' } },
      cookie,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('봇 UA 방문은 성과 집계에서 제외, 사람 UA만 집계', async () => {
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/visit`)
      .set('User-Agent', HUMAN_UA)
      .send({ visitorId: 'human-1' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/visit`)
      .set('User-Agent', BOT_UA)
      .send({ visitorId: 'bot-1' })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/visit`)
      .set('User-Agent', BOT_UA)
      .send({ visitorId: 'bot-2' })
      .expect(201);

    const res = await gql(
      app,
      `query($c: ID!){ campaignStats(campaignId:$c){ visits visitors } }`,
      { c: campaignId },
      cookie,
    );
    const stats = res.data?.campaignStats as {
      visits: number;
      visitors: number;
    };
    expect(stats.visits).toBe(1);
    expect(stats.visitors).toBe(1);
  });

  it('제출한 리드는 마스킹되어 조회되고 원문 복호화 가능', async () => {
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .set('User-Agent', HUMAN_UA)
      .send({
        visitorId: 'human-1',
        data: { email: 'lead@test.com', name: '김리드' },
      })
      .expect(201);

    const list = await gql(
      app,
      `query($c: ID!){ submissions(campaignId:$c){ id email name } }`,
      { c: campaignId },
      cookie,
    );
    const rows = list.data?.submissions as Array<{
      id: string;
      email: string;
      name: string;
    }>;
    expect(rows).toHaveLength(1);
    const subId = rows[0].id;
    expect(rows[0].email).toContain('*');

    const reveal = await gql(
      app,
      `query($s: ID!){ leadContact(submissionId:$s){ email name payloadJson } }`,
      { s: subId },
      cookie,
    );
    const full = reveal.data?.leadContact as {
      email: string;
      name: string;
      payloadJson: string;
    };
    expect(full.email).toBe('lead@test.com');
    expect(full.name).toBe('김리드');
  });
});
