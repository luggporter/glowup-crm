import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

export async function buildApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  app.use(cookieParser());
  app.enableCors({ origin: process.env.ADMIN_ORIGIN, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('glowup-crm 공개 API')
    .setVersion('1.0')
    .addTag('public')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  await app.init();
  return app;
}

export type GqlResult = {
  status: number;
  data: Record<string, unknown> | null;
  errors: Array<{ message: string }> | undefined;
};

export async function gql(
  app: INestApplication,
  query: string,
  variables?: Record<string, unknown>,
  cookie?: string[],
): Promise<GqlResult> {
  const req = request(app.getHttpServer())
    .post('/graphql')
    .send({ query, variables });
  if (cookie) req.set('Cookie', cookie);
  const res = await req;
  return {
    status: res.status,
    data: res.body.data ?? null,
    errors: res.body.errors,
  };
}

export function cookieFrom(res: request.Response): string[] {
  const set = res.headers['set-cookie'];
  if (!set) return [];
  return Array.isArray(set) ? set : [set];
}

export async function registerOperator(
  app: INestApplication,
  email: string,
  password: string,
): Promise<string[]> {
  const res = await request(app.getHttpServer())
    .post('/graphql')
    .send({
      query: `mutation($input: RegisterInput!){ register(input:$input){ id email } }`,
      variables: { input: { email, password } },
    });
  return cookieFrom(res);
}
