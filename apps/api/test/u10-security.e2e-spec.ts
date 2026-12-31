import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'u10-slug';

describe('U10 보안 — 로그인 throttle + 리다이렉트 /r/:token (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;
  let token: string;
  const prevMax = process.env.LOGIN_MAX_ATTEMPTS;

  beforeAll(async () => {
    process.env.LOGIN_MAX_ATTEMPTS = '3';
    app = await buildApp();
    cookie = await registerOperator(app, 'u10@test.com', 'password123');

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
      { i: { name: 'U10 캠페인', templateId } },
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
    const links = await gql(
      app,
      `mutation($c: ID!){ generateLinks(campaignId:$c){ channel token } }`,
      { c: campaignId },
      cookie,
    );
    const rows = links.data?.generateLinks as Array<{
      channel: string;
      token: string;
    }>;
    token = rows[0].token;
  });

  afterAll(async () => {
    if (prevMax === undefined) delete process.env.LOGIN_MAX_ATTEMPTS;
    else process.env.LOGIN_MAX_ATTEMPTS = prevMax;
    await app.close();
  });

  it('로그인 실패가 한도(3)를 넘으면 throttle로 차단', async () => {
    await registerOperator(app, 'brute@test.com', 'rightpass1');
    for (let i = 0; i < 3; i += 1) {
      const bad = await gql(
        app,
        `mutation($i: LoginInput!){ login(input:$i){ id } }`,
        { i: { email: 'brute@test.com', password: 'wrongpass' } },
      );
      expect(bad.errors?.[0].message).toContain('올바르지 않습니다');
    }
    const blocked = await gql(
      app,
      `mutation($i: LoginInput!){ login(input:$i){ id } }`,
      { i: { email: 'brute@test.com', password: 'wrongpass' } },
    );
    expect(blocked.errors?.[0].message).toContain('시도가 너무 많습니다');
  });

  it('throttle 중에는 올바른 비밀번호도 차단', async () => {
    const blocked = await gql(
      app,
      `mutation($i: LoginInput!){ login(input:$i){ id } }`,
      { i: { email: 'brute@test.com', password: 'rightpass1' } },
    );
    expect(blocked.errors?.[0].message).toContain('시도가 너무 많습니다');
  });

  it('성공 로그인은 실패 카운트를 초기화', async () => {
    await registerOperator(app, 'reset@test.com', 'rightpass1');
    for (let i = 0; i < 2; i += 1) {
      await gql(app, `mutation($i: LoginInput!){ login(input:$i){ id } }`, {
        i: { email: 'reset@test.com', password: 'wrongpass' },
      });
    }
    const ok = await gql(
      app,
      `mutation($i: LoginInput!){ login(input:$i){ id email } }`,
      { i: { email: 'reset@test.com', password: 'rightpass1' } },
    );
    expect((ok.data?.login as { email: string }).email).toBe('reset@test.com');
    for (let i = 0; i < 3; i += 1) {
      const bad = await gql(
        app,
        `mutation($i: LoginInput!){ login(input:$i){ id } }`,
        { i: { email: 'reset@test.com', password: 'wrongpass' } },
      );
      expect(bad.errors?.[0].message).toContain('올바르지 않습니다');
    }
  });

  it('/r/:token → 302로 공개 폼으로 리다이렉트(토큰 보존)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/r/${token}`)
      .expect(302);
    expect(res.headers['location']).toBe(`/f/${SLUG}?r=${token}`);
  });

  it('존재하지 않는 토큰은 404', async () => {
    await request(app.getHttpServer()).get('/r/tok_does_not_exist').expect(404);
  });

  it('캠페인이 live가 아니면 리다이렉트도 404', async () => {
    await gql(
      app,
      `mutation($i: UpdateCampaignStatusInput!){ updateCampaignStatus(input:$i){ status } }`,
      { i: { id: campaignId, status: 'closed' } },
      cookie,
    );
    await request(app.getHttpServer()).get(`/r/${token}`).expect(404);
  });
});
