import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from './user.repository';
import { UpdateProfileDto, UpdateSettingsDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: IUserRepository) {}

  async getProfile(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException('User not found.');
    const settings = await this.users.getSettings(userId);
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      emailVerified: !!user.emailVerifiedAt,
      createdAt: user.createdAt,
      settings: settings && {
        currencyCode: settings.currencyCode,
        locale: settings.locale,
        language: settings.language,
        theme: settings.theme,
        timeZone: settings.timeZone,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.fullName) await this.users.update(userId, { fullName: dto.fullName });
    return this.getProfile(userId);
  }

  async updateSettings(userId: string, dto: UpdateSettingsDto) {
    if (dto.timeZone) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: dto.timeZone });
      } catch {
        throw new BadRequestException('timeZone must be a valid IANA time zone.');
      }
    }
    await this.users.updateSettings(userId, dto);
    return this.getProfile(userId);
  }
}
