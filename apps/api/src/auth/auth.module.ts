import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { Operator } from '../entities/operator.entity';
import { AuthService } from './auth.service';
import { AuthResolver } from './auth.resolver';
import { JwtStrategy } from './jwt.strategy';
import { LoginThrottleService } from './login-throttle.service';
import { AuditModule } from '../common/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Operator]),
    AuditModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change-me-to-a-long-random-string',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN ?? '7d' },
    }),
  ],
  providers: [AuthService, AuthResolver, JwtStrategy, LoginThrottleService],
  exports: [AuthService],
})
export class AuthModule {}
