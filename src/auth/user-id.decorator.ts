import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

/** The signed-in user's id, as set by AuthGuard. Use only behind AuthGuard. */
export const UserId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<{ user?: { id: string } }>();
    if (!req.user?.id) throw new UnauthorizedException();
    return req.user.id;
  },
);
