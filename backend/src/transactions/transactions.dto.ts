import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MONEY_INPUT_PATTERN } from '../common/decimal.util';
import { ID_PATTERN } from '../common/id-param.pipe';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const money = ({ value }: { value: unknown }) =>
  typeof value === 'number' && Number.isFinite(value) ? String(value) : value;
const MONEY_ERROR = 'amount must be a positive decimal with at most 4 decimal places';

export class CreateTransactionDto {
  @ApiProperty({ enum: ['Income', 'Expense', 'Transfer'] })
  @IsIn(['Income', 'Expense', 'Transfer'])
  transactionType: 'Income' | 'Expense' | 'Transfer';
  @ApiProperty() @IsString() @Matches(ID_PATTERN) accountId: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Matches(ID_PATTERN)
  destinationAccountId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(ID_PATTERN) categoryId?: string;
  @ApiProperty()
  @Transform(money)
  @IsString()
  @Matches(MONEY_INPUT_PATTERN, { message: MONEY_ERROR })
  amount: string;
  @ApiProperty() @Matches(/^[A-Z]{3}$/) currencyCode: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(money)
  @IsString()
  @Matches(MONEY_INPUT_PATTERN)
  destinationAmount?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(money)
  @IsString()
  @Matches(/^\d{1,11}(\.\d{1,8})?$/)
  exchangeRate?: string;
  @ApiProperty() @IsDateString() transactionDate: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  description?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  referenceNumber?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(/^[\w:-]{8,100}$/)
  idempotencyKey?: string;
}

export class UpdateTransactionDto extends CreateTransactionDto {
  @ApiProperty() @IsInt() @Min(1) rowVersion: number;
}

export class ListTransactionsQuery {
  @ApiPropertyOptional() @IsOptional() @Transform(trim) @IsString() @MaxLength(120) search?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(['Income', 'Expense', 'Transfer'])
  transactionType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(ID_PATTERN) accountId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Matches(ID_PATTERN) categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() from?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() to?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}
