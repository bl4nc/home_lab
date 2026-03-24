import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { isLocalRequest, resolveLocalHosts } from '../utils/request-origin.util';

type LocalBypassUser = {
  userId: number;
  username: string;
  role: 'admin';
  localBypass: true;
};

type RequestWithUser = Request & {
  user?: LocalBypassUser | { userId: number; username: string; role: 'admin' | 'viewer' };
  localBypass?: boolean;
};

@Injectable()
export class LocalOrJwtAuthGuard extends AuthGuard('jwt') {
  private readonly allowedHosts: Set<string>;

  constructor(configService: ConfigService) {
    super();
    this.allowedHosts = resolveLocalHosts(configService.get<string>('LOCAL_HOSTS'));
  }

  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    if (isLocalRequest(req, this.allowedHosts)) {
      req.localBypass = true;
      req.user = {
        userId: 0,
        username: 'local-admin',
        role: 'admin',
        localBypass: true,
      };
      return true;
    }

    return super.canActivate(context) as boolean | Promise<boolean>;
  }

  handleRequest<TUser = RequestWithUser['user']>(
    err: unknown,
    user: unknown,
    _info: unknown,
    context: ExecutionContext,
    _status?: unknown,
  ): TUser {
    const req = context.switchToHttp().getRequest<RequestWithUser>();

    if (req.localBypass && req.user) {
      return req.user as TUser;
    }

    if (err || !user) {
      throw err instanceof Error ? err : new UnauthorizedException('JWT obrigatório para acesso externo.');
    }

    return user as TUser;
  }
}
