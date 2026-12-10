import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import type { OutcomeFields } from '../webhooks/webhook-client.service.js';
import { renderNotice, type NoticeInput } from './notice.service.js';

const run = promisify(execFile);

export const NOTIFY_SCRIPT = path.resolve(
  import.meta.dirname,
  '../../scripts/notify.js',
);

@Injectable()
export class NotifierService {
  private readonly logger = new Logger(NotifierService.name);

  async sendWithVector(
    input: NoticeInput,
    url: string,
  ): Promise<OutcomeFields> {
    const notice = await renderNotice(input);
    try {
      const { stdout } = await run(process.execPath, [
        NOTIFY_SCRIPT,
        '--title',
        input.title,
        '--body',
        notice,
        '--url',
        url,
      ]);
      return {
        status: 'DELIVERED',
        lastError: null,
        responseBody: stdout,
        deliveredAt: new Date(),
      };
    } catch (error) {
      const failure = error as { stderr?: string; message?: string };
      this.logger.warn(
        `the notifier command failed: ${failure.message ?? 'unknown error'}`,
      );
      return {
        status: 'FAILED',
        lastError:
          failure.stderr ?? failure.message ?? 'the notifier command failed',
        responseBody: null,
        deliveredAt: null,
      };
    }
  }
}
