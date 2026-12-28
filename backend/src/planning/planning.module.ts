import { AccountsModule } from '../accounts/accounts.module';
import { CategoriesService } from '../categories/categories.service';
import { CategoriesModule } from '../categories/categories.module';
import { DashboardController } from './dashboard.controller';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  BadRequestException,
} from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { ParseIdPipe } from '../common/id-param.pipe';
import { CreatePlanningDto, UpdatePlanningDto } from './planning.dto';
import { PLANNING_MODEL, PlanningEntity, PlanningKind, PlanningSchema } from './planning.entity';
import {
  MongoPlanningRepository,
  PLANNING_REPOSITORY,
  PlanningRepository,
  SqlPlanningRepository,
} from './planning.repository';

function kindOf(value: string): PlanningKind {
  if (value !== 'budgets' && value !== 'goals') throw new NotFoundException('Workspace not found.');
  return value;
}

@ApiTags('Financial planning')
@ApiBearerAuth()
@Controller('planning')
class PlanningController {
  constructor(
    @Inject(PLANNING_REPOSITORY) private readonly items: PlanningRepository,
    private readonly categories: CategoriesService,
  ) {}

  @Get(':kind')
  list(@CurrentUser() user: AuthUser, @Param('kind') kind: string) {
    return this.items.list(user.userId, kindOf(kind));
  }

  @Post(':kind')
  async create(
    @CurrentUser() user: AuthUser,
    @Param('kind') value: string,
    @Body() dto: CreatePlanningDto,
  ) {
    const kind = kindOf(value);
    if (!/[1-9]/.test(dto.target))
      throw new BadRequestException('Target must be greater than zero.');
    if (kind === 'budgets' && !dto.month)
      throw new BadRequestException('Budget month is required.');
    if (kind === 'budgets' && dto.categoryId) {
      const category = await this.categories.get(user.userId, dto.categoryId);
      if (category.type !== 'Expense' || !category.isActive)
        throw new BadRequestException('Select an active expense category.');
    }
    return this.items.create({
      userId: user.userId,
      kind,
      name: dto.name.trim(),
      currency: dto.currency,
      target: dto.target,
      saved: dto.saved ?? '0',
      categoryId: kind === 'budgets' ? (dto.categoryId ?? null) : null,
      threshold: dto.threshold ?? 80,
      month: kind === 'budgets' ? dto.month! : null,
    });
  }

  @Patch(':kind/:id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('kind') value: string,
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: UpdatePlanningDto,
  ) {
    const kind = kindOf(value);
    if (dto.target !== undefined && !/[1-9]/.test(dto.target))
      throw new BadRequestException('Target must be greater than zero.');
    if (kind === 'goals' && dto.month !== undefined)
      throw new BadRequestException('Month applies to budgets.');
    if (kind === 'budgets' && dto.categoryId) {
      const category = await this.categories.get(user.userId, dto.categoryId);
      if (category.type !== 'Expense' || !category.isActive)
        throw new BadRequestException('Select an active expense category.');
    }
    const item = await this.items.update(user.userId, kind, id, {
      ...dto,
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
    });
    if (!item) throw new NotFoundException('Planning item not found.');
    return item;
  }

  @Delete(':kind/:id')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('kind') value: string,
    @Param('id', ParseIdPipe) id: string,
  ) {
    if (!(await this.items.remove(user.userId, kindOf(value), id)))
      throw new NotFoundException('Planning item not found.');
  }
}

const mongo = (process.env.DB_TYPE ?? 'mssql').toLowerCase() === 'mongodb';
@Module({
  imports: [
    AccountsModule,
    CategoriesModule,
    mongo
      ? MongooseModule.forFeature([{ name: PLANNING_MODEL, schema: PlanningSchema }])
      : TypeOrmModule.forFeature([PlanningEntity]),
  ],
  exports: [DashboardController],
  controllers: [PlanningController, DashboardController],
  providers: [
    DashboardController,
    {
      provide: PLANNING_REPOSITORY,
      useClass: mongo ? MongoPlanningRepository : SqlPlanningRepository,
    },
  ],
})
export class PlanningModule {}
