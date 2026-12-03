import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation.js';
import { RedisService } from './redis.service.js';

@Global()
@Module({
  imports: [
    // Conexão padrão do BullMQ. As filas serão registradas nos módulos de negócio
    // com BullModule.registerQueue({ name: '...' }).
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => {
        // Lidos fora do literal: o tipo contextual do BullMQ (index signature `any`)
        // faria o ConfigService.get inferir `any`.
        const host = config.get('REDIS_HOST', { infer: true });
        const port = config.get('REDIS_PORT', { infer: true });
        const password = config.get('REDIS_PASSWORD', { infer: true });
        return { connection: { host, port, password } };
      },
    }),
  ],
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
