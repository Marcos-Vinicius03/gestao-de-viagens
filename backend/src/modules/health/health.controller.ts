import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../database/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @ApiOkResponse({ description: 'API, PostgreSQL e Redis operacionais.' })
  @ApiServiceUnavailableResponse({ description: 'PostgreSQL ou Redis indisponível.' })
  async check() {
    const [database, redis] = await Promise.all([
      this.prisma.$queryRaw`SELECT 1`.then(
        () => 'up' as const,
        () => 'down' as const,
      ),
      this.redis.ping().then(
        () => 'up' as const,
        () => 'down' as const,
      ),
    ]);

    const result = { status: 'ok', details: { database, redis } };
    if (database === 'down' || redis === 'down') {
      throw new ServiceUnavailableException({ ...result, status: 'error' });
    }
    return result;
  }
}
