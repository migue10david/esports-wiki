import { config } from 'dotenv';

config();

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-at-least-32-characters';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-at-least-32-characters';
process.env.DATABASE_URL ??=
  'postgresql://user:password@localhost:5432/esports_wiki';
