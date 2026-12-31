import { INestApplication } from '@nestjs/common';
import { buildApp, gql, registerOperator } from './e2e-helpers';

describe('크리에이터 관리 (e2e)', () => {
  let app: INestApplication;
  let owner: string[];
  let other: string[];
  beforeAll(async () => {
    app = await buildApp();
    owner = await registerOperator(
      app,
      'creator-owner@test.com',
      'password123',
    );
    other = await registerOperator(
      app,
      'creator-other@test.com',
      'password123',
    );
  });
  afterAll(async () => {
    await app.close();
  });

  it('계정별 수정·삭제를 지원하고 연결된 링크의 귀속을 보존한다', async () => {
    const create = await gql(
      app,
      'mutation($i: CreateCreatorInput!){createCreator(input:$i){id name}}',
      { i: { name: '  채널 A  ' } },
      owner,
    );
    const creator = create.data?.createCreator as { id: string; name: string };
    expect(creator.name).toBe('채널 A');
    const denied = await gql(
      app,
      'mutation($i: UpdateCreatorInput!){updateCreator(input:$i){id}}',
      { i: { id: creator.id, name: '다른 계정' } },
      other,
    );
    expect(denied.errors).toBeDefined();
    const renamed = await gql(
      app,
      'mutation($i: UpdateCreatorInput!){updateCreator(input:$i){name}}',
      { i: { id: creator.id, name: '새 이름' } },
      owner,
    );
    expect((renamed.data?.updateCreator as { name: string }).name).toBe(
      '새 이름',
    );
    const camp = await gql(
      app,
      'mutation($i: CreateCampaignInput!){createCampaign(input:$i){id}}',
      { i: { name: '캠페인' } },
      owner,
    );
    const campaignId = (camp.data?.createCampaign as { id: string }).id;
    await gql(
      app,
      'mutation($i: CreateFormInput!){createForm(input:$i){id}}',
      {
        i: {
          campaignId,
          fields: [
            { key: 'email', label: '이메일', type: 'email', required: true },
          ],
        },
      },
      owner,
    );
    const link = await gql(
      app,
      'mutation($i: CreateCreatorLinkInput!){createCreatorLink(input:$i){id}}',
      { i: { campaignId, creatorId: creator.id, channel: 'instagram' } },
      owner,
    );
    expect(link.data?.createCreatorLink).toBeDefined();
    const blocked = await gql(
      app,
      'mutation($id: ID!){deleteCreator(id:$id)}',
      { id: creator.id },
      owner,
    );
    expect(blocked.errors?.[0].message).toContain('연결된 크리에이터');
    const free = await gql(
      app,
      'mutation($i: CreateCreatorInput!){createCreator(input:$i){id}}',
      { i: { name: '연결 없음' } },
      owner,
    );
    const id = (free.data?.createCreator as { id: string }).id;
    const deleted = await gql(
      app,
      'mutation($id: ID!){deleteCreator(id:$id)}',
      { id },
      owner,
    );
    expect(deleted.data?.deleteCreator).toBe(true);
  });
});
