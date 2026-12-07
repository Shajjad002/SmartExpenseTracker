import { Inject, Injectable } from '@nestjs/common';
import { ITransactionRepository, TRANSACTION_REPOSITORY } from './transaction.repository';
import { CreateTransactionDto, ListTransactionsQuery, UpdateTransactionDto } from './transactions.dto';

@Injectable()
export class TransactionsService {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly repo: ITransactionRepository,
  ) {}

  list(userId: string, query: ListTransactionsQuery) {
    return this.repo.list(userId, query);
  }

  get(userId: string, id: string) {
    return this.repo.get(userId, id);
  }

  create(userId: string, dto: CreateTransactionDto) {
    return this.repo.create(userId, dto);
  }

  update(userId: string, id: string, dto: UpdateTransactionDto) {
    return this.repo.update(userId, id, dto);
  }

  void(userId: string, id: string) {
    return this.repo.void(userId, id);
  }
}
