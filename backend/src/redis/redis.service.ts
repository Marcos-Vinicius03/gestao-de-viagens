import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { EnvironmentVariables } from '../config/env.validation.js';

/** Cliente Redis da aplicação (health check, cache). O BullMQ abre conexões próprias. */
@Injectable()
export class RedisService extends Redis implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    super({
      host: config.get('REDIS_HOST', { infer: true }),
      port: config.get('REDIS_PORT', { infer: true }),
      password: config.get('REDIS_PASSWORD', { infer: true }),
      // Falha rápido se o Redis estiver fora, em vez de enfileirar comandos.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      // Conecta no onModuleInit: a API só sobe com o Redis pronto (sem 503 no primeiro request).
      lazyConnect: true,
    });
    this.on('error', (err) => this.logger.error(`Redis: ${err.message}`));
  }

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.quit();
  }
}
