import { INestApplication } from '@nestjs/common';
import { buildApp, gql, registerOperator } from './e2e-helpers';

describe('V1 캠페인-중심 흐름 — 이름생성·HTML연결·즐겨찾기 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];
  let campaignId: string;

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'v1@test.com', 'password123');
  });

  afterAll(async () => {
    await app.close();
  });

  it('템플릿 없이 이름만으로 캠페인을 생성한다', async () => {
    const res = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id name status templateId isFavorite } }`,
      { i: { name: 'V1 캠페인' } },
      cookie,
    );
    const camp = res.data?.createCampaign as {
      id: string;
      status: string;
      templateId: string | null;
      isFavorite: boolean;
    };
    expect(camp.id).toBeDefined();
    expect(camp.status).toBe('draft');
    expect(camp.templateId ?? null).toBeNull();
    expect(camp.isFavorite).toBe(false);
    campaignId = camp.id;
  });

  it('캠페인 안에서 HTML을 연결하면 templateId가 채워진다', async () => {
    const res = await gql(
      app,
      `mutation($i: SetCampaignTemplateInput!){ setCampaignTemplate(input:$i){ id templateId } }`,
      {
        i: {
          campaignId,
          name: '랜딩 HTML',
          rawHtml: '<section><h1>무료 체험</h1></section>',
        },
      },
      cookie,
    );
    const camp = res.data?.setCampaignTemplate as {
      templateId: string | null;
    };
    expect(camp.templateId).toBeTruthy();

    const check = await gql(
      app,
      `query($id: ID!){ campaign(id:$id){ templateId } }`,
      { id: campaignId },
      cookie,
    );
    expect((check.data?.campaign as { templateId: string }).templateId).toBe(
      camp.templateId,
    );
  });

  it('즐겨찾기 토글 → 목록에서 즐겨찾기가 먼저 정렬된다', async () => {
    const second = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
      { i: { name: 'V1 두번째' } },
      cookie,
    );
    const secondId = (second.data?.createCampaign as { id: string }).id;

    const toggled = await gql(
      app,
      `mutation($c: ID!){ toggleCampaignFavorite(campaignId:$c){ id isFavorite } }`,
      { c: campaignId },
      cookie,
    );
    expect(
      (toggled.data?.toggleCampaignFavorite as { isFavorite: boolean })
        .isFavorite,
    ).toBe(true);

    const list = await gql(
      app,
      `query{ campaigns{ id isFavorite } }`,
      undefined,
      cookie,
    );
    const rows = list.data?.campaigns as Array<{
      id: string;
      isFavorite: boolean;
    }>;
    expect(rows[0].id).toBe(campaignId);
    expect(rows[0].isFavorite).toBe(true);
    expect(rows.some((r) => r.id === secondId)).toBe(true);
  });

  it('다른 운영자는 이 캠페인에 HTML을 연결할 수 없다(격리)', async () => {
    const other = await registerOperator(
      app,
      'v1-other@test.com',
      'password123',
    );
    const res = await gql(
      app,
      `mutation($i: SetCampaignTemplateInput!){ setCampaignTemplate(input:$i){ id } }`,
      { i: { campaignId, name: 'x', rawHtml: '<p>x</p>' } },
      other,
    );
    expect(res.errors).toBeDefined();
    expect(res.data?.setCampaignTemplate ?? null).toBeNull();
  });
});
