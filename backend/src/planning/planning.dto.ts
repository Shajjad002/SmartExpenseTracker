import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  IsInt,
  Min,
  Max,
  IsUUID,
} from 'class-validator';

export const PLANNING_KINDS = ['budgets', 'goals'] as const;
const amount = /^(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/;
export class CreatePlanningDto {
  @IsOptional() @Matches(/^(?:[1-9]\d{0,17}|[a-fA-F0-9]{24})$/) categoryId?: string | null;
  @IsOptional() @IsInt() @Min(1) @Max(100) threshold?: number;
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsIn(['BDT', 'USD', 'EUR', 'GBP', 'INR', 'AED']) currency: string;
  @Matches(amount) target: string;
  @IsOptional() @Matches(amount) saved?: string;
  @IsOptional() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month?: string;
}
export class UpdatePlanningDto {
  @IsOptional() @Matches(/^(?:[1-9]\d{0,17}|[a-fA-F0-9]{24})$/) categoryId?: string | null;
  @IsOptional() @IsInt() @Min(1) @Max(100) threshold?: number;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(100) name?: string;
  @IsOptional() @Matches(amount) target?: string;
  @IsOptional() @Matches(amount) saved?: string;
  @IsOptional() @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) month?: string;
}

export class GoalContributionDto {
  @IsUUID() id: string;
  @IsString() @Matches(amount) amount: string;
}
