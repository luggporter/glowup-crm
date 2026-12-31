import { INestApplication } from '@nestjs/common';
import { buildApp, gql, registerOperator } from './e2e-helpers';

type Field = { key: string; label: string; type: string; required: boolean };

describe('HTML 신청 폼 필드 추출 (e2e)', () => {
  let app: INestApplication;
  let cookie: string[];

  beforeAll(async () => {
    app = await buildApp();
    cookie = await registerOperator(app, 'extract@test.com', 'password123');
  });

  afterAll(async () => {
    await app.close();
  });

  async function extract(rawHtml: string): Promise<Field[]> {
    const res = await gql(
      app,
      `query($h: String!){ extractFormFields(rawHtml:$h){ key label type required } }`,
      { h: rawHtml },
      cookie,
    );
    return res.data?.extractFormFields as Field[];
  }

  it('등록 HTML의 input·textarea를 폼 필드로 추출하고 submit·hidden은 제외', async () => {
    const html = `
      <section><h1>무료 체험 신청</h1>
        <form>
          <label for="name">이름</label>
          <input id="name" name="name" type="text" required placeholder="홍길동" />
          <label>이메일 <input name="email" type="email" required /></label>
          <input name="phone" type="tel" placeholder="010-0000-0000" />
          <textarea name="message" placeholder="문의 내용"></textarea>
          <input type="hidden" name="utm" />
          <input type="submit" value="신청" />
        </form>
      </section>`;
    const fields = await extract(html);
    expect(fields.map((f) => f.key)).toEqual([
      'name',
      'email',
      'phone',
      'message',
    ]);
    const byKey = Object.fromEntries(fields.map((f) => [f.key, f]));
    expect(byKey.name).toMatchObject({
      type: 'text',
      required: true,
      label: '이름',
    });
    expect(byKey.email).toMatchObject({
      type: 'email',
      required: true,
      label: '이메일',
    });
    expect(byKey.phone).toMatchObject({ type: 'tel', required: false });
    expect(byKey.message.type).toBe('textarea');
  });

  it('입력란이 없는 HTML은 빈 배열', async () => {
    const fields = await extract('<section><h1>소개</h1><p>내용</p></section>');
    expect(fields).toEqual([]);
  });

  it('추출한 필드로 실제 공개 폼을 생성할 수 있다', async () => {
    const html =
      '<form><input name="email" type="email" required placeholder="이메일"/><input name="name" type="text" required placeholder="이름"/></form>';
    const fields = await extract(html);
    const camp = await gql(
      app,
      `mutation($i: CreateCampaignInput!){ createCampaign(input:$i){ id } }`,
      { i: { name: '추출 캠페인' } },
      cookie,
    );
    const campaignId = (camp.data?.createCampaign as { id: string }).id;
    const form = await gql(
      app,
      `mutation($i: CreateFormInput!){ createForm(input:$i){ id fields{ key type required } } }`,
      {
        i: {
          campaignId,
          fields: fields.map((f) => ({
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
          })),
        },
      },
      cookie,
    );
    const created = form.data?.createForm as { fields: Field[] };
    expect(created.fields.map((f) => f.key)).toEqual(['email', 'name']);
  });
});
