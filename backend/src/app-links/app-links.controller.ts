import { Controller, Get, NotFoundException, VERSION_NEUTRAL } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Public } from '../common/public.decorator';
import type { AppConfig } from '../config/configuration';

const ANDROID_PACKAGE = 'com.smartexpensetracker.smart_expense_tracker';
const IOS_BUNDLE_ID = 'com.smartexpensetracker.smartExpenseTracker';
const PATHS = ['/reset-password', '/verify-email'];

/** Domain-association files that let Android and iOS verify this app owns the auth links. */
@Public()
@Controller({ path: '.well-known', version: VERSION_NEUTRAL })
export class AppLinksController {
  constructor(private readonly config: ConfigService) {}

  @Get('assetlinks.json')
  android() {
    const fingerprints = this.links?.androidCertSha256 ?? [];
    if (!fingerprints.length) throw new NotFoundException();
    return [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: ANDROID_PACKAGE,
          sha256_cert_fingerprints: fingerprints,
        },
      },
    ];
  }

  @Get('apple-app-site-association')
  apple() {
    const teamId = this.links?.appleTeamId;
    if (!teamId) throw new NotFoundException();
    const appID = `${teamId}.${IOS_BUNDLE_ID}`;
    return { applinks: { apps: [], details: [{ appID, paths: PATHS }] } };
  }

  private get links() {
    return this.config.get<AppConfig['appLinks']>('appLinks');
  }
}
