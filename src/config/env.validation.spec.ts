import { validateEnvironment } from './env.validation';

describe('validateEnvironment', () => {
  it('accepts a valid environment and applies the port default', () => {
    const env = validateEnvironment({
      DATABASE_URL: 'postgresql://localhost:5432/db',
    });

    expect(env.DATABASE_URL).toBe('postgresql://localhost:5432/db');
    expect(env.PORT).toBe(3000);
  });

  it('converts the port from its string form', () => {
    const env = validateEnvironment({
      DATABASE_URL: 'postgresql://localhost:5432/db',
      PORT: '8080',
    });

    expect(env.PORT).toBe(8080);
  });

  it('rejects a missing database url', () => {
    expect(() => validateEnvironment({})).toThrow(/DATABASE_URL/);
  });

  it('rejects a non numeric port', () => {
    expect(() =>
      validateEnvironment({
        DATABASE_URL: 'postgresql://localhost:5432/db',
        PORT: 'not-a-port',
      }),
    ).toThrow(/PORT/);
  });
});
