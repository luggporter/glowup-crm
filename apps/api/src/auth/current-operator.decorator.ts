import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthenticatedOperator } from './jwt.strategy';

export const CurrentOperator = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedOperator => {
    const ctx = GqlExecutionContext.create(context);
    return ctx.getContext().req.user;
  },
);
