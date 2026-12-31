import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DATABASE_HOST ?? '127.0.0.1',
  port: Number(process.env.DATABASE_PORT ?? 3309),
  username: process.env.DATABASE_USER ?? 'glowup',
  password: process.env.DATABASE_PASSWORD ?? 'glowup_pw',
  database: process.env.DATABASE_NAME ?? 'glowup_crm',
  charset: 'utf8mb4',
  entities: [join(__dirname, '..', 'entities', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'migrations', '*.{ts,js}')],
  synchronize: process.env.DATABASE_SYNCHRONIZE === 'true',
  dropSchema: process.env.DATABASE_DROP_SCHEMA === 'true',
  logging: false,
});
