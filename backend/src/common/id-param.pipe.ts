import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Route ids are BIGINT strings. Reject anything else with 400 instead of letting SQL fail (500). */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^[1-9]\d{0,17}$/.test(value)) {
      throw new BadRequestException('id must be a positive integer.');
    }
    return value;
  }
}
