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

@Injectable()
export class SendGridMailService implements IMailService {
  private readonly logger = new Logger(SendGridMailService.name);
  private readonly apiKey: string;
  private readonly from: string;
  constructor(config: ConfigService) {
    this.apiKey = config.getOrThrow<string>('mail.sendGridApiKey');
    this.from = config.getOrThrow<string>('mail.from');
  }
  sendEmailVerification(to: string, link: string) {
    return this.send(to, 'Verify your Smart Expense Tracker email', link, 'Verify email');
  }
  sendPasswordReset(to: string, link: string) {
    return this.send(to, 'Reset your Smart Expense Tracker password', link, 'Reset password');
  }
  private async send(to: string, subject: string, link: string, action: string) {
    const safeLink = link
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;');
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: this.from },
        subject,
        content: [
          { type: 'text/plain', value: `${action}: ${link}` },
          {
            type: 'text/html',
            value: `<p>Use the link below to continue.</p><p><a href="${safeLink}">${action}</a></p><p>If you did not request this, you can ignore this email.</p>`,
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      this.logger.error(`SendGrid rejected ${subject} (HTTP ${response.status}).`);
      throw new Error(`Email provider returned HTTP ${response.status}.`);
    }
  }
}

@Global()
@Module({
  providers: [
    {
      provide: MAIL_SERVICE,
      inject: [ConfigService],
      useFactory: (config: ConfigService): IMailService => {
        const provider = config.get<string>('mail.provider')?.toLowerCase();
        if (provider === 'sendgrid') return new SendGridMailService(config);
        if (!provider && config.get<string>('env') !== 'production')
          return new ConsoleMailService(config);
        throw new Error('MAIL_PROVIDER must be configured as sendgrid before production use.');
      },
    },
  ],
  exports: [MAIL_SERVICE],
})
export class MailModule {}
