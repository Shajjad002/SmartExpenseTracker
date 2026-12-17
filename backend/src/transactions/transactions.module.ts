import { Module } from '@nestjs/common';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';
import { ReceiptStorageService } from './receipt-storage.service';

@Module({
  controllers: [TransactionsController],
  providers: [TransactionsService, ReceiptStorageService],
})
export class TransactionsModule {}
