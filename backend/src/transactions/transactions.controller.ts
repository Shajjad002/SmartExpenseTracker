import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { ParseIdPipe } from '../common/id-param.pipe';
import { CreateTransactionDto, ListTransactionsQuery, UpdateTransactionDto } from './transactions.dto';
import { TransactionsService } from './transactions.service';

@ApiTags('Transactions')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get() list(@CurrentUser() user: AuthUser, @Query() query: ListTransactionsQuery) { return this.transactions.list(user.userId, query); }
  @Get(':id') get(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) { return this.transactions.get(user.userId, id); }
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateTransactionDto) { return this.transactions.create(user.userId, dto); }
  @Patch(':id') update(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string, @Body() dto: UpdateTransactionDto) { return this.transactions.update(user.userId, id, dto); }
  @Post(':id/void') @HttpCode(HttpStatus.OK) void(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) { return this.transactions.void(user.userId, id); }
}
