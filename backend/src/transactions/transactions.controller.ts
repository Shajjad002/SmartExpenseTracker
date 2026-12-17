import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiBody, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthUser, CurrentUser } from '../common/current-user.decorator';
import { ParseIdPipe } from '../common/id-param.pipe';
import {
  CreateTransactionDto,
  ListTransactionsQuery,
  UpdateTransactionDto,
} from './transactions.dto';
import { TransactionsService } from './transactions.service';
import { ReceiptUploadFile } from './receipt-storage.service';

@ApiTags('Transactions')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactions: TransactionsService) {}

  @Get() list(@CurrentUser() user: AuthUser, @Query() query: ListTransactionsQuery) {
    return this.transactions.list(user.userId, query);
  }
  @Get(':id') get(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) {
    return this.transactions.get(user.userId, id);
  }
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateTransactionDto) {
    return this.transactions.create(user.userId, dto);
  }
  @Patch(':id') update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactions.update(user.userId, id, dto);
  }
  @Post(':id/void') @HttpCode(HttpStatus.OK) void(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: string,
  ) {
    return this.transactions.void(user.userId, id);
  }
  @Post(':id/receipt')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1 } }))
  attachReceipt(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: string,
    @UploadedFile() file: ReceiptUploadFile,
  ) {
    return this.transactions.attachReceipt(user.userId, id, file);
  }
  @Get(':id/receipt')
  async getReceipt(@CurrentUser() user: AuthUser, @Param('id', ParseIdPipe) id: string) {
    const receipt = await this.transactions.getReceipt(user.userId, id);
    return new StreamableFile(receipt.buffer, {
      type: receipt.contentType,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(receipt.fileName)}`,
    });
  }
}
