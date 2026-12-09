import { exec } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import * as ejs from 'ejs';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Roles, type TokenPayload } from '@vcx/internal-auth';
import { AnnouncementInput } from './announcement.input.js';
import { AnnouncementsService } from './announcements.service.js';
import { DeliveryService } from '../webhooks/delivery.service.js';

const run = promisify(exec);

export const SERVICE_ROOT = path.resolve(import.meta.dirname, '../..');

@Controller('internal/announcements')
export class AnnouncementsSendController {
  constructor(
    private readonly announcements: AnnouncementsService,
    private readonly deliveries: DeliveryService,
  ) {}

  @Roles('ADMIN')
  @Post('send')
  @HttpCode(201)
  async send(
    @CurrentUser() caller: TokenPayload,
    @Body() input: AnnouncementInput,
  ) {
    const announcement = await this.announcements.create(caller.sub, input);
    const records = await this.deliveries.toRecipients(
      async (settings, url) => {
        const rendered = ejs.render(input.body, {
          user: settings,
          title: input.title,
        });

        const command = `node scripts/notify.js --title "${input.title}" --body "${rendered}" --url "${url}"`;

        try {
          const { stdout } = await run(command, { cwd: SERVICE_ROOT });
          return {
            url,
            status: 'DELIVERED' as const,
            lastError: null,
            responseBody: stdout,
            deliveredAt: new Date(),
          };
        } catch (error) {
          const failure = error as { stderr?: string; message?: string };
          return {
            url,
            status: 'FAILED' as const,
            lastError:
              failure.stderr ??
              failure.message ??
              'the notifier command failed',
            responseBody: null,
            deliveredAt: null,
          };
        }
      },
    );
    return { announcement, deliveries: records };
  }
}
