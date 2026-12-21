import request from 'supertest';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { AppLinksController } from '../src/app-links/app-links.controller';
import { configureApp } from '../src/app.setup';

describe('App link association files', () => {
  const create = async (appLinks: object) => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppLinksController],
      providers: [{ provide: ConfigService, useValue: { get: () => appLinks } }],
    }).compile();
    const app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    return app;
  };

  it('serves both files from the domain root', async () => {
    const app = await create({ androidCertSha256: ['AA:BB'], appleTeamId: 'TEAM123' });
    const android = await request(app.getHttpServer()).get('/.well-known/assetlinks.json');
    expect(android.body[0].target.sha256_cert_fingerprints).toEqual(['AA:BB']);
    const apple = await request(app.getHttpServer()).get('/.well-known/apple-app-site-association');
    expect(apple.body.applinks.details[0].appID).toMatch(/^TEAM123\./);
    await app.close();
  });

  it('returns 404 until configured', async () => {
    const app = await create({ androidCertSha256: [], appleTeamId: '' });
    await request(app.getHttpServer()).get('/.well-known/assetlinks.json').expect(404);
    await request(app.getHttpServer()).get('/.well-known/apple-app-site-association').expect(404);
    await app.close();
  });
});
