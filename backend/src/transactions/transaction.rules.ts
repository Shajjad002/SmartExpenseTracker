import { BadRequestException } from '@nestjs/common';
import type { AccountEntity } from '../accounts/account.entity';
import { normalizeDecimal, toScaled } from '../common/decimal.util';
import type { CreateTransactionDto } from './transactions.dto';

export function assertTransaction(
  dto: CreateTransactionDto,
  source: AccountEntity,
  destination?: AccountEntity,
): void {
  if (dto.currencyCode !== source.currencyCode) {
    throw new BadRequestException('currencyCode must match the source account.');
  }
  if (dto.transactionType === 'Transfer') {
    if (!destination || destination.id === source.id) {
      throw new BadRequestException('Transfer requires a different destination account.');
    }
    if (destination.currencyCode !== source.currencyCode) {
      if (
        !dto.destinationAmount ||
        !dto.exchangeRate ||
        toScaled(normalizeDecimal(dto.destinationAmount)) <= 0n
      ) {
        throw new BadRequestException(
          'Cross-currency transfers require positive destinationAmount and exchangeRate.',
        );
      }
      const [whole, fraction = ''] = dto.exchangeRate.split('.');
      const rateScaled = BigInt(whole + fraction.padEnd(8, '0'));
      if (rateScaled <= 0n)
        throw new BadRequestException('exchangeRate must be greater than zero.');
      const expectedDestination =
        (toScaled(normalizeDecimal(dto.amount)) * rateScaled + 50_000_000n) / 100_000_000n;
      if (expectedDestination !== toScaled(normalizeDecimal(dto.destinationAmount))) {
        throw new BadRequestException(
          'destinationAmount must match amount multiplied by exchangeRate, rounded to 4 decimals.',
        );
      }
    } else if (
      dto.exchangeRate ||
      (dto.destinationAmount &&
        normalizeDecimal(dto.destinationAmount) !== normalizeDecimal(dto.amount))
    ) {
      throw new BadRequestException(
        'Same-currency transfers must use the source amount without an exchange rate.',
      );
    }
  } else if (destination || dto.destinationAmount || dto.exchangeRate) {
    throw new BadRequestException(
      'Destination and exchange-rate fields are only valid for transfers.',
    );
  }
  if (dto.transactionType === 'Income' && !dto.categoryId) {
    throw new BadRequestException('Income requires a category.');
  }
  if (dto.transactionType === 'Expense' && !dto.categoryId) {
    throw new BadRequestException('Expense requires a category.');
  }
}
