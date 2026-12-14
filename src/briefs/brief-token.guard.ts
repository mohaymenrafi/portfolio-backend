import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (s: string) => createHash('sha256').update(s).digest();

/**
 * Lets the daily-plan bot write briefs with a shared secret
 * (Authorization: Bearer $BRIEF_TOKEN). Separate from user login: the token
 * can only write briefs, nothing else.
 */
@Injectable()
export class BriefTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env.BRIEF_TOKEN;
    if (!expected)
      throw new ServiceUnavailableException('Briefs are not configured');

    const req = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined> }>();
    const given = req.headers.authorization?.replace(/^Bearer\s+/i, '') ?? '';

    // Compare fixed-length digests so timing reveals nothing about the token.
    if (!timingSafeEqual(digest(given), digest(expected))) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
