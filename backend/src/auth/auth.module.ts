import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { AppConfig } from '../config/configuration';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtStrategy } from './jwt.strategy';

export const jwtModuleOptions = {
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const auth = config.getOrThrow<AppConfig['auth']>('auth');
    return {
      secret: auth.accessSecret,
      signOptions: {
        expiresIn: auth.accessTtlSeconds,
        issuer: auth.issuer,
        algorithm: 'HS256' as const,
      },
    };
  },
};

@Module({
  imports: [PassportModule, JwtModule.registerAsync(jwtModuleOptions)],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, { provide: APP_GUARD, useClass: JwtAuthGuard }],
  exports: [AuthService],
})
export class AuthModule {}
