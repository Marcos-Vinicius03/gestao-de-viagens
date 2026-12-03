import { describe, expect, it } from '@jest/globals';
import { NodeEnv, validateEnv } from './env.validation.js';

const validEnv = {
  CORS_ORIGIN: 'http://localhost:5173',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  REDIS_HOST: 'localhost',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('aplica valores padrão e converte números', () => {
    const env = validateEnv({ ...validEnv, PORT: '4000' });
    expect(env.PORT).toBe(4000);
    expect(env.REDIS_PORT).toBe(6379);
    expect(env.NODE_ENV).toBe(NodeEnv.Development);
  });

  it('rejeita variáveis obrigatórias ausentes', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('rejeita JWT_SECRET curto', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: 'curto' })).toThrow(/JWT_SECRET/);
  });
});
