import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { Request } from 'express';

function cookieExtractor(req: Request): string | null {
  const cookies = (req as Request & { cookies?: Record<string, string> })
    .cookies;
  return cookies?.token ?? null;
}

export interface JwtPayload {
  sub: string;
  email: string;
}

export interface AuthenticatedOperator {
  id: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: cookieExtractor,
      secretOrKey:
        process.env.JWT_SECRET ?? 'change-me-to-a-long-random-string',
      ignoreExpiration: false,
    });
  }

  validate(payload: JwtPayload): AuthenticatedOperator {
    return { id: payload.sub, email: payload.email };
  }
}
