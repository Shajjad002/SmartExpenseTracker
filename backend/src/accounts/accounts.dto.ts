import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isSupportedCurrency } from '../common/currency.util';
import { MONEY_INPUT_PATTERN } from '../common/decimal.util';
import { ACCOUNT_TYPES, AccountType } from './account.entity';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Accept JSON numbers for convenience, but validate as an exact decimal string (no float drift). */
const moneyString = ({ value }: { value: unknown }) =>
  typeof value === 'number' && Number.isFinite(value) ? String(value) : value;

@ValidatorConstraint({ name: 'supportedCurrency', async: false })
class SupportedCurrency implements ValidatorConstraintInterface {
  validate(value: unknown) {
    return typeof value === 'string' && isSupportedCurrency(value);
  }
  defaultMessage() {
    return 'currencyCode must be a supported ISO 4217 code (e.g. BDT, USD)';
  }
}

const MONEY_MESSAGE = 'openingBalance must be a decimal number with at most 4 decimal places';

export class CreateAccountDto {
  @ApiProperty({ example: 'Wallet' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  accountName: string;

  @ApiProperty({ enum: ACCOUNT_TYPES })
  @IsIn(ACCOUNT_TYPES)
  accountType: AccountType;

  @ApiPropertyOptional({ example: 'BDT', description: "Defaults to the user's currency setting." })
  @IsOptional()
  @Matches(/^[A-Z]{3}$/, { message: 'currencyCode must be three uppercase letters' })
  @Validate(SupportedCurrency)
  currencyCode?: string;

  @ApiPropertyOptional({
    example: '1500.00',
    description: 'Decimal string. Negative only for CreditCard accounts. Default 0.',
  })
  @IsOptional()
  @Transform(moneyString)
  @Matches(MONEY_INPUT_PATTERN, { message: MONEY_MESSAGE })
  openingBalance?: string;
}

export class UpdateAccountDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  accountName?: string;

  @ApiPropertyOptional({ enum: ACCOUNT_TYPES })
  @IsOptional()
  @IsIn(ACCOUNT_TYPES)
  accountType?: AccountType;

  @ApiPropertyOptional({ description: 'Only changeable while the account has no transactions.' })
  @IsOptional()
  @Matches(/^[A-Z]{3}$/, { message: 'currencyCode must be three uppercase letters' })
  @Validate(SupportedCurrency)
  currencyCode?: string;

  @ApiPropertyOptional({ description: 'Only changeable while the account has no transactions.' })
  @IsOptional()
  @Transform(moneyString)
  @Matches(MONEY_INPUT_PATTERN, { message: MONEY_MESSAGE })
  openingBalance?: string;

  @ApiPropertyOptional({
    description: 'rowVersion last seen by the client; a mismatch returns 409 (lost-update guard).',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  rowVersion?: number;
}

export class ListAccountsQuery {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  includeArchived?: boolean;
}
