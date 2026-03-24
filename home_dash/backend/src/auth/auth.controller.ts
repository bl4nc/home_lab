import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { extractRequestHost } from '../common/utils/request-origin.util';
import { LocalOrJwtAuthGuard } from '../common/guards/local-or-jwt-auth.guard';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserRole } from './entities/user.entity';
import { AuthService } from './auth.service';

type JwtRequestUser = {
  userId: number;
  username: string;
  role: UserRole;
  localBypass?: boolean;
};

type RequestWithUser = Request & {
  user?: JwtRequestUser;
};

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('mode')
  getAuthMode(@Req() req: Request): { localBypass: boolean; requireAuth: boolean; host: string } {
    const localBypass = this.authService.isLocalRequest(req);
    return {
      localBypass,
      requireAuth: !localBypass,
      host: extractRequestHost(req),
    };
  }

  @Post('login')
  login(@Body() dto: LoginDto): Promise<{ accessToken: string; user: unknown }> {
    return this.authService.login(dto);
  }

  @UseGuards(LocalOrJwtAuthGuard)
  @Get('me')
  me(@Req() req: RequestWithUser): Promise<unknown> {
    return this.authService.getMe(req.user as JwtRequestUser);
  }

  @UseGuards(LocalOrJwtAuthGuard)
  @Get('users')
  listUsers(@Req() req: RequestWithUser): Promise<unknown> {
    const localBypass = this.authService.isLocalRequest(req);
    const requesterRole = req.user?.role;

    if (!localBypass && requesterRole !== 'admin') {
      throw new ForbiddenException('Apenas admins podem listar usuários externamente.');
    }

    return this.authService.listUsers();
  }

  @UseGuards(LocalOrJwtAuthGuard)
  @Post('register')
  register(@Req() req: RequestWithUser, @Body() dto: RegisterDto): Promise<unknown> {
    const localBypass = this.authService.isLocalRequest(req);
    const requesterRole = req.user?.role;

    if (!localBypass && requesterRole !== 'admin') {
      throw new ForbiddenException('Apenas admins podem cadastrar usuários externamente.');
    }

    return this.authService.register(dto);
  }
}
