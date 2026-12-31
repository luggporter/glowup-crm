import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, registerOperator } from './e2e-helpers';

const SLUG = 'creator-slug';

describe('크리에이터 귀속 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;
  let creatorId: string;
  let creatorToken: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'creator@test.com', 'password123');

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
      { i: { name: '크리에이터 캠페인', templateId } },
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
  });

  afterAll(async () => {
    await app.close();
  });

  it('크리에이터 등록 + 전용 링크 발급(크리에이터명 귀속)', async () => {
    const created = await gql(
      app,
      `mutation($i: CreateCreatorInput!){ createCreator(input:$i){ id name } }`,
      { i: { name: '@winter' } },
      cookie,
    );
    const creator = created.data?.createCreator as { id: string; name: string };
    expect(creator.name).toBe('@winter');
    creatorId = creator.id;

    const link = await gql(
      app,
      `mutation($i: CreateCreatorLinkInput!){ createCreatorLink(input:$i){ token channel creatorId creatorName } }`,
      { i: { campaignId, creatorId, channel: 'instagram' } },
      cookie,
    );
    const l = link.data?.createCreatorLink as {
      token: string;
      channel: string;
      creatorId: string;
      creatorName: string;
    };
    expect(l.channel).toBe('instagram');
    expect(l.creatorId).toBe(creatorId);
    expect(l.creatorName).toBe('@winter');
    creatorToken = l.token;
  });

  it('동일 (캠페인·채널·크리에이터) 재발급은 같은 링크(멱등)', async () => {
    const again = await gql(
      app,
      `mutation($i: CreateCreatorLinkInput!){ createCreatorLink(input:$i){ token } }`,
      { i: { campaignId, creatorId, channel: 'instagram' } },
      cookie,
    );
    const token = (again.data?.createCreatorLink as { token: string }).token;
    expect(token).toBe(creatorToken);
  });

  it('크리에이터 링크 토큰으로 유입/신청 시 그 크리에이터에 귀속', async () => {
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/visit`)
      .send({ visitorId: 'cr-v1', token: creatorToken })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .send({
        visitorId: 'cr-v1',
        token: creatorToken,
        data: { email: 'c1@test.com' },
      })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/public/forms/${SLUG}/submit`)
      .send({ visitorId: 'direct-v', data: { email: 'd@test.com' } })
      .expect(201);

    const res = await gql(
      app,
      `query($c: ID!){ creatorStats(campaignId:$c){ creatorId creatorName visits submissions } }`,
      { c: campaignId },
      cookie,
    );
    const rows = res.data?.creatorStats as Array<{
      creatorId: string | null;
      creatorName: string;
      visits: number;
      submissions: number;
    }>;
    const mine = rows.find((r) => r.creatorId === creatorId);
    expect(mine).toBeDefined();
    expect(mine!.creatorName).toBe('@winter');
    expect(mine!.visits).toBe(1);
    expect(mine!.submissions).toBe(1);

    const unattributed = rows.find((r) => r.creatorId === null);
    expect(unattributed).toBeDefined();
    expect(unattributed!.submissions).toBe(1);
  });

  it('링크 목록은 공식 링크와 크리에이터 링크를 구분해 노출', async () => {
    await gql(
      app,
      `mutation($c: ID!){ generateLinks(campaignId:$c){ id } }`,
      { c: campaignId },
      cookie,
    );
    const res = await gql(
      app,
      `query($c: ID!){ links(campaignId:$c){ channel creatorId creatorName } }`,
      { c: campaignId },
      cookie,
    );
    const links = res.data?.links as Array<{
      channel: string;
      creatorId: string | null;
      creatorName: string | null;
    }>;
    const official = links.filter((l) => l.creatorId === null);
    const creatorLinks = links.filter((l) => l.creatorId === creatorId);
    expect(official.length).toBe(4);
    expect(creatorLinks.length).toBe(1);
    expect(creatorLinks[0].creatorName).toBe('@winter');
  });

  it('다른 운영자는 이 캠페인의 크리에이터 성과를 볼 수 없음', async () => {
    const other = await registerOperator(
      app,
      'creator-other@test.com',
      'password123',
    );
    const res = await gql(
      app,
      `query($c: ID!){ creatorStats(campaignId:$c){ creatorId } }`,
      { c: campaignId },
      other,
    );
    expect(res.data?.creatorStats ?? null).toBeNull();
    expect(res.errors).toBeDefined();
  });
});
