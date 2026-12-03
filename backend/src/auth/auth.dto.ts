import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** bcrypt only uses the first 72 bytes, so cap length to keep behaviour predictable. */
const PASSWORD_RULES = {
  min: 8,
  max: 64,
  pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/,
  message: 'Password must contain at least one letter and one number.',
};

export class RegisterDto {
  @ApiProperty() @Transform(trim) @IsString() @MinLength(2) @MaxLength(200) fullName: string;
  @ApiProperty() @Transform(trim) @IsEmail() @MaxLength(320) email: string;
  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(PASSWORD_RULES.min)
  @MaxLength(PASSWORD_RULES.max)
  @Matches(PASSWORD_RULES.pattern, { message: PASSWORD_RULES.message })
  password: string;
}

export class LoginDto {
  @ApiProperty() @Transform(trim) @IsEmail() @MaxLength(320) email: string;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(64) password: string;
}

export class RefreshTokenDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(256) refreshToken: string;
}

export class ForgotPasswordDto {
  @ApiProperty() @Transform(trim) @IsEmail() @MaxLength(320) email: string;
}

export class ResetPasswordDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(256) token: string;
  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(PASSWORD_RULES.min)
  @MaxLength(PASSWORD_RULES.max)
  @Matches(PASSWORD_RULES.pattern, { message: PASSWORD_RULES.message })
  newPassword: string;
}

export class VerifyEmailDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(256) token: string;
}
