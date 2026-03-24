import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from '../auth/auth.service';
import { UserRole } from '../auth/entities/user.entity';
import { LocalOrJwtAuthGuard } from '../common/guards/local-or-jwt-auth.guard';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { Application } from './entities/application.entity';
import { ApplicationsService } from './applications.service';

type RequestWithUser = Request & {
  user?: {
    role?: UserRole;
  };
};

@UseGuards(LocalOrJwtAuthGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(
    private readonly applicationsService: ApplicationsService,
    private readonly authService: AuthService,
  ) {}

  @Get()
  findAll(): Promise<Application[]> {
    return this.applicationsService.findAll();
  }

  @Post()
  create(@Req() req: RequestWithUser, @Body() dto: CreateApplicationDto): Promise<Application> {
    this.ensureCanManage(req);
    return this.applicationsService.create(dto);
  }

  @Patch(':id')
  update(
    @Req() req: RequestWithUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationDto,
  ): Promise<Application> {
    this.ensureCanManage(req);
    return this.applicationsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Req() req: RequestWithUser, @Param('id', ParseIntPipe) id: number): Promise<void> {
    this.ensureCanManage(req);
    return this.applicationsService.remove(id);
  }

  private ensureCanManage(req: RequestWithUser): void {
    const localBypass = this.authService.isLocalRequest(req);
    const requesterRole = req.user?.role;

    if (!localBypass && requesterRole !== 'admin') {
      throw new ForbiddenException('Apenas admins podem modificar aplicações externamente.');
    }
  }
}
