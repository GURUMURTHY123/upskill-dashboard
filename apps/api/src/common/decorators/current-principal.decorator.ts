import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { AuthedRequest, Principal } from '../types/principal';

export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Principal =>
    ctx.switchToHttp().getRequest<AuthedRequest>().principal,
);
