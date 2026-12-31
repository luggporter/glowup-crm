import { Resolver, Mutation, Query, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginThrottleService } from './login-throttle.service';
import { RegisterInput, LoginInput } from './dto';
import { GqlAuthGuard } from './gql-auth.guard';
import { CurrentOperator } from './current-operator.decorator';
import { AuthenticatedOperator } from './jwt.strategy';
import { OperatorModel } from '../admin/models';
import { AuditService, clientIp } from '../common/audit.service';

interface GqlContext {
  req: Request;
  res: Response;
}

@Resolver(() => OperatorModel)
export class AuthResolver {
  constructor(
    private readonly auth: AuthService,
    private readonly audit: AuditService,
    private readonly throttle: LoginThrottleService,
  ) {}

  @Mutation(() => OperatorModel)
  async register(
    @Args('input') input: RegisterInput,
    @Context() ctx: GqlContext,
  ): Promise<OperatorModel> {
    const op = await this.auth.register(input.email, input.password);
    this.setCookie(ctx, this.auth.sign(op));
    await this.audit.record({
      operatorId: op.id,
      action: 'OPERATOR_REGISTER',
      ip: clientIp(ctx.req),
      meta: { email: input.email },
    });
    return op;
  }

  @Mutation(() => OperatorModel)
  async login(
    @Args('input') input: LoginInput,
    @Context() ctx: GqlContext,
  ): Promise<OperatorModel> {
    const ip = clientIp(ctx.req);
    try {
      this.throttle.assertAllowed(ip, input.email);
    } catch (e) {
      await this.audit.record({
        action: 'LOGIN_THROTTLED',
        ip,
        meta: { email: input.email },
      });
      throw e;
    }
    let op;
    try {
      op = await this.auth.validateOperator(input.email, input.password);
    } catch (e) {
      this.throttle.recordFailure(ip, input.email);
      await this.audit.record({
        action: 'LOGIN_FAILURE',
        ip,
        meta: { email: input.email },
      });
      throw e;
    }
    this.throttle.recordSuccess(ip, input.email);
    this.setCookie(ctx, this.auth.sign(op));
    await this.audit.record({
      operatorId: op.id,
      action: 'LOGIN_SUCCESS',
      ip,
      meta: { email: input.email },
    });
    return op;
  }

  @Mutation(() => Boolean)
  logout(@Context() ctx: GqlContext): boolean {
    ctx.res.clearCookie('token');
    return true;
  }

  @Query(() => OperatorModel)
  @UseGuards(GqlAuthGuard)
  me(
    @CurrentOperator() operator: AuthenticatedOperator,
  ): Promise<OperatorModel> {
    return this.auth.findById(operator.id);
  }

  private setCookie(ctx: GqlContext, token: string): void {
    ctx.res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === 'true',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
