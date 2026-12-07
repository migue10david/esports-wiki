import { validateEnvironment } from './env.validation';

const validEnv = {
  DATABASE_URL: 'postgresql://localhost:5432/db',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('validateEnvironment', () => {
  it('accepts a valid environment and applies the defaults', () => {
    const env = validateEnvironment(validEnv);

    expect(env.DATABASE_URL).toBe('postgresql://localhost:5432/db');
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.JWT_ACCESS_TTL_SECONDS).toBe(900);
    expect(env.JWT_REFRESH_TTL_SECONDS).toBe(604800);
    expect(env.REFRESH_TOKEN_REVOKED_GRACE_HOURS).toBe(24);
  });

  it('converts numeric values from their string form', () => {
    const env = validateEnvironment({
      ...validEnv,
      PORT: '8080',
      JWT_ACCESS_TTL_SECONDS: '60',
    });

    expect(env.PORT).toBe(8080);
    expect(env.JWT_ACCESS_TTL_SECONDS).toBe(60);
  });

  it('rejects a missing database url', () => {
    expect(() =>
      validateEnvironment({
        JWT_ACCESS_SECRET: validEnv.JWT_ACCESS_SECRET,
        JWT_REFRESH_SECRET: validEnv.JWT_REFRESH_SECRET,
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('rejects a non numeric port', () => {
    expect(() =>
      validateEnvironment({ ...validEnv, PORT: 'not-a-port' }),
    ).toThrow(/PORT/);
  });

  it('rejects a missing jwt secret', () => {
    expect(() =>
      validateEnvironment({
        DATABASE_URL: validEnv.DATABASE_URL,
        JWT_REFRESH_SECRET: validEnv.JWT_REFRESH_SECRET,
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects a jwt secret shorter than 32 characters', () => {
    expect(() =>
      validateEnvironment({ ...validEnv, JWT_ACCESS_SECRET: 'too-short' }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects identical access and refresh secrets', () => {
    const sameSecret = 'c'.repeat(32);

    expect(() =>
      validateEnvironment({
        ...validEnv,
        JWT_ACCESS_SECRET: sameSecret,
        JWT_REFRESH_SECRET: sameSecret,
      }),
    ).toThrow(/must be different/);
  });

  it('rejects an unknown node env', () => {
    expect(() =>
      validateEnvironment({ ...validEnv, NODE_ENV: 'staging' }),
    ).toThrow(/NODE_ENV/);
  });
});
