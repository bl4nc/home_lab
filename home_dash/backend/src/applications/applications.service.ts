import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { Application } from './entities/application.entity';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateApplicationDto): Promise<Application> {
    const name = this.normalizeName(dto.name);
    const app = await this.prisma.application.create({
      data: {
        name,
        iconUrl: this.normalizeNullableText(dto.iconUrl),
        localUrl: this.normalizeNullableText(dto.localUrl),
        externalUrl: this.normalizeNullableText(dto.externalUrl),
        description: this.normalizeNullableText(dto.description),
      },
    });

    return app;
  }

  async findAll(): Promise<Application[]> {
    return this.prisma.application.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  async update(id: number, dto: UpdateApplicationDto): Promise<Application> {
    try {
      const app = await this.prisma.application.update({
        where: { id },
        data: {
          name: dto.name === undefined ? undefined : this.normalizeName(dto.name),
          iconUrl: this.normalizeNullableText(dto.iconUrl),
          localUrl: this.normalizeNullableText(dto.localUrl),
          externalUrl: this.normalizeNullableText(dto.externalUrl),
          description: this.normalizeNullableText(dto.description),
        },
      });

      return app;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Aplicação não encontrada.');
      }

      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.application.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Aplicação não encontrada.');
      }

      throw error;
    }
  }

  private normalizeName(value: string): string {
    const normalized = value.trim();

    if (normalized.length < 2) {
      throw new BadRequestException('Nome da aplicação deve ter pelo menos 2 caracteres.');
    }

    if (normalized.length > 120) {
      throw new BadRequestException('Nome da aplicação deve ter no máximo 120 caracteres.');
    }

    return normalized;
  }

  private normalizeNullableText(value: string | null | undefined): string | null | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (value === null) {
      return null;
    }

    const normalized = value.trim();

    if (!normalized) {
      return null;
    }

    return normalized;
  }
}
