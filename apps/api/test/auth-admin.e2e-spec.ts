import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { buildApp, gql, cookieFrom } from './e2e-helpers';

const OP_HTML = `
  <section><h1>무료 체험</h1><p>지금 신청하세요</p></section>
  <script>window.STOLEN=document.cookie;fetch("/graphql")</script>
  <button onclick="alert(1)">위험</button>
  <iframe src="https://evil.example"></iframe>
`;

describe('인증 + 관리자 GraphQL (e2e)', () => {
  let app: INestApplication;
  let cookieA: string[];
  let templateId: string;
  let campaignId: string;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('회원가입/로그인/세션', () => {
    it('운영자 가입 성공 → httpOnly 쿠키 발급 + me 조회됨', async () => {
      const res = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query: `mutation($i: RegisterInput!){ register(input:$i){ id email } }`,
          variables: { i: { email: 'a@test.com', password: 'password123' } },
        });
      expect(res.status).toBe(200);
      expect(res.body.data.register.email).toBe('a@test.com');

      cookieA = cookieFrom(res);
      const tokenCookie = cookieA.find((c) => c.startsWith('token='));
      expect(tokenCookie).toBeDefined();
      expect(tokenCookie).toContain('HttpOnly');

      const me = await gql(app, `query{ me{ email } }`, {}, cookieA);
      expect(me.data?.me).toMatchObject({ email: 'a@test.com' });
    });

    it('쿠키 없이 me 조회 → 인증 거부', async () => {
      const me = await gql(app, `query{ me{ email } }`);
      expect(me.errors?.length).toBeGreaterThan(0);
      const meData = me.data?.me as { email?: string } | null | undefined;
      expect(meData?.email).toBeUndefined();
    });

    it('중복 이메일 가입 → 실패(409 Conflict)', async () => {
      const res = await gql(
        app,
        `mutation($i: RegisterInput!){ register(input:$i){ id } }`,
        { i: { email: 'a@test.com', password: 'password123' } },
      );
      expect(res.errors?.[0].message).toContain('이미 등록된 이메일');
    });

    it('8자 미만 비밀번호 가입 → 검증 실패', async () => {
      const res = await gql(
        app,
        `mutation($i: RegisterInput!){ register(input:$i){ id } }`,
        { i: { email: 'short@test.com', password: 'x' } },
      );
      expect(res.errors?.length).toBeGreaterThan(0);
    });

    it('잘못된 비밀번호 로그인 → 실패', async () => {
      const res = await gql(
        app,
        `mutation($i: LoginInput!){ login(input:$i){ id } }`,
        { i: { email: 'a@test.com', password: 'wrong-password' } },
      );
      expect(res.errors?.[0].message).toContain('올바르지 않습니다');
    });
  });

  describe('템플릿 sanitize + 캠페인/폼/링크', () => {
    it('템플릿 생성 시 운영자 HTML의 script/onclick/iframe 제거', async () => {
      const res = await gql(
        app,
        `mutation($i: CreateTemplateInput!){ createTemplate(input:$i){ id safeHtml rawHtml } }`,
        { i: { name: '리드마그넷', rawHtml: OP_HTML } },
        cookieA,
      );
      const tpl = res.data?.createTemplate as {
        id: string;
        safeHtml: string;
        rawHtml: string;
      };
      templateId = tpl.id;
      expect(tpl.rawHtml).toContain('STOLEN');
      expect(tpl.safeHtml).not.toContain('<script');
      expect(tpl.safeHtml).not.toContain('STOLEN');
      expect(tpl.safeHtml).not.toContain('onclick');
      expect(tpl.safeHtml).not.toContain('<iframe');
      expect(tpl.safeHtml).toContain('무료 체험');
    });

    it('캠페인 생성 → 기본 상태 draft', async () => {
      const res = await gql(
        app,
        `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id status } }`,
        { i: { name: '12월 신규 리드', templateId } },
        cookieA,
      );
      const camp = res.data?.createCampaign as { id: string; status: string };
      campaignId = camp.id;
      expect(camp.status).toBe('draft');
    });

    it('존재하지 않는 템플릿으로 캠페인 생성 → 실패', async () => {
      const res = await gql(
        app,
        `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
        { i: { name: 'bad', templateId: 'no-such-id' } },
        cookieA,
      );
      expect(res.errors?.[0].message).toContain('템플릿을 찾을 수 없습니다');
    });

    it('폼이 없는 상태에서 링크 생성 → 실패', async () => {
      const res = await gql(
        app,
        `mutation($c: ID!){ generateLinks(campaignId:$c){ token } }`,
        { c: campaignId },
        cookieA,
      );
      expect(res.errors?.[0].message).toContain('먼저 공개 폼');
    });

    it('공개 폼 생성(slug 지정)', async () => {
      const res = await gql(
        app,
        `mutation($i: CreateFormInput!){ createForm(input:$i){ id publicSlug fields{ key type required } } }`,
        {
          i: {
            campaignId,
            publicSlug: 'winter-trial',
            fields: [
              { key: 'email', label: '이메일', type: 'email', required: true },
              { key: 'name', label: '이름', type: 'text', required: true },
            ],
          },
        },
        cookieA,
      );
      const form = res.data?.createForm as { publicSlug: string };
      expect(form.publicSlug).toBe('winter-trial');
    });

    it('같은 캠페인에 폼 중복 생성 → 실패(409)', async () => {
      const res = await gql(
        app,
        `mutation($i: CreateFormInput!){ createForm(input:$i){ id } }`,
        {
          i: {
            campaignId,
            fields: [
              { key: 'email', label: '이메일', type: 'email', required: true },
            ],
          },
        },
        cookieA,
      );
      expect(res.errors?.[0].message).toContain('이미 폼이 등록된');
    });

    it('배포 링크 생성 → 4개 채널 토큰 발급', async () => {
      const res = await gql(
        app,
        `mutation($c: ID!){ generateLinks(campaignId:$c){ channel token url } }`,
        { c: campaignId },
        cookieA,
      );
      const links = res.data?.generateLinks as Array<{
        channel: string;
        token: string;
        url: string;
      }>;
      expect(links).toHaveLength(4);
      expect(links.map((l) => l.channel).sort()).toEqual([
        'instagram',
        'threads',
        'x',
        'youtube',
      ]);
      expect(links[0].url).toMatch(/\/r\/[\w-]+$/);
    });
  });

  describe('운영자 간 데이터 격리(권한)', () => {
    it('다른 운영자는 남의 캠페인/폼/성과에 접근 불가', async () => {
      const resB = await request(app.getHttpServer())
        .post('/graphql')
        .send({
          query: `mutation($i: RegisterInput!){ register(input:$i){ id } }`,
          variables: { i: { email: 'b@test.com', password: 'password123' } },
        });
      const cookieB = cookieFrom(resB);

      const camp = await gql(
        app,
        `query($id: ID!){ campaign(id:$id){ id } }`,
        { id: campaignId },
        cookieB,
      );
      expect(camp.errors?.[0].message).toContain('캠페인을 찾을 수 없습니다');

      const stats = await gql(
        app,
        `query($c: ID!){ campaignStats(campaignId:$c){ visits } }`,
        { c: campaignId },
        cookieB,
      );
      expect(stats.errors?.[0].message).toContain('캠페인을 찾을 수 없습니다');

      const bCampaigns = await gql(
        app,
        `query{ campaigns{ id } }`,
        {},
        cookieB,
      );
      expect(bCampaigns.data?.campaigns).toEqual([]);
    });
  });
});
