import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const MAIL_SERVICE = Symbol('MAIL_SERVICE');

export interface IMailService {
  sendEmailVerification(to: string, link: string): Promise<void>;
  sendPasswordReset(to: string, link: string): Promise<void>;
}

/**
 * Development mail transport: logs the message instead of sending it.
 * Replace with an SMTP/SES/SendGrid implementation of IMailService before production.
 * Links contain secrets, so they are only logged outside production.
 */
@Injectable()
export class ConsoleMailService implements IMailService {
  private readonly logger = new Logger('Mail');
  constructor(private readonly config: ConfigService) {}

  async sendEmailVerification(to: string, link: string) {
    this.log('Verify your email', to, link);
  }
  async sendPasswordReset(to: string, link: string) {
    this.log('Reset your password', to, link);
  }
  private log(subject: string, to: string, link: string) {
    if (this.config.get('env') === 'production') {
      this.logger.warn(
        `ConsoleMailService is active in production; "${subject}" for ${to} was NOT delivered.`,
      );
    } else {
      this.logger.log(`[DEV MAIL] to=${to} subject="${subject}" link=${link}`);
    }
  }
}

@Global()
@Module({
  providers: [{ provide: MAIL_SERVICE, useClass: ConsoleMailService }],
  exports: [MAIL_SERVICE],
})
export class MailModule {}
