import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class AccessCodeGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly config: ConfigService) {}
  canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    const expected = this.config.get<string>('ACCESS_CODE', 'change-me');
    if (request.headers['x-access-code'] !== expected) throw new UnauthorizedException('Invalid access code');
    return true;
  }
}

