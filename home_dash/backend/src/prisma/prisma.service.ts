import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';

function buildDatabaseUrl(configService: ConfigService): string {
  const explicitUrl = configService.get<string>('DATABASE_URL');
  if (explicitUrl) {
    return explicitUrl;
  }

  const host = configService.get<string>('DATABASE_HOST', 'postgres');
  const port = configService.get<string>('DATABASE_PORT', '5432');
  const user = encodeURIComponent(configService.get<string>('DATABASE_USER', 'homelab'));
  const password = encodeURIComponent(configService.get<string>('DATABASE_PASSWORD', 'homelab123'));
  const database = encodeURIComponent(configService.get<string>('DATABASE_NAME', 'homelab'));

  return `postgresql://${user}:${password}@${host}:${port}/${database}?schema=public`;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(configService: ConfigService) {
    super({
      datasources: {
        db: {
          url: buildDatabaseUrl(configService),
        },
      },
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
