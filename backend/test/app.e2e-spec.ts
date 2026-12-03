import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

// Requer PostgreSQL e Redis em execução (docker compose up -d) e backend/.env configurado.
describe('App (e2e)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await configureApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health retorna PostgreSQL e Redis ativos', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok', details: { database: 'up', redis: 'up' } });
    expect(res.headers['x-content-type-options']).toBe('nosniff'); // Helmet ativo
  });

  it('GET /api/docs serve a Swagger UI', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/docs' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toContain('swagger');
  });

  it('rota inexistente usa o formato padrão de erro', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/nao-existe' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ statusCode: 404, path: '/api/nao-existe' });
  });

  // Por último: esgota a cota do rate limiting.
  it('aplica rate limiting (429 ao exceder THROTTLE_LIMIT)', async () => {
    const first = await app.inject({ method: 'GET', url: '/api/health' });
    const limit = Number(first.headers['x-ratelimit-limit']);
    expect(limit).toBeGreaterThan(0);

    let last = first;
    for (let i = 0; i < limit && last.statusCode !== 429; i++) {
      last = await app.inject({ method: 'GET', url: '/api/health' });
    }
    expect(last.statusCode).toBe(429);
  });
});
