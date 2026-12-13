import { Controller, Get, Optional, VERSION_NEUTRAL } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  MongooseHealthIndicator,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/public.decorator';

@ApiTags('Health')
@Public()
@SkipThrottle()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly config: ConfigService,
    @Optional() private readonly typeormDb?: TypeOrmHealthIndicator,
    @Optional() private readonly mongoDb?: MongooseHealthIndicator,
  ) {}

  /** Liveness: process is up (no dependencies checked). */
  @Get()
  live() {
    return { status: 'ok', uptime: Math.round(process.uptime()) };
  }

  /** Readiness: database reachable. */
  @Get('ready')
  @HealthCheck()
  ready() {
    const dbType = this.config.get<string>('dbType') ?? 'mssql';
    if (dbType === 'mongodb' && this.mongoDb) {
      return this.health.check([() => this.mongoDb!.pingCheck('database', { timeout: 3000 })]);
    }
    return this.health.check([() => this.typeormDb!.pingCheck('database', { timeout: 3000 })]);
  }
}
