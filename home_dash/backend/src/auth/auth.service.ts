import {
  ConflictException,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { isLocalRequest, resolveLocalHosts } from '../common/utils/request-origin.util';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserRole } from './entities/user.entity';

type JwtUser = {
  userId: number;
  username: string;
  role: UserRole;
  localBypass?: boolean;
};

type SafeUser = {
  id: number;
  username: string;
  role: UserRole;
  createdAt: Date;
};

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private readonly allowedHosts: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.allowedHosts = resolveLocalHosts(configService.get<string>('LOCAL_HOSTS'));
  }

  async onModuleInit(): Promise<void> {
    await this.ensureInitialAdmin();
  }

  isLocalRequest(req: Request): boolean {
    return isLocalRequest(req, this.allowedHosts);
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; user: SafeUser }> {
    const user = await this.prisma.user.findUnique({
      where: {
        username: dto.username,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Usuário ou senha inválidos.');
    }

    return {
      accessToken: this.signToken(user.id, user.username, user.role),
      user: this.toSafeUser(user.id, user.username, user.role, user.createdAt),
    };
  }

  async register(dto: RegisterDto): Promise<SafeUser> {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        username: dto.username,
      },
    });

    if (existingUser) {
      throw new ConflictException('Já existe um usuário com esse login.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const saved = await this.prisma.user.create({
      data: {
        username: dto.username,
        passwordHash,
        role: dto.role ?? 'viewer',
      },
    });

    return this.toSafeUser(saved.id, saved.username, saved.role, saved.createdAt);
  }

  async listUsers(): Promise<SafeUser[]> {
    const users = await this.prisma.user.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    return users.map((user) => this.toSafeUser(user.id, user.username, user.role, user.createdAt));
  }

  async getMe(jwtUser: JwtUser): Promise<SafeUser | { id: 0; username: string; role: 'admin' }> {
    if (jwtUser.localBypass) {
      return {
        id: 0,
        username: 'local-admin',
        role: 'admin',
      };
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: jwtUser.userId,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário do token não encontrado.');
    }

    return this.toSafeUser(user.id, user.username, user.role, user.createdAt);
  }

  private toSafeUser(id: number, username: string, role: string, createdAt: Date): SafeUser {
    return {
      id,
      username,
      role: this.normalizeRole(role),
      createdAt,
    };
  }

  private signToken(id: number, username: string, role: string): string {
    return this.jwtService.sign({
      sub: id,
      username,
      role: this.normalizeRole(role),
    });
  }

  private normalizeRole(role: string): UserRole {
    return role === 'admin' ? 'admin' : 'viewer';
  }

  private async ensureInitialAdmin(): Promise<void> {
    const usersCount = await this.prisma.user.count();
    if (usersCount > 0) {
      return;
    }

    const username = this.configService.get<string>('INITIAL_ADMIN_USERNAME');
    const password = this.configService.get<string>('INITIAL_ADMIN_PASSWORD');
    const role = (this.configService.get<string>('INITIAL_ADMIN_ROLE') ?? 'admin') as UserRole;

    if (!username || !password) {
      this.logger.warn('Sem usuários no banco e credenciais iniciais não configuradas.');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await this.prisma.user.create({
      data: {
        username,
        passwordHash,
        role: role === 'viewer' ? 'viewer' : 'admin',
      },
    });

    this.logger.log(`Usuário inicial criado: ${username}`);
  }
}
