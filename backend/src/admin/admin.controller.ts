import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { AdminGuard } from './admin.guard';
import { ListAdminUsersQuery, SetUserStatusDto } from './admin.dto';
import { AdminService } from './admin.service';

@ApiTags('Administration')
@ApiBearerAuth()
@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('dashboard/summary') summary() {
    return this.admin.summary();
  }

  @Get('users') users(@Query() query: ListAdminUsersQuery) {
    return this.admin.listUsers(query.search ?? '', query.page, query.pageSize);
  }

  @Patch('users/:id/status') async setUserStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() dto: SetUserStatusDto,
  ) {
    if (!/^\d+$/.test(id) && !/^[a-f\d]{24}$/i.test(id))
      throw new BadRequestException('Invalid user id.');
    const canonicalId = /^\d+$/.test(id) ? id.replace(/^0+(?=\d)/, '') : id.toLowerCase();
    if (canonicalId === actor.userId.toLowerCase() && !dto.isActive)
      throw new BadRequestException('You cannot disable your own administrator account.');
    await this.admin.setUserStatus(id, dto.isActive);
    return { id, isActive: dto.isActive };
  }
}
