import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AppConfig } from '../config/configuration';
import type { AuthUser } from '../common/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    const auth = config.getOrThrow<AppConfig['auth']>('auth');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: auth.accessSecret,
      issuer: auth.issuer,
      algorithms: ['HS256'],
    });
  }

  validate(payload: { sub: string; email: string; role?: 'admin' | 'user' }): AuthUser {
    return {
      userId: payload.sub,
      email: payload.email,
      role: payload.role === 'admin' ? 'admin' : 'user',
    };
  }
}
