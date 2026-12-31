import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { CATEGORY_TYPES, CategoryType } from './category.entity';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const ICON = /^[a-z0-9_]{1,50}$/;
const COLOR = /^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/;
const ICON_MSG = 'icon must be lowercase letters, digits or underscores (max 50)';
const COLOR_MSG = 'color must be a hex value like #FF7043 (or #RRGGBBAA)';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Pets' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @ApiProperty({ enum: CATEGORY_TYPES, description: 'Cannot be changed after creation.' })
  @IsIn(CATEGORY_TYPES)
  type: CategoryType;

  @ApiPropertyOptional({ example: 'pets' })
  @IsOptional()
  @Matches(ICON, { message: ICON_MSG })
  icon?: string;
  @ApiPropertyOptional({ example: '#FF7043' })
  @IsOptional()
  @Matches(COLOR, { message: COLOR_MSG })
  color?: string;
}

/** `type` is deliberately absent: it is immutable, and the global pipe rejects unknown fields. */
export class UpdateCategoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional() @IsOptional() @Matches(ICON, { message: ICON_MSG }) icon?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(COLOR, { message: COLOR_MSG }) color?: string;
}

export class ListCategoriesQuery {
  @ApiPropertyOptional({ enum: CATEGORY_TYPES })
  @IsOptional()
  @IsIn(CATEGORY_TYPES)
  type?: CategoryType;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  includeArchived?: boolean;
}
