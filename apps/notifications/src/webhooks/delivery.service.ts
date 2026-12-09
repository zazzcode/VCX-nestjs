import { Injectable } from '@nestjs/common';
import { DeliveriesRepository } from './deliveries.repository.js';
import { DeliveryEntity } from './delivery.entity.js';
import type { OutcomeFields } from './webhook-client.service.js';
import { WebhookClientService } from './webhook-client.service.js';
import type { UserSettingsEntity } from '../settings/user-settings.entity.js';
import { UserSettingsRepository } from '../settings/user-settings.repository.js';

export type DeliveryAttempt = {
  alertId: number | null;
  userId: string;
  url: string;
} & OutcomeFields;

@Injectable()
export class DeliveryService {
  constructor(
    private readonly deliveries: DeliveriesRepository,
    private readonly settings: UserSettingsRepository,
    private readonly client: WebhookClientService,
  ) {}

  record(attempt: DeliveryAttempt): Promise<DeliveryEntity> {
    return this.deliveries
      .insert([
        {
          alertId: attempt.alertId,
          userId: attempt.userId,
          url: attempt.url,
          status: attempt.status,
          attempts: 1,
          lastError: attempt.lastError,
          responseBody: attempt.responseBody,
          deliveredAt: attempt.deliveredAt,
        },
      ])
      .then((rows) => rows[0]!);
  }

  async deliverTo(
    input: { alertId: number | null; userId: string; url: string },
    payload: unknown,
  ): Promise<DeliveryEntity> {
    const attempt = await this.client.post(input.url, payload);
    return this.record({
      ...input,
      ...WebhookClientService.outcomeOf(attempt),
    });
  }

  async deliverToUnchecked(
    input: { alertId: number | null; userId: string; url: string },
    payload: unknown,
  ): Promise<DeliveryEntity> {
    const attempt = await this.client.send(input.url, payload);
    return this.record({
      ...input,
      ...WebhookClientService.outcomeOf(attempt),
    });
  }

  async toRecipients(
    send: (
      settings: UserSettingsEntity,
      url: string,
    ) => Promise<OutcomeFields & { url: string }>,
  ): Promise<DeliveryEntity[]> {
    const records: DeliveryEntity[] = [];
    for (const settings of await this.settings.findAll()) {
      if (!settings.webhook || settings.webhookUrl === null) {
        continue;
      }
      const outcome = await send(settings, settings.webhookUrl);
      records.push(
        await this.record({
          alertId: null,
          userId: settings.userId,
          url: outcome.url,
          status: outcome.status,
          lastError: outcome.lastError,
          responseBody: outcome.responseBody,
          deliveredAt: outcome.deliveredAt,
        }),
      );
    }
    return records;
  }
}
