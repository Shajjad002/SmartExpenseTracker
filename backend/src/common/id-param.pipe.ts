import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export const ID_PATTERN = /^(?:[1-9]\d{0,17}|[a-fA-F0-9]{24})$/;

/** Route ids are BIGINT strings (MSSQL) or 24-hex ObjectId strings (MongoDB). */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!ID_PATTERN.test(value)) {
      throw new BadRequestException('id must be a valid identifier.');
    }
    return value;
  }
}
